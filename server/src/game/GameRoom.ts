// server/src/game/GameRoom.ts
import { nanoid } from 'nanoid';
import { Server, Socket } from 'socket.io';
import { buildDeck, getDeckConfig, shuffleDeck } from './deck';
import { validateAnswer } from './validation';
import { cardsContradict, wouldCauseContradiction } from '../../../shared/contradictions';
import { registerPlayerName } from '../services/leaderboard';
import type {
  Card,
  CentrePile,
  Player,
  GameState,
  GamePhase,
  GameSettings,
  PlayerStats,
  WinResult,
  RoomState,
  ActionType,
} from '../../../shared/types';

const DEFAULT_SETTINGS: GameSettings = {
  numPiles: 2,
  timerDuration: 30,
  allowRetired: false,
  packId: 'base',
};

const HAND_SIZE = 7;
const BUZZ_IN_TIMEOUT = 10_000;

export class GameRoom {
  roomCode: string;
  private io: Server;
  players: Map<string, Player> = new Map();
  private socketToPlayer: Map<string, string> = new Map();
  settings: GameSettings = { ...DEFAULT_SETTINGS };
  phase: GamePhase = 'lobby';
  private deck: Card[] = [];
  private drawPile: Card[] = [];
  centrePiles: CentrePile[] = [];
  private currentPlayerIndex = 0;
  turnDirection: 1 | -1 = 1;
  usedPlayers: Set<string> = new Set();
  private timer: NodeJS.Timeout | null = null;
  timerEndsAt: number | null = null;
  stats: Map<string, PlayerStats> = new Map();
  hostId: string;
  private pendingBlockChoice = false;
  private namingStartedAt: number | null = null;
  private buzzTimeout: NodeJS.Timeout | null = null;
  winner: WinResult | null = null;
  private buzzedPlayers: Set<string> = new Set();
  onEmpty?: (roomCode: string) => void;

  constructor(io: Server, hostId: string, roomCode: string) {
    this.io = io;
    this.hostId = hostId;
    this.roomCode = roomCode;
  }

  // ── Player management ────────────────────────────────────────────────────────

  addPlayer(socket: Socket, name: string, avatarColor: string): Player {
    const playerId = nanoid(10);
    const player: Player = {
      id: playerId,
      socketId: socket.id,
      name,
      avatarColor,
      handCount: 0,
      hand: [],
      isReady: false,
      isHost: this.players.size === 0,
      isConnected: true,
      missNextTurn: false,
      extraDraws: 0,
    };
    this.players.set(playerId, player);
    this.socketToPlayer.set(socket.id, playerId);
    this.stats.set(playerId, {
      correctAnswers: 0,
      wrongAnswers: 0,
      actionCardsPlayed: 0,
      fastestAnswerMs: null,
      cardsDrawn: 0,
    });
    socket.join(this.roomCode);
    registerPlayerName(playerId, name).catch(() => {});
    return player;
  }

  reconnectPlayer(socket: Socket, playerId: string): boolean {
    const player = this.players.get(playerId);
    if (!player) return false;
    const oldSocketId = player.socketId;
    this.socketToPlayer.delete(oldSocketId);
    player.socketId = socket.id;
    player.isConnected = true;
    this.socketToPlayer.set(socket.id, playerId);
    socket.join(this.roomCode);
    return true;
  }

  disconnectPlayer(socketId: string): string | null {
    const playerId = this.socketToPlayer.get(socketId);
    if (!playerId) return null;
    const player = this.players.get(playerId);
    if (!player) return null;
    player.isConnected = false;

    if (this.phase === 'lobby') {
      this.players.delete(playerId);
      this.socketToPlayer.delete(socketId);
      if (player.isHost && this.players.size > 0) {
        const next = this.players.values().next().value;
        if (next) {
          next.isHost = true;
          this.hostId = next.id;
        }
      }
    }

    if (this.players.size === 0 && this.onEmpty) {
      this.onEmpty(this.roomCode);
    }

    return playerId;
  }

