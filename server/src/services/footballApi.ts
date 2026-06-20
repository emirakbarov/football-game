// server/src/services/footballApi.ts
import axios from 'axios';
import Fuse from 'fuse.js';
import { env } from '../config/env';
import { redisGet, redisSet } from './redis';
import type { FootballerData, PlayerSuggestion } from '../../../shared/types';

const CACHE_TTL_SEARCH = 86_400;    // 24 h — search results & player data
const CACHE_TTL_TROPHIES = 604_800; // 7 days — trophy lists change infrequently
const API_TIMEOUT = 5_000;

// ── Raw API shapes ─────────────────────────────────────────────────────────────

interface ApiPlayer {
  id: number;
  name: string;
  firstname: string;
  lastname: string;
  age: number;
  birth: { date: string };
  nationality: string;
  photo: string;
}

interface ApiStatistic {
  team: { name: string };
  league: { name: string };
  games: { position: string };
}

interface ApiEntry {
  player: ApiPlayer;
  statistics: ApiStatistic[];
}

interface ApiTrophy {
  league: string;
  place: string;
}

// ── Session cache (grows as players are looked up during a game session) ───────

const sessionCache = new Map<string, FootballerData>();
let fuse: Fuse<FootballerData> | null = null;

function rebuildFuse() {
  if (sessionCache.size === 0) return;
  fuse = new Fuse([...sessionCache.values()], {
    keys: [
      { name: 'name', weight: 0.7 },
      { name: 'commonName', weight: 0.3 },
    ],
    threshold: 0.35,
    includeScore: true,
    minMatchCharLength: 2,
  });
}

function cachePlayer(p: FootballerData) {
  sessionCache.set(p.id, p);
  rebuildFuse();
}

function findInSession(name: string): FootballerData | null {
  if (!fuse) return null;
  const results = fuse.search(name.trim());
  if (!results.length) return null;
  const best = results[0];
  if ((best.score ?? 1) > 0.4) return null;
  return best.item;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function currentSeason(): number {
  const d = new Date();
  // Football season starts August, so Jan–Jul belongs to the previous season year
  return d.getMonth() < 7 ? d.getFullYear() - 1 : d.getFullYear();
}

function mapPosition(apiPos: string): string {
  const p = (apiPos ?? '').toLowerCase();
  if (p === 'goalkeeper') return 'goalkeeper';
  if (p === 'defender') return 'defender';
  if (p === 'midfielder') return 'midfielder';
  return 'striker'; // attacker / forward
}

function mapEntry(entry: ApiEntry, trophies: string[] = []): FootballerData {
  const { player: p, statistics: stats } = entry;
  const s = stats?.[0];
  return {
    id: String(p.id),
    name: p.name,
    commonName: p.name,
    aliases: [p.name, `${p.firstname} ${p.lastname}`].filter(Boolean),
    position: mapPosition(s?.games?.position ?? ''),
    nationality: p.nationality ?? '',
    dateOfBirth: p.birth?.date ?? '',
    currentClub: s?.team?.name ?? null,
    currentLeague: s?.league?.name ?? null,
    // Only current-season data available; career lookup would need extra API calls
    careerClubs: s?.team?.name ? [s.team.name] : [],
    careerLeagues: s?.league?.name ? [s.league.name] : [],
    trophies,
    isRetired: !s?.team?.name,
  };
}

async function apiGet<T>(
  path: string,
  params: Record<string, string | number>
): Promise<T | null> {
  if (!env.rapidApiKey) {
    console.warn('[FootballAPI] RAPIDAPI_KEY not set — player search disabled');
    return null;
  }
  try {
    const res = await axios.get<T>(`https://${env.rapidApiHost}${path}`, {
      params,
      headers: {
        'X-RapidAPI-Key': env.rapidApiKey,
        'X-RapidAPI-Host': env.rapidApiHost,
      },
      timeout: API_TIMEOUT,
    });
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      console.error(
        `[FootballAPI] ${err.response?.status ?? 'network'} error on ${path}:`,
        err.response?.data?.message ?? err.message
      );
    }
    return null;
  }
}

