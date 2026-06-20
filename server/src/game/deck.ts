// server/src/game/deck.ts
import { nanoid } from 'nanoid';
import type { Card, DeckConfig, CardDefinition } from '../../../shared/types';

export const BASE_DECK_CONFIG: DeckConfig = {
  id: 'base',
  name: 'Base Pack',
  description: 'The standard Ball Knowledge deck',
  isPremium: false,
  cards: [
    // Position cards (40)
    { type: 'position', label: 'Goalkeeper', value: 'goalkeeper', count: 6, isAction: false },
    { type: 'position', label: 'Defender', value: 'defender', count: 8, isAction: false },
    { type: 'position', label: 'Midfielder', value: 'midfielder', count: 10, isAction: false },
    { type: 'position', label: 'Winger', value: 'winger', count: 8, isAction: false },
    { type: 'position', label: 'Striker', value: 'striker', count: 8, isAction: false },
    // Age cards (15)
    { type: 'age', label: 'Under 23', value: 'under_23', count: 5, isAction: false },
    { type: 'age', label: '23 to 30', value: 'age_23_30', count: 5, isAction: false },
    { type: 'age', label: 'Over 30', value: 'over_30', count: 5, isAction: false },
    // Nationality cards (20)
    { type: 'nationality', label: 'English', value: 'england', count: 3, isAction: false },
    { type: 'nationality', label: 'French', value: 'france', count: 3, isAction: false },
    { type: 'nationality', label: 'Spanish', value: 'spain', count: 2, isAction: false },
    { type: 'nationality', label: 'German', value: 'germany', count: 2, isAction: false },
    { type: 'nationality', label: 'Brazilian', value: 'brazil', count: 2, isAction: false },
    { type: 'nationality', label: 'Argentine', value: 'argentina', count: 2, isAction: false },
    { type: 'nationality', label: 'Portuguese', value: 'portugal', count: 2, isAction: false },
    { type: 'nationality', label: 'African', value: 'african', count: 2, isAction: false },
    { type: 'nationality', label: 'South American', value: 'south_american', count: 2, isAction: false },
    // Club/league/city cards (15)
    { type: 'club', label: 'Premier League', value: 'premier_league', count: 3, isAction: false },
    { type: 'club', label: 'La Liga', value: 'la_liga', count: 2, isAction: false },
    { type: 'club', label: 'Bundesliga', value: 'bundesliga', count: 2, isAction: false },
    { type: 'club', label: 'Serie A', value: 'serie_a', count: 2, isAction: false },
    { type: 'club', label: 'Ligue 1', value: 'ligue_1', count: 2, isAction: false },
    { type: 'club', label: 'Played in London', value: 'london', count: 2, isAction: false },
    { type: 'club', label: 'Champions League Winner', value: 'ucl_winner', count: 2, isAction: false },
    // Action cards (15)
    { type: 'action', label: 'BLOCK', value: 'block', count: 3, isAction: true, actionType: 'BLOCK' },
    { type: 'action', label: 'SWITCH PLAY', value: 'switch_play', count: 3, isAction: true, actionType: 'SWITCH_PLAY' },
    { type: 'action', label: 'YELLOW CARD', value: 'yellow_card', count: 3, isAction: true, actionType: 'YELLOW_CARD' },
    { type: 'action', label: 'RED CARD', value: 'red_card', count: 2, isAction: true, actionType: 'RED_CARD' },
    { type: 'action', label: 'EXTRA TIME', value: 'extra_time', count: 4, isAction: true, actionType: 'EXTRA_TIME' },
  ],
};

export const AVAILABLE_PACKS: DeckConfig[] = [BASE_DECK_CONFIG];

export function buildDeck(config: DeckConfig): Card[] {
  const cards: Card[] = [];
  for (const def of config.cards) {
    for (let i = 0; i < def.count; i++) {
      cards.push({
        id: nanoid(8),
        type: def.type,
        label: def.label,
        value: def.value,
        isAction: def.isAction,
        actionType: def.actionType,
        packId: config.id,
      });
    }
  }
  return shuffleDeck(cards);
}

export function shuffleDeck<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function getDeckConfig(packId: string): DeckConfig {
  return AVAILABLE_PACKS.find((p) => p.id === packId) ?? BASE_DECK_CONFIG;
}