  getPlayerBySocket(socketId: string): Player | null {
    const playerId = this.socketToPlayer.get(socketId);
    if (!playerId) return null;
    return this.players.get(playerId) ?? null;
  }

  getPlayerById(playerId: string): Player | null {
    return this.players.get(playerId) ?? null;
  }

  // ── Lobby ────────────────────────────────────────────────────────────────────

  setReady(playerId: string, ready: boolean): void {
    const p = this.players.get(playerId);
    if (p) p.isReady = ready;
    this.broadcastRoomState();
  }

  updateSettings(playerId: string, settings: GameSettings): void {
    if (playerId !== this.hostId) return;
    this.settings = { ...settings };
    this.broadcastRoomState();
  }

  canStart(): boolean {
    if (this.players.size < 2) return false;
    return [...this.players.values()].every((p) => p.isReady || p.id === this.hostId);
  }

  // ── Game start ───────────────────────────────────────────────────────────────

  startGame(): void {
    if (!this.canStart()) return;
    this.phase = 'buzz_in';

    const config = getDeckConfig(this.settings.packId);
    this.deck = buildDeck(config);
    this.drawPile = [...this.deck];

    for (const player of this.players.values()) {
      player.hand = [];
      player.handCount = 0;
      player.missNextTurn = false;
      player.extraDraws = 0;
      player.isReady = false;
    }

    for (let i = 0; i < HAND_SIZE; i++) {
      for (const player of this.players.values()) {
        const card = this.drawPile.pop();
        if (card) {
          player.hand!.push(card);
          player.handCount++;
        }
      }
    }

    const numPiles = this.settings.numPiles;
    this.centrePiles = [];
    for (let i = 0; i < numPiles; i++) {
      const pile: CentrePile = { id: nanoid(6), cards: [], isBlocked: false };
      this.centrePiles.push(pile);

      // Draw a non-action card that doesn't contradict any already-placed pile
      const tried: Card[] = [];
      while (this.drawPile.length > 0) {
        const candidate = this.drawPile.pop()!;
        if (candidate.isAction) { tried.push(candidate); continue; }

        const conflicts = this.centrePiles.slice(0, i).some((p) => {
          if (p.cards.length === 0) return false;
          const top = p.cards[p.cards.length - 1];
          // Reject impossible combinations AND same-type cards (e.g. Midfielder+Midfielder
          // is valid but boring and locks out all other position plays).
          return cardsContradict(candidate, top) || candidate.type === top.type;
        });

        if (!conflicts) {
          pile.cards.push(candidate);
          break;
        }
        tried.push(candidate);
      }

      // If every remaining card contradicts something, fall back to the first
      // non-action card we tried (better than an empty pile)
      if (pile.cards.length === 0) {
        const fallback = tried.find((c) => !c.isAction);
        if (fallback) {
          pile.cards.push(fallback);
          tried.splice(tried.indexOf(fallback), 1);
        }
      }

      // Return tried/rejected cards to the bottom of the draw pile
      this.drawPile.unshift(...tried);
    }

    this.turnDirection = 1;
    this.currentPlayerIndex = 0;
    this.usedPlayers = new Set();
    this.winner = null;
    this.buzzedPlayers = new Set();

    this.io.to(this.roomCode).emit('game_started', { gameState: this.getPublicState() });

    for (const player of this.players.values()) {
      const socket = this.io.sockets.sockets.get(player.socketId);
      if (socket) {
        socket.emit('your_hand', { hand: player.hand });
      }
    }

    this.startBuzzPhase();
  }

  // ── Buzz-in phase ────────────────────────────────────────────────────────────