// ── Trophy lookup (cached per player for 7 days) ───────────────────────────────

async function fetchTrophies(playerId: string): Promise<string[]> {
  const cacheKey = `trophies:${playerId}`;
  const cached = await redisGet<string[]>(cacheKey);
  if (cached) return cached;

  const data = await apiGet<{ response: ApiTrophy[] }>('/v3/trophies', {
    player: playerId,
  });

  const trophies = (data?.response ?? [])
    .filter((t) => t.place === '1st')
    .map((t) => t.league);

  await redisSet(cacheKey, trophies, CACHE_TTL_TROPHIES);
  return trophies;
}

// ── Public API ─────────────────────────────────────────────────────────────────

/** Returns up to 8 autocomplete suggestions for the given query string. */
export async function searchPlayers(query: string): Promise<PlayerSuggestion[]> {
  if (query.trim().length < 2) return [];

  const norm = query.trim().toLowerCase();
  const cacheKey = `suggest:${norm}`;

  const cached = await redisGet<PlayerSuggestion[]>(cacheKey);
  if (cached) return cached;

  const data = await apiGet<{ response: ApiEntry[] }>('/v3/players', {
    search: query.trim(),
    season: currentSeason(),
  });

  if (!data?.response?.length) return [];

  const suggestions: PlayerSuggestion[] = data.response.slice(0, 8).map((entry) => {
    // Warm the session cache while we're here (no extra API cost)
    cachePlayer(mapEntry(entry));
    const s = entry.statistics?.[0];
    return {
      id: String(entry.player.id),
      name: entry.player.name,
      position: mapPosition(s?.games?.position ?? ''),
      nationality: entry.player.nationality ?? '',
      currentClub: s?.team?.name ?? null,
      photo: entry.player.photo,
    };
  });

  await redisSet(cacheKey, suggestions, CACHE_TTL_SEARCH);
  return suggestions;
}

/** Resolves a submitted player name to full FootballerData for validation. */
export async function resolvePlayer(
  name: string,
  allowRetired: boolean
): Promise<{ footballer: FootballerData | null; source: string }> {
  // 1. Session cache (fastest — no I/O)
  const fromSession = findInSession(name);
  if (fromSession) {
    if (!allowRetired && fromSession.isRetired) return { footballer: null, source: 'not_found' };
    return { footballer: fromSession, source: 'session' };
  }

  // 2. Redis
  const cacheKey = `player:${name.trim().toLowerCase().replace(/\s+/g, '-')}`;
  const cached = await redisGet<FootballerData>(cacheKey);
  if (cached) {
    if (!allowRetired && cached.isRetired) return { footballer: null, source: 'not_found' };
    cachePlayer(cached);
    return { footballer: cached, source: 'redis' };
  }

  // 3. API — try current season first
  let data = await apiGet<{ response: ApiEntry[] }>('/v3/players', {
    search: name.trim(),
    season: currentSeason(),
  });

  // 4. If no current-season results and retired players are allowed, try any season
  if (!data?.response?.length && allowRetired) {
    data = await apiGet<{ response: ApiEntry[] }>('/v3/players', {
      search: name.trim(),
    });
  }

  if (!data?.response?.length) return { footballer: null, source: 'not_found' };

  const entry = data.response[0];
  const isRetired = !entry.statistics?.[0]?.team?.name;
  if (!allowRetired && isRetired) return { footballer: null, source: 'not_found' };

  // Fetch UCL / trophy data in parallel (needed for ucl_winner card validation)
  const trophies = await fetchTrophies(String(entry.player.id));
  const footballer = mapEntry(entry, trophies);

  await redisSet(cacheKey, footballer, CACHE_TTL_SEARCH);
  cachePlayer(footballer);

  return { footballer, source: 'api' };
}

/** Called at server startup. Nothing to pre-load with the live-API approach. */
export function initPlayerIndex() {
  console.log('[FootballAPI] Live API-Football mode (api-football-v1.p.rapidapi.com)');
  console.log('[FootballAPI] Set RAPIDAPI_KEY in .env to enable player lookup');
}
