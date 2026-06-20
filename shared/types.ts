// shared/types.ts — shared TypeScript interfaces for client and server

export type GamePhase =
  | 'lobby'
  | 'buzz_in'
  | 'playing'
  | 'naming'
  | 'resolving'
  | 'game_over';

export type CardType = 'position' | 'age' | 'nationality' | 'club' | 'action';

export type ActionType =
  | 'BLOCK'
  | 'SWITCH_PLAY'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'EXTRA_TIME';

export interface Card {
  id: string;
  type: CardType;
  label: string;
  value: string;
  isAction: boolean;
  actionType?: ActionType;
  packId: string;
}

export interface CentrePile {
  id: string;
  cards: Card[];
  isBlocked: boolean;
}

export interface Player {
  id: string;
  socketId: string;
  name: string;
  avatarColor: string;
  handCount: number;
  hand?: Card[];
  isReady: boolean;
  isHost: boolean;
  isConnected: boolean;
  missNextTurn: boolean;
  extraDraws: number;
}

export interface GameSettings {
  numPiles: 2 | 3;
  timerDuration: 15 | 30 | 60;
  allowRetired: boolean;
  packId: string;
}

export interface PlayerStats {
  correctAnswers: number;
  wrongAnswers: number;
  actionCardsPlayed: number;
  fastestAnswerMs: number | null;
  cardsDrawn: number;
}

export interface GameState {
  roomCode: string;
  phase: GamePhase;
  players: Player[];
  centrePiles: CentrePile[];
  drawPileCount: number;
  currentPlayerId: string | null;
  turnDirection: 1 | -1;
  timerEndsAt: number | null;
  usedPlayers: string[];
  settings: GameSettings;
  stats: Record<string, PlayerStats>;
  winner: WinResult | null;
  pendingBlockChoice: boolean;
}

export interface WinResult {
  winnerId: string;
  winnerName: string;
  stats: Record<string, PlayerStats>;
  fastestAnswer: { playerName: string; ms: number } | null;
  mostActionCards: { playerName: string; count: number } | null;
}

export interface RoomState {
  roomCode: string;
  players: Player[];
  settings: GameSettings;
  phase: 'lobby';
}

export interface ValidationResult {
  valid: boolean;
  resolvedName: string;
  reason: string;
  timeTakenMs?: number;
}

// ── Socket event payloads (C→S) ───────────────────────────────────────────────

export interface CreateRoomPayload {
  playerName: string;
  avatarColor: string;
}

export interface JoinRoomPayload {
  roomCode: string;
  playerName: string;
  avatarColor: string;
}

export interface SearchMatchPayload {
  playerName: string;
  avatarColor: string;
}

export interface SetReadyPayload {
  ready: boolean;
}

export interface UpdateSettingsPayload {
  settings: GameSettings;
}

export interface PlayCardPayload {
  cardId: string;
  pileIndex?: number;
}

export interface SelectBlockTargetPayload {
  pileIndex: number;
}

export interface SubmitNamePayload {
  name: string;
}

// ── Socket event payloads (S→C) ───────────────────────────────────────────────

export interface RoomCreatedPayload {
  room: RoomState;
  playerId: string;
}

export interface RoomJoinedPayload {
  room: RoomState;
  playerId: string;
}

export interface RoomUpdatedPayload {
  room: RoomState;
}

export interface MatchFoundPayload {
  roomCode: string;
}

export interface GameStartedPayload {
  gameState: GameState;
}

export interface GameStatePayload {
  gameState: GameState;
}

export interface BuzzPhasePayload {
  pileAttributes: string[][];
  timeoutMs: number;
}

export interface BuzzResultPayload {
  winnerId: string;
  winnerName: string;
}

export interface TurnStartedPayload {
  playerId: string;
  hand: Card[] | null;
}

export interface CardPlayedPayload {
  playerId: string;
  cardId: string;
  card: Card;
  pileIndex: number | null;
}

export interface NamingPhasePayload {
  playerId: string;
  pileAttributes: string[][];
  timeLimit: number;
  endsAt: number;
}

export interface AnswerResultPayload {
  playerId: string;
  valid: boolean;
  resolvedName: string;
  reason: string;
  timeTakenMs: number;
}

export interface DrawCardsPayload {
  playerId: string;
  count: number;
  newHand?: Card[];
}

export interface TurnExpiredPayload {
  playerId: string;
}

export interface PlayerDisconnectedPayload {
  playerId: string;
}

export interface PlayerReconnectedPayload {
  playerId: string;
}

export interface GameOverPayload {
  result: WinResult;
}

export interface ActionBlockPayload {
  removedPileIndex: number;
  playerId: string;
}

export interface ActionSwitchPlayPayload {
  newDirection: 1 | -1;
}

export interface ActionEffectPayload {
  actionType: ActionType;
  targetPlayerId?: string;
  newDirection?: 1 | -1;
  newEndsAt?: number;
}

export interface ErrorPayload {
  message: string;
}

// ── Deck config ───────────────────────────────────────────────────────────────

export interface CardDefinition {
  type: CardType;
  label: string;
  value: string;
  count: number;
  isAction: boolean;
  actionType?: ActionType;
}

export interface DeckConfig {
  id: string;
  name: string;
  description: string;
  isPremium: boolean;
  cards: CardDefinition[];
}

// ── Leaderboard ───────────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  score: number;
  wins: number;
  gamesPlayed: number;
  winRate: number;
  fastestAnswerMs: number | null;
}

// ── Player autocomplete suggestions ──────────────────────────────────────────

export interface PlayerSuggestion {
  id: string;
  name: string;
  position: string;
  nationality: string;
  currentClub: string | null;
  photo?: string;
}

export interface PlayerSuggestionsPayload {
  query: string;
  suggestions: PlayerSuggestion[];
}

// ── Footballer data (server-side cache model) ─────────────────────────────────

export interface FootballerData {
  id: string;
  name: string;
  commonName: string;
  aliases: string[];
  position: string;
  nationality: string;
  dateOfBirth: string;
  currentClub: string | null;
  currentLeague: string | null;
  careerClubs: string[];
  careerLeagues: string[];
  trophies: string[];
  isRetired: boolean;
}