  private startBuzzPhase(): void {
    this.phase = 'buzz_in';
    this.buzzedPlayers = new Set();

    const pileAttributes = this.centrePiles.map((pile) => {
      const top = pile.cards[pile.cards.length - 1];
      return top ? [top.label] : [];
    });

    this.io.to(this.roomCode).emit('buzz_phase_started', {
      pileAttributes,
      timeoutMs: BUZZ_IN_TIMEOUT,
    });

    this.buzzTimeout = setTimeout(() => {
      this.resolveBuzz(null);
    }, BUZZ_IN_TIMEOUT);
  }

  handleBuzzIn(playerId: string): void {
    if (this.phase !== 'buzz_in') return;
    if (this.buzzedPlayers.has(playerId)) return;
    this.buzzedPlayers.add(playerId);
    this.resolveBuzz(playerId);
  }

  private resolveBuzz(winnerId: string | null): void {
    if (this.buzzTimeout) {
      clearTimeout(this.buzzTimeout);
      this.buzzTimeout = null;
    }

    const playerList = [...this.players.values()].filter((p) => p.isConnected);
    let winner: Player;

    if (winnerId) {
      winner = this.players.get(winnerId)!;
    } else {
      winner = playerList[Math.floor(Math.random() * playerList.length)];
    }

    this.currentPlayerIndex = playerList.findIndex((p) => p.id === winner.id);
    if (this.currentPlayerIndex === -1) this.currentPlayerIndex = 0;

    this.io.to(this.roomCode).emit('buzz_result', {
      winnerId: winner.id,
      winnerName: winner.name,
    });

    // Let clients display the winner banner for 1.5s, then start the turn.
    setTimeout(() => {
      this.startTurn();
    }, 1500);
  }

  // ── Turn flow ────────────────────────────────────────────────────────────────

  private startTurn(): void {
    this.phase = 'playing';
    const players = this.getActivePlayers();
    const currentPlayer = players[this.currentPlayerIndex % players.length];

    if (!currentPlayer) return;

    if (currentPlayer.missNextTurn) {
      currentPlayer.missNextTurn = false;
      if (currentPlayer.extraDraws > 0) {
        this.drawCards(currentPlayer.id, currentPlayer.extraDraws);
        currentPlayer.extraDraws = 0;
      }
      this.io.to(this.roomCode).emit('turn_skipped', {
        playerId: currentPlayer.id,
        playerName: currentPlayer.name,
      });
      this.advanceTurn();
      return;
    }

    // Push updated phase + currentPlayerId to all clients so the buzz overlay
    // dismisses and the correct player's UI activates.
    this.io.to(this.roomCode).emit('game_state', { gameState: this.getPublicState() });

    this.io.to(this.roomCode).emit('turn_started', {
      playerId: currentPlayer.id,
    });

    const socket = this.io.sockets.sockets.get(currentPlayer.socketId);
    if (socket) {
      socket.emit('your_turn', { hand: currentPlayer.hand });
    }
  }

  handlePlayCard(playerId: string, cardId: string, pileIndex?: number): void {
    if (this.phase !== 'playing') return;
    const players = this.getActivePlayers();
    const current = players[this.currentPlayerIndex % players.length];
    if (!current || current.id !== playerId) return;

    const cardIndex = current.hand!.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) return;

    const card = current.hand!.splice(cardIndex, 1)[0];
    current.handCount--;

    if (card.isAction) {
      this.handleActionCard(playerId, card);
      return;
    }

    if (pileIndex === undefined || pileIndex < 0 || pileIndex >= this.centrePiles.length) return;
    const pile = this.centrePiles[pileIndex];
    if (pile.isBlocked) return;

    // Reject plays that would make an impossible cross-pile combination
    if (wouldCauseContradiction(card, pileIndex, this.centrePiles)) {
      current.hand!.push(card);
      current.handCount++;
      const socket = this.io.sockets.sockets.get(current.socketId);
      if (socket) {
        socket.emit('error', { message: `${card.label} conflicts with another pile — pick a different pile or card` });
        socket.emit('your_hand', { hand: current.hand });
      }
      return;
    }

    pile.cards.push(card);

