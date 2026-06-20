// client/src/store/gameStore.ts
import { create } from 'zustand';
import type {
  GameState,
  RoomState,
  Card,
  WinResult,
  GameSettings,
  PlayerSuggestion,
} from '@shared/types';

export type AppPhase = 'home' | 'lobby' | 'game' | 'win';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface NamingPhaseState {
  active: boolean;
  playerId: string | null;
  pileAttributes: string[][];
  endsAt: number | null;
}

interface AnswerFeedback {
  valid: boolean;
  resolvedName: string;
  reason: string;
  timeTakenMs: number;
  playerId: string;
}

interface GameStore {
  // Connection
  connectionStatus: ConnectionStatus;
  setConnectionStatus: (s: ConnectionStatus) => void;

  // Identity
  myPlayerId: string | null;
  myHand: Card[];
  setMyPlayerId: (id: string) => void;
  setMyHand: (hand: Card[]) => void;

  // App navigation
  appPhase: AppPhase;
  setAppPhase: (p: AppPhase) => void;

  // Lobby
  roomState: RoomState | null;
  setRoomState: (r: RoomState | null) => void;

  // Game
  gameState: GameState | null;
  setGameState: (g: GameState | null) => void;

  // Naming phase
  namingPhase: NamingPhaseState;
  setNamingPhase: (n: NamingPhaseState) => void;
  clearNamingPhase: () => void;

  // Answer feedback
  lastAnswer: AnswerFeedback | null;
  setLastAnswer: (a: AnswerFeedback | null) => void;

  // Win
  winResult: WinResult | null;
  setWinResult: (w: WinResult | null) => void;

  // Matchmaking
  isSearching: boolean;
  setIsSearching: (v: boolean) => void;

  // Selected card state
  selectedCardId: string | null;
  setSelectedCardId: (id: string | null) => void;

  // Block pile choice
  pendingBlockChoice: boolean;
  availableBlockPiles: number[];
  setPendingBlockChoice: (v: boolean, piles?: number[]) => void;

  // Player autocomplete
  playerSuggestions: PlayerSuggestion[];
  setPlayerSuggestions: (s: PlayerSuggestion[]) => void;
  clearPlayerSuggestions: () => void;

  // Toast/notifications
  toasts: Toast[];
  addToast: (t: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;

  // Reset
  reset: () => void;
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

const DEFAULT_NAMING_PHASE: NamingPhaseState = {
  active: false,
  playerId: null,
  pileAttributes: [],
  endsAt: null,
};

let toastCounter = 0;

export const useGameStore = create<GameStore>((set, get) => ({
  connectionStatus: 'disconnected',
  setConnectionStatus: (s) => set({ connectionStatus: s }),

  myPlayerId: null,
  myHand: [],
  setMyPlayerId: (id) => set({ myPlayerId: id }),
  setMyHand: (hand) => set({ myHand: hand }),

  appPhase: 'home',
  setAppPhase: (p) => set({ appPhase: p }),

  roomState: null,
  setRoomState: (r) => set({ roomState: r }),

  gameState: null,
  setGameState: (g) => set({ gameState: g }),

  namingPhase: DEFAULT_NAMING_PHASE,
  setNamingPhase: (n) => set({ namingPhase: n }),
  clearNamingPhase: () => set({ namingPhase: DEFAULT_NAMING_PHASE }),

  lastAnswer: null,
  setLastAnswer: (a) => set({ lastAnswer: a }),

  winResult: null,
  setWinResult: (w) => set({ winResult: w }),

  isSearching: false,
  setIsSearching: (v) => set({ isSearching: v }),

  selectedCardId: null,
  setSelectedCardId: (id) => set({ selectedCardId: id }),

  pendingBlockChoice: false,
  availableBlockPiles: [],
  setPendingBlockChoice: (v, piles) =>
    set({ pendingBlockChoice: v, availableBlockPiles: piles ?? [] }),

  playerSuggestions: [],
  setPlayerSuggestions: (s) => set({ playerSuggestions: s }),
  clearPlayerSuggestions: () => set({ playerSuggestions: [] }),

  toasts: [],
  addToast: (t) => {
    const id = String(++toastCounter);
    const toast: Toast = { ...t, id };
    set((s) => ({ toasts: [...s.toasts, toast] }));
    const duration = t.duration ?? 3000;
    setTimeout(() => get().removeToast(id), duration);
  },
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  reset: () =>
    set({
      myPlayerId: null,
      myHand: [],
      appPhase: 'home',
      roomState: null,
      gameState: null,
      namingPhase: DEFAULT_NAMING_PHASE,
      lastAnswer: null,
      winResult: null,
      isSearching: false,
      selectedCardId: null,
      pendingBlockChoice: false,
      availableBlockPiles: [],
    }),
}));
