// shared/contradictions.ts
// Logic for detecting card conflicts across centre piles.
// Used by both server (to enforce rules) and client (for visual feedback).

import type { Card, CentrePile } from './types';

// Brazil and Argentina are the only specific-nationality cards that fall
// within the 'south_american' regional card. All other specific cards
// (England, France, Spain, Germany, Portugal) are European — none are African.
const WITHIN_SOUTH_AMERICA = new Set(['brazil', 'argentina']);

type NatGroup = 'specific_sa' | 'specific_eu' | 'regional_sa' | 'regional_af';

function natGroup(value: string): NatGroup {
  if (value === 'south_american') return 'regional_sa';
  if (value === 'african') return 'regional_af';
  if (WITHIN_SOUTH_AMERICA.has(value)) return 'specific_sa';
  return 'specific_eu'; // england, france, spain, germany, portugal
}

/**
 * Returns true when two cards cannot both be satisfied by the same footballer.
 * Only meaningful for non-action cards of the same type.
 */
export function cardsContradict(a: Card, b: Card): boolean {
  if (a.isAction || b.isAction) return false;
  if (a.type !== b.type) return false;
  if (a.value === b.value) return false; // same card twice = redundant, not a conflict

  switch (a.type) {
    case 'position':
      // No footballer plays two positions simultaneously
      return true;

    case 'age':
      // Age bands are mutually exclusive
      return true;

    case 'nationality': {
      const ga = natGroup(a.value);
      const gb = natGroup(b.value);

      // Two different specific nationalities: no dual nationality in our model
      if ((ga === 'specific_sa' || ga === 'specific_eu') &&
          (gb === 'specific_sa' || gb === 'specific_eu')) {
        return true;
      }

      // Two different regional groups
      if (ga === 'regional_sa' && gb === 'regional_af') return true;
      if (ga === 'regional_af' && gb === 'regional_sa') return true;

      // Specific + regional: only compatible if the specific IS within the region
      // South American region
      if (ga === 'specific_sa' && gb === 'regional_sa') return false; // Brazil IS SA
      if (ga === 'regional_sa' && gb === 'specific_sa') return false;
      if (ga === 'specific_eu' && gb === 'regional_sa') return true;  // France is NOT SA
      if (ga === 'regional_sa' && gb === 'specific_eu') return true;
      // African region — none of our specific cards are African
      if ((ga === 'specific_sa' || ga === 'specific_eu') && gb === 'regional_af') return true;
      if (ga === 'regional_af' && (gb === 'specific_sa' || gb === 'specific_eu')) return true;

      return false;
    }

    case 'club': {
      // The five top-flight league cards are mutually exclusive — a player
      // competes in exactly one league at a time.
      const LEAGUES = new Set([
        'premier_league', 'la_liga', 'bundesliga', 'serie_a', 'ligue_1',
      ]);

      if (LEAGUES.has(a.value) && LEAGUES.has(b.value)) return true; // different leagues, always conflicts

      // London clubs (Arsenal, Chelsea, Spurs…) are in the English football
      // pyramid only — incompatible with any continental league card.
      if (a.value === 'london' && LEAGUES.has(b.value)) return b.value !== 'premier_league';
      if (b.value === 'london' && LEAGUES.has(a.value)) return a.value !== 'premier_league';

      // ucl_winner is compatible with every league and london.
      return false;
    }

    default:
      return false;
  }
}

/**
 * Would placing `card` on pile `pileIdx` create a contradiction with any
 * other pile's current top card?
 */
export function wouldCauseContradiction(
  card: Card,
  pileIdx: number,
  piles: CentrePile[]
): boolean {
  if (card.isAction) return false;

  for (let i = 0; i < piles.length; i++) {
    if (i === pileIdx) continue;
    const pile = piles[i];
    if (pile.isBlocked || pile.cards.length === 0) continue;
    const otherTop = pile.cards[pile.cards.length - 1];
    if (cardsContradict(card, otherTop)) return true;
  }
  return false;
}

/**
 * Returns the set of pile indices that would be invalid to play `card` onto.
 */
export function invalidPilesForCard(card: Card, piles: CentrePile[]): Set<number> {
  const invalid = new Set<number>();
  if (card.isAction) return invalid;

  piles.forEach((_, idx) => {
    if (wouldCauseContradiction(card, idx, piles)) {
      invalid.add(idx);
    }
  });
  return invalid;
}

/**
 * Checks whether the current top cards across all non-blocked piles
 * contain any pairwise contradiction (used for diagnostics / initial draw).
 */
export function topCardsContradict(piles: CentrePile[]): boolean {
  const tops = piles
    .filter((p) => !p.isBlocked && p.cards.length > 0)
    .map((p) => p.cards[p.cards.length - 1]);

  for (let i = 0; i < tops.length; i++) {
    for (let j = i + 1; j < tops.length; j++) {
      if (cardsContradict(tops[i], tops[j])) return true;
    }
  }
  return false;
}
