// server/src/game/validation.ts
import { resolvePlayer } from '../services/footballApi';
import type { Card, CentrePile, ValidationResult, FootballerData } from '../../../shared/types';

const AFRICAN_NATIONS = new Set([
  'algeria', 'angola', 'benin', 'botswana', 'burkina faso', 'burundi',
  'cameroon', 'cape verde', 'central african republic', 'chad', 'comoros',
  'congo', 'democratic republic of congo', 'djibouti', 'egypt', 'equatorial guinea',
  'eritrea', 'eswatini', 'ethiopia', 'gabon', 'gambia', 'ghana',
  'guinea', 'guinea-bissau', 'ivory coast', 'kenya', 'lesotho', 'liberia',
  'libya', 'madagascar', 'malawi', 'mali', 'mauritania', 'mauritius',
  'morocco', 'mozambique', 'namibia', 'niger', 'nigeria', 'rwanda',
  'sao tome and principe', 'senegal', 'seychelles', 'sierra leone', 'somalia',
  'south africa', 'south sudan', 'sudan', 'tanzania', 'togo', 'tunisia',
  'uganda', 'zambia', 'zimbabwe',
]);

const SOUTH_AMERICAN_NATIONS = new Set([
  'argentina', 'bolivia', 'brazil', 'chile', 'colombia', 'ecuador',
  'guyana', 'paraguay', 'peru', 'suriname', 'uruguay', 'venezuela',
]);

const LONDON_CLUBS = new Set([
  'arsenal', 'chelsea', 'tottenham hotspur', 'west ham united',
  'crystal palace', 'brentford', 'fulham', 'charlton athletic',
  'millwall', 'queens park rangers', 'wimbledon', 'leyton orient',
  'barnet', 'hayes & yeading united',
]);

const POSITION_MAP: Record<string, string[]> = {
  goalkeeper: ['goalkeeper', 'gk'],
  defender: ['defender', 'cb', 'lb', 'rb', 'lwb', 'rwb', 'centre-back', 'left back', 'right back'],
  midfielder: ['midfielder', 'cm', 'cdm', 'cam', 'dm', 'am', 'central midfield', 'defensive midfield', 'attacking midfield'],
  winger: ['winger', 'lw', 'rw', 'lm', 'rm', 'left wing', 'right wing', 'left midfield', 'right midfield', 'left winger', 'right winger'],
  striker: ['striker', 'st', 'cf', 'ss', 'forward', 'centre forward', 'second striker'],
};

function normaliseStr(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, '');
}

function getAge(dob: string): number {
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function positionMatches(playerPos: string, cardValue: string): boolean {
  const normalPos = normaliseStr(playerPos);
  const validPositions = POSITION_MAP[cardValue] ?? [cardValue];
  return validPositions.some((p) => normalPos.includes(p));
}

function nationalityMatches(nationality: string, cardValue: string): boolean {
  const norm = normaliseStr(nationality);
  if (cardValue === 'african') return AFRICAN_NATIONS.has(norm);
  if (cardValue === 'south_american') return SOUTH_AMERICAN_NATIONS.has(norm);
  return norm === normaliseStr(cardValue) || norm.includes(normaliseStr(cardValue));
}

function leagueMatches(player: FootballerData, cardValue: string): boolean {
  const leagueMap: Record<string, string[]> = {
    premier_league: ['premier league'],
    la_liga: ['la liga', 'primera division'],
    bundesliga: ['bundesliga', '1. bundesliga'],
    serie_a: ['serie a'],
    ligue_1: ['ligue 1'],
  };
  const targets = leagueMap[cardValue] ?? [cardValue];
  const allLeagues = [
    player.currentLeague,
    ...player.careerLeagues,
  ].filter(Boolean).map((l) => normaliseStr(l!));
  return targets.some((t) => allLeagues.some((l) => l.includes(t)));
}

function londonMatches(player: FootballerData): boolean {
  const allClubs = [player.currentClub, ...player.careerClubs]
    .filter(Boolean)
    .map((c) => normaliseStr(c!));
  return allClubs.some((c) => [...LONDON_CLUBS].some((lc) => c.includes(lc)));
}

function trophyMatches(player: FootballerData, cardValue: string): boolean {
  if (cardValue === 'ucl_winner') {
    return player.trophies.some((t) =>
      normaliseStr(t).includes('champions league')
    );
  }
  return false;
}

function checkCard(player: FootballerData, card: Card): { match: boolean; reason: string } {
  const val = card.value;

  if (card.type === 'position') {
    const match = positionMatches(player.position, val);
    return { match, reason: match ? '' : `${player.commonName} does not play as ${card.label}` };
  }

  if (card.type === 'age') {
    if (!player.dateOfBirth) return { match: false, reason: 'Date of birth unknown' };
    const age = getAge(player.dateOfBirth);
    if (val === 'under_23') return { match: age < 23, reason: age < 23 ? '' : `${player.commonName} is ${age}, not under 23` };
    if (val === 'age_23_30') return { match: age >= 23 && age <= 30, reason: age >= 23 && age <= 30 ? '' : `${player.commonName} is ${age}, not between 23–30` };
    if (val === 'over_30') return { match: age > 30, reason: age > 30 ? '' : `${player.commonName} is ${age}, not over 30` };
  }

  if (card.type === 'nationality') {
    const match = nationalityMatches(player.nationality, val);
    return { match, reason: match ? '' : `${player.commonName} is ${player.nationality}, not ${card.label}` };
  }

  if (card.type === 'club') {
    if (val === 'london') {
      const match = londonMatches(player);
      return { match, reason: match ? '' : `${player.commonName} has not played in London` };
    }
    if (val === 'ucl_winner') {
      const match = trophyMatches(player, val);
      return { match, reason: match ? '' : `${player.commonName} has not won the Champions League` };
    }
    const match = leagueMatches(player, val);
    return { match, reason: match ? '' : `${player.commonName} has not played in ${card.label}` };
  }

  return { match: false, reason: 'Unknown card type' };
}

export async function validateAnswer(
  name: string,
  piles: CentrePile[],
  usedPlayers: Set<string>,
  allowRetired: boolean
): Promise<ValidationResult & { footballer: FootballerData | null }> {
  const { footballer, source } = await resolvePlayer(name, allowRetired);

  if (!footballer) {
    return {
      valid: false,
      resolvedName: name,
      reason: `"${name}" not recognised as a footballer`,
      footballer: null,
    };
  }

  const normResolved = normaliseStr(footballer.name);
  if (usedPlayers.has(normResolved)) {
    return {
      valid: false,
      resolvedName: footballer.name,
      reason: `${footballer.name} has already been used this game`,
      footballer,
    };
  }

  // Only the top card of each pile sets the active constraint.
  // Cards placed beneath are history; placing a new card changes the requirement.
  const activeCards: Card[] = [];
  for (const pile of piles) {
    if (!pile.isBlocked && pile.cards.length > 0) {
      activeCards.push(pile.cards[pile.cards.length - 1]);
    }
  }

  for (const card of activeCards) {
    if (card.isAction) continue;
    const { match, reason } = checkCard(footballer, card);
    if (!match) {
      return {
        valid: false,
        resolvedName: footballer.name,
        reason,
        footballer,
      };
    }
  }

  return {
    valid: true,
    resolvedName: footballer.name,
    reason: `${footballer.name} is a valid answer!`,
    footballer,
  };
}
