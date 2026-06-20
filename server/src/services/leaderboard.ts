// server/src/services/leaderboard.ts
import { redisGet, redisSet, redisZadd, redisZrange, redisZscore, redisHset, redisHget } from './redis';
import type { LeaderboardEntry, WinResult } from '../../../shared/types';

const LEADERBOARD_KEY = 'lb:wins';
const PLAYER_META_KEY = (id: string) => `player:meta:${id}`;

export async function recordGameResult(
  result: WinResult,
  allPlayerIds: string[]
): Promise<void> {
  for (const playerId of allPlayerIds) {
    const isWinner = playerId === result.winnerId;
    const playerStats = result.stats[playerId];

    const existing = await redisGet<{ wins: number; games: number; name: string; fastestMs: number | null }>(
      PLAYER_META_KEY(playerId)
    );

    const wins = (existing?.wins ?? 0) + (isWinner ? 1 : 0);
    const games = (existing?.games ?? 0) + 1;
    const fastestMs = (() => {
      const prev = existing?.fastestMs ?? null;
      const curr = playerStats?.fastestAnswerMs ?? null;
      if (prev === null) return curr;
      if (curr === null) return prev;
      return Math.min(prev, curr);
    })();

    const meta = {
      wins,
      games,
      fastestMs,
      name: existing?.name ?? playerId,
    };

    await redisSet(PLAYER_META_KEY(playerId), meta);

    if (isWinner) {
      await redisZadd(LEADERBOARD_KEY, wins, playerId);
    }
  }
}

export async function registerPlayerName(playerId: string, name: string): Promise<void> {
  const existing = await redisGet<{ wins: number; games: number; name: string; fastestMs: number | null }>(
    PLAYER_META_KEY(playerId)
  );
  await redisSet(PLAYER_META_KEY(playerId), {
    wins: existing?.wins ?? 0,
    games: existing?.games ?? 0,
    fastestMs: existing?.fastestMs ?? null,
    name,
  });
}

export async function getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
  const playerIds = await redisZrange(LEADERBOARD_KEY, 0, limit - 1, { rev: true });
  const entries: LeaderboardEntry[] = [];

  for (const playerId of playerIds) {
    const score = await redisZscore(LEADERBOARD_KEY, playerId);
    const meta = await redisGet<{ wins: number; games: number; name: string; fastestMs: number | null }>(
      PLAYER_META_KEY(playerId)
    );

    if (!meta) continue;

    entries.push({
      playerId,
      playerName: meta.name,
      score: score ?? 0,
      wins: meta.wins,
      gamesPlayed: meta.games,
      winRate: meta.games > 0 ? Math.round((meta.wins / meta.games) * 100) : 0,
      fastestAnswerMs: meta.fastestMs,
    });
  }

  return entries;
}
