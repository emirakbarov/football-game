// client/src/hooks/useGame.ts
import { useEffect } from 'react';
import { connectSocket, getSocket } from '../lib/socket';
import { useGameStore } from '../store/gameStore';
import { track } from '../lib/posthog';
import type {
  RoomCreatedPayload,
  RoomJoinedPayload,
  RoomUpdatedPayload,
  GameStartedPayload,
  GameStatePayload,
  BuzzPhasePayload,
  BuzzResultPayload,
  NamingPhasePayload,
  AnswerResultPayload,
  DrawCardsPayload,
  TurnExpiredPayload,
  GameOverPayload,
  ActionEffectPayload,
  MatchFoundPayload,
  PlayerSuggestionsPayload,
  Card,
  GameSettings,
} from '@shared/types';

// Module-level flag: socket handlers are registered exactly once regardless of
// how many components call useGame() simultaneously.
let _handlersRegistered = false;

export function useGame() {
  const store = useGameStore();

  useEffect(() => {
    if (_handlersRegistered) return;
    _handlersRegistered = true;

    const socket = connectSocket();

    store.setConnectionStatus('connecting');

    socket.on('connect', () => {
      store.setConnectionStatus('connected');
    });

    socket.on('disconnect', () => {
      store.setConnectionStatus('connecting');
    });

    socket.on('reconnect_attempt', () => {
      store.setConnectionStatus('connecting');
    });

    socket.on('reconnect_failed', () => {
      store.setConnectionStatus('error');
    });

    socket.on('connect_error', () => {
      // Only mark as error if we've been trying for a while;
      // brief connect_error during server startup is normal.
      if (!socket.active) {
        store.setConnectionStatus('error');
      }
    });

    socket.on('room_created', (payload: RoomCreatedPayload) => {
      store.setMyPlayerId(payload.playerId);
      store.setRoomState(payload.room);
      store.setAppPhase('lobby');
    });

    socket.on('room_joined', (payload: RoomJoinedPayload) => {
      store.setMyPlayerId(payload.playerId);
      store.setRoomState(payload.room);
      store.setAppPhase('lobby');
    });

    socket.on('room_updated', (payload: RoomUpdatedPayload) => {
      store.setRoomState(payload.room);
    });

    socket.on('match_found', (_payload: MatchFoundPayload) => {
      store.setIsSearching(false);
    });

    socket.on('searching', ({ inQueue }: { inQueue: boolean }) => {
      store.setIsSearching(inQueue);
    });

    socket.on('game_started', (payload: GameStartedPayload) => {
      store.setGameState(payload.gameState);
      store.setAppPhase('game');
      track('game_started', { roomCode: payload.gameState.roomCode });
    });

    socket.on('game_state', (payload: GameStatePayload) => {
      store.setGameState(payload.gameState);
    });

    socket.on('your_hand', ({ hand }: { hand: Card[] }) => {
      store.setMyHand(hand);
    });

    socket.on('your_turn', ({ hand }: { hand: Card[] }) => {
      store.setMyHand(hand);
      store.setSelectedCardId(null);
    });

    socket.on('draw_cards', (payload: DrawCardsPayload) => {
      if (payload.newHand) {
        store.setMyHand(payload.newHand);
      }
    });

    socket.on('buzz_phase_started', (_payload: BuzzPhasePayload) => {
      store.clearNamingPhase();
    });

    socket.on('buzz_result', (_payload: BuzzResultPayload) => {
      // UI reacts to game_state update
    });

    socket.on('turn_started', () => {
      store.setSelectedCardId(null);
      store.clearNamingPhase();
      store.setLastAnswer(null);
    });

    socket.on('turn_skipped', () => {
      // handled via game_state
    });

    socket.on('naming_phase_started', (payload: NamingPhasePayload) => {
      store.setNamingPhase({
        active: true,
        playerId: payload.playerId,
        pileAttributes: payload.pileAttributes,
        endsAt: payload.endsAt,
      });
    });

    socket.on('answer_result', (payload: AnswerResultPayload) => {
      store.setLastAnswer({
        valid: payload.valid,
        resolvedName: payload.resolvedName,
        reason: payload.reason,
        timeTakenMs: payload.timeTakenMs,
        playerId: payload.playerId,
      });
      store.clearNamingPhase();

      const event = payload.valid ? 'correct_answer' : 'wrong_answer';
      track(event, { name: payload.resolvedName, timeTakenMs: payload.timeTakenMs });
    });

    socket.on('turn_expired', (_payload: TurnExpiredPayload) => {
      store.clearNamingPhase();
    });

    socket.on('action_effect', (payload: ActionEffectPayload) => {
      if (payload.actionType === 'EXTRA_TIME' && payload.newEndsAt) {
        store.setNamingPhase({
          ...store.namingPhase,
          endsAt: payload.newEndsAt,
        });
      }
    });

    socket.on(
      'choose_block_target',
      ({ availablePiles }: { availablePiles: { index: number }[] }) => {
        store.setPendingBlockChoice(
          true,
          availablePiles.map((p) => p.index)
        );
      }
    );

    socket.on('card_played', () => {
      track('card_played');
      store.setPendingBlockChoice(false);
    });

    socket.on('game_over', (payload: GameOverPayload) => {
      store.setWinResult(payload.result);
      store.setAppPhase('win');
      track('game_won', { winnerId: payload.result.winnerId });
    });

    socket.on('player_disconnected', ({ playerId }: { playerId: string }) => {
      store.addToast({ message: `A player disconnected`, type: 'warning' });
    });

    socket.on('player_suggestions', (payload: PlayerSuggestionsPayload) => {
      store.setPlayerSuggestions(payload.suggestions);
    });

    socket.on('error', ({ message }: { message: string }) => {
      store.addToast({ message, type: 'error' });
    });

    return () => {
      // Don't disconnect on component unmount — keep socket alive for navigation
    };
  }, []);

  const createRoom = (playerName: string, avatarColor: string) => {
    const socket = getSocket();
    socket.emit('create_room', { playerName, avatarColor });
  };

  const joinRoom = (roomCode: string, playerName: string, avatarColor: string) => {
    const socket = getSocket();
    socket.emit('join_room', { roomCode, playerName, avatarColor });
  };

  const searchMatch = (playerName: string, avatarColor: string) => {
    const socket = getSocket();
    socket.emit('search_match', { playerName, avatarColor });
  };

  const cancelSearch = () => {
    const socket = getSocket();
    socket.emit('cancel_search');
  };

  const setReady = (ready: boolean) => {
    const socket = getSocket();
    socket.emit('set_ready', { ready });
  };

  const updateSettings = (settings: GameSettings) => {
    const socket = getSocket();
    socket.emit('update_settings', { settings });
  };

  const startGame = () => {
    const socket = getSocket();
    socket.emit('start_game');
  };

  const buzzIn = () => {
    const socket = getSocket();
    socket.emit('buzz_in');
  };

  const playCard = (cardId: string, pileIndex?: number) => {
    const socket = getSocket();
    socket.emit('play_card', { cardId, pileIndex });
  };

  const selectBlockTarget = (pileIndex: number) => {
    const socket = getSocket();
    socket.emit('select_block_target', { pileIndex });
    store.setPendingBlockChoice(false);
  };

  const searchPlayers = (query: string) => {
    const socket = getSocket();
    socket.emit('search_players', { query });
  };

  const submitName = (name: string) => {
    const socket = getSocket();
    socket.emit('submit_name', { name });
  };

  const playAgain = () => {
    const socket = getSocket();
    socket.emit('play_again');
  };

  return {
    createRoom,
    joinRoom,
    searchMatch,
    cancelSearch,
    setReady,
    updateSettings,
    startGame,
    buzzIn,
    playCard,
    selectBlockTarget,
    searchPlayers,
    submitName,
    playAgain,
  };
}