    this.io.to(this.roomCode).emit('card_played', {
      playerId,
      cardId,
      card,
      pileIndex,
    });

    this.io.to(this.roomCode).emit('game_state', { gameState: this.getPublicState() });

    const winCheck = this.checkWin();
    if (winCheck) {
      this.endGame(winCheck);
      return;
    }

    this.startNamingPhase(playerId);
  }

  private handleActionCard(playerId: string, card: Card): void {
    const player = this.players.get(playerId)!;
    const stats = this.stats.get(playerId)!;
    stats.actionCardsPlayed++;

    this.io.to(this.roomCode).emit('card_played', {
      playerId,
      cardId: card.id,
      card,
      pileIndex: null,
    });

    const players = this.getActivePlayers();
    const nextIndex = (this.currentPlayerIndex + this.turnDirection + players.length) % players.length;
    const nextPlayer = players[nextIndex];

    switch (card.actionType as ActionType) {
      case 'BLOCK': {
        this.pendingBlockChoice = true;
        this.phase = 'playing';
        const socket = this.io.sockets.sockets.get(player.socketId);
        if (socket) {
          socket.emit('choose_block_target', {
            availablePiles: this.centrePiles
              .map((p, i) => ({ index: i, isBlocked: p.isBlocked }))
              .filter((p) => !p.isBlocked),
          });
        }
        break;
      }
      case 'SWITCH_PLAY': {
        this.turnDirection = this.turnDirection === 1 ? -1 : 1;
        this.io.to(this.roomCode).emit('action_effect', {
          actionType: 'SWITCH_PLAY',
          newDirection: this.turnDirection,
        });
        this.io.to(this.roomCode).emit('game_state', { gameState: this.getPublicState() });
        this.advanceTurn();
        break;
      }
      case 'YELLOW_CARD': {
        if (nextPlayer) {
          nextPlayer.missNextTurn = true;
          nextPlayer.extraDraws = (nextPlayer.extraDraws || 0) + 1;
          this.io.to(this.roomCode).emit('action_effect', {
            actionType: 'YELLOW_CARD',
            targetPlayerId: nextPlayer.id,
          });
        }
        this.advanceTurn();
        break;
      }
      case 'RED_CARD': {
        if (nextPlayer) {
          nextPlayer.missNextTurn = true;
          nextPlayer.extraDraws = (nextPlayer.extraDraws || 0) + 3;
          this.io.to(this.roomCode).emit('action_effect', {
            actionType: 'RED_CARD',
            targetPlayerId: nextPlayer.id,
          });
        }
        this.advanceTurn();
        break;
      }
      case 'EXTRA_TIME': {
        const newEndsAt = Date.now() + this.settings.timerDuration * 1000;
        this.timerEndsAt = newEndsAt;
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => this.handleTimerExpiry(playerId), this.settings.timerDuration * 1000);
        this.io.to(this.roomCode).emit('action_effect', {
          actionType: 'EXTRA_TIME',
          newEndsAt,
        });
        this.startNamingPhase(playerId);
        break;
      }
    }

    if (card.actionType !== 'EXTRA_TIME') {
      const winCheck = this.checkWin();
      if (winCheck) {
        this.endGame(winCheck);
      }
    }
  }

  handleBlockTarget(playerId: string, pileIndex: number): void {
    if (!this.pendingBlockChoice) return;
    const players = this.getActivePlayers();
    const current = players[this.currentPlayerIndex % players.length];
    if (!current || current.id !== playerId) return;

    if (pileIndex < 0 || pileIndex >= this.centrePiles.length) return;
    const pile = this.centrePiles[pileIndex];
    if (pile.isBlocked) return;

    pile.isBlocked = true;
    this.pendingBlockChoice = false;

    this.io.to(this.roomCode).emit('action_effect', {
      actionType: 'BLOCK',
      removedPileIndex: pileIndex,
    });

    this.io.to(this.roomCode).emit('game_state', { gameState: this.getPublicState() });
    this.advanceTurn();
  }

  // ── Naming phase ─────────────────────────────────────────────────────────────

  private startNamingPhase(playerId: string): void {
    this.phase = 'naming';
    this.namingStartedAt = Date.now();
    const timeLimit = this.settings.timerDuration;
    const endsAt = Date.now() + timeLimit * 1000;
    this.timerEndsAt = endsAt;

    const pileAttributes = this.centrePiles.map((pile) => {
      if (pile.isBlocked || pile.cards.length === 0) return [];
      const top = pile.cards[pile.cards.length - 1];
      return top ? [top.label] : [];
    });

    this.io.to(this.roomCode).emit('naming_phase_started', {
      playerId,
      pileAttributes,
      timeLimit,
      endsAt,
    });

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.handleTimerExpiry(playerId), timeLimit * 1000);
  }

  async handleNameSubmit(playerId: string, name: string): Promise<void> {
    if (this.phase !== 'naming') return;
    const players = this.getActivePlayers();
    const current = players[this.currentPlayerIndex % players.length];
    if (!current || current.id !== playerId) return;

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.timerEndsAt = null;

    const timeTakenMs = this.namingStartedAt ? Date.now() - this.namingStartedAt : 0;
    this.namingStartedAt = null;

    const result = await validateAnswer(
      name,
      this.centrePiles,
      this.usedPlayers,
      this.settings.allowRetired
    );

    const playerStats = this.stats.get(playerId)!;

    if (result.valid && result.footballer) {
      this.usedPlayers.add(
        result.resolvedName
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9\s]/g, '')
      );
      playerStats.correctAnswers++;
      if (playerStats.fastestAnswerMs === null || timeTakenMs < playerStats.fastestAnswerMs) {
        playerStats.fastestAnswerMs = timeTakenMs;
      }
    } else {
      playerStats.wrongAnswers++;
      this.drawCards(playerId, 2);
    }

    this.io.to(this.roomCode).emit('answer_result', {
      playerId,
      valid: result.valid,
      resolvedName: result.resolvedName,
      reason: result.reason,
      timeTakenMs,
    });

    this.io.to(this.roomCode).emit('game_state', { gameState: this.getPublicState() });

    await new Promise<void>((r) => setTimeout(r, 1500));
    this.advanceTurn();
  }

  private handleTimerExpiry(playerId: string): void {
    if (this.phase !== 'naming') return;
    this.timer = null;
    this.timerEndsAt = null;
    this.namingStartedAt = null;

    const playerStats = this.stats.get(playerId)!;
    playerStats.wrongAnswers++;
    this.drawCards(playerId, 1);

    this.io.to(this.roomCode).emit('turn_expired', { playerId });
    this.io.to(this.roomCode).emit('game_state', { gameState: this.getPublicState() });

    setTimeout(() => {
      this.advanceTurn();
    }, 1500);
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private drawCards(playerId: string, count: number): void {
    const player = this.players.get(playerId);
    if (!player) return;
    const stats = this.stats.get(playerId)!;

    for (let i = 0; i < count; i++) {
      if (this.drawPile.length === 0) {
        this.reshufflePiles();
      }
      const card = this.drawPile.pop();
      if (card) {
        player.hand!.push(card);
        player.handCount++;
        stats.cardsDrawn++;
      }
    }

    const socket = this.io.sockets.sockets.get(player.socketId);
    if (socket) {
      socket.emit('draw_cards', { count, newHand: player.hand });
    }

    this.io.to(this.roomCode).emit('player_drew', { playerId, count });
  }

  private reshufflePiles(): void {
    const discards: Card[] = [];
    for (const pile of this.centrePiles) {
      if (pile.cards.length > 1) {
        discards.push(...pile.cards.splice(0, pile.cards.length - 1));
      }
    }
    this.drawPile = shuffleDeck(discards);
  }

  private advanceTurn(): void {
    const players = this.getActivePlayers();
    if (players.length === 0) return;
    this.currentPlayerIndex =
      (this.currentPlayerIndex + this.turnDirection + players.length) % players.length;
    this.startTurn();
  }

  private getActivePlayers(): Player[] {
    return [...this.players.values()].filter((p) => p.isConnected);
  }

  private checkWin(): string | null {
    for (const player of this.players.values()) {
      if (player.handCount === 0) return player.id;
    }
    return null;
  }

  private endGame(winnerId: string): void {
    if (this.timer) clearTimeout(this.timer);
    this.phase = 'game_over';
    const winner = this.players.get(winnerId)!;

    const statsObj: Record<string, import('../../../shared/types').PlayerStats> = {};
    for (const [id, s] of this.stats.entries()) {
      statsObj[id] = s;
    }

    let fastestAnswer: WinResult['fastestAnswer'] = null;
    let fastestMs = Infinity;
    let mostActionCards: WinResult['mostActionCards'] = null;
    let maxActions = 0;

    for (const [id, s] of this.stats.entries()) {
      const p = this.players.get(id)!;
      if (s.fastestAnswerMs !== null && s.fastestAnswerMs < fastestMs) {
        fastestMs = s.fastestAnswerMs;
        fastestAnswer = { playerName: p.name, ms: s.fastestAnswerMs };
      }
      if (s.actionCardsPlayed > maxActions) {
        maxActions = s.actionCardsPlayed;
        mostActionCards = { playerName: p.name, count: s.actionCardsPlayed };
      }
    }

    this.winner = { winnerId, winnerName: winner.name, stats: statsObj, fastestAnswer, mostActionCards };
    this.io.to(this.roomCode).emit('game_over', { result: this.winner });
  }

  handlePlayAgain(playerId: string): void {
    if (playerId !== this.hostId) return;
    this.phase = 'lobby';
    this.winner = null;
    this.centrePiles = [];
    this.deck = [];
    this.drawPile = [];
    this.usedPlayers = new Set();
    this.stats = new Map();

    for (const player of this.players.values()) {
      player.hand = [];
      player.handCount = 0;
      player.isReady = false;
      player.missNextTurn = false;
      player.extraDraws = 0;
      this.stats.set(player.id, {
        correctAnswers: 0,
        wrongAnswers: 0,
        actionCardsPlayed: 0,
        fastestAnswerMs: null,
        cardsDrawn: 0,
      });
    }

    this.broadcastRoomState();
  }

  // ── State getters ────────────────────────────────────────────────────────────

  getPublicState(): GameState {
    const players = [...this.players.values()].map((p) => ({
      ...p,
      hand: undefined,
    }));

    const statsObj: Record<string, PlayerStats> = {};
    for (const [id, s] of this.stats.entries()) statsObj[id] = s;

    return {
      roomCode: this.roomCode,
      phase: this.phase,
      players,
      centrePiles: this.centrePiles,
      drawPileCount: this.drawPile.length,
      currentPlayerId: this.getCurrentPlayerId(),
      turnDirection: this.turnDirection,
      timerEndsAt: this.timerEndsAt,
      usedPlayers: [...this.usedPlayers],
      settings: this.settings,
      stats: statsObj,
      winner: this.winner,
      pendingBlockChoice: this.pendingBlockChoice,
    };
  }

  getRoomState(): RoomState {
    return {
      roomCode: this.roomCode,
      players: [...this.players.values()].map((p) => ({ ...p, hand: undefined })),
      settings: this.settings,
      phase: 'lobby',
    };
  }

  private getCurrentPlayerId(): string | null {
    const players = this.getActivePlayers();
    if (players.length === 0) return null;
    return players[this.currentPlayerIndex % players.length]?.id ?? null;
  }

  private broadcastRoomState(): void {
    this.io.to(this.roomCode).emit('room_updated', { room: this.getRoomState() });
  }
}
