// server/src/game/GameManager.ts
import { Server, Socket } from 'socket.io';
import { GameRoom } from './GameRoom';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOM_SIZE = 6;

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

interface MatchmakingEntry {
  socket: Socket;
  playerName: string;
  avatarColor: string;
  joinedAt: number;
}

export class GameManager {
  private rooms: Map<string, GameRoom> = new Map();
  private matchmakingQueue: MatchmakingEntry[] = [];
  // Rooms created via matchmaking that are still in lobby and accepting players
  private openMatchRooms: Set<string> = new Set();
  private io: Server;

  constructor(io: Server) {
    this.io = io;
  }

  // ── Room creation ────────────────────────────────────────────────────────────

  createRoom(socket: Socket, playerName: string, avatarColor: string): GameRoom {
    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();

    const room = new GameRoom(this.io, '', code);
    const player = room.addPlayer(socket, playerName, avatarColor);
    room.hostId = player.id;
    room.players.get(player.id)!.isHost = true;

    room.onEmpty = (roomCode) => {
      this.rooms.delete(roomCode);
      this.openMatchRooms.delete(roomCode);
      console.log(`[GameManager] Room ${roomCode} deleted (empty)`);
    };

    this.rooms.set(code, room);
    console.log(`[GameManager] Room ${code} created`);
    return room;
  }

  joinRoom(
    socket: Socket,
    roomCode: string,
    playerName: string,
    avatarColor: string
  ): { room: GameRoom; player: import('../../../shared/types').Player } | { error: string } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) return { error: 'Room not found' };
    if (room.phase !== 'lobby') return { error: 'Game already in progress' };
    if (room.players.size >= MAX_ROOM_SIZE) return { error: 'Room is full' };

    const player = room.addPlayer(socket, playerName, avatarColor);
    if (room.players.size >= MAX_ROOM_SIZE) {
      this.openMatchRooms.delete(roomCode);
    }
    return { room, player };
  }

  // ── Matchmaking ───────────────────────────────────────────────────────────────

  enterMatchmaking(socket: Socket, playerName: string, avatarColor: string): void {
    // Prevent duplicates
    this.cancelMatchmaking(socket.id);

    // First: check for an existing open matchmade room with space
    for (const roomCode of this.openMatchRooms) {
      const room = this.rooms.get(roomCode);
      if (!room || room.phase !== 'lobby' || room.players.size >= MAX_ROOM_SIZE) {
        this.openMatchRooms.delete(roomCode);
        continue;
      }

      const player = room.addPlayer(socket, playerName, avatarColor);
      console.log(`[GameManager] ${playerName} joined open match room ${roomCode}`);

      socket.emit('match_found', { roomCode });
      socket.emit('room_joined', { room: room.getRoomState(), playerId: player.id });
      this.io.to(roomCode).emit('room_updated', { room: room.getRoomState() });

      if (room.players.size >= MAX_ROOM_SIZE) {
        this.openMatchRooms.delete(roomCode);
      }
      return;
    }

    // No open room — join the queue
    this.matchmakingQueue.push({ socket, playerName, avatarColor, joinedAt: Date.now() });
    console.log(`[GameManager] ${playerName} entered matchmaking queue (size: ${this.matchmakingQueue.length})`);
    this.tryMatch();
  }

  cancelMatchmaking(socketId: string): void {
    this.matchmakingQueue = this.matchmakingQueue.filter(
      (e) => e.socket.id !== socketId
    );
  }

  private tryMatch(): void {
    if (this.matchmakingQueue.length < 2) return;

    // Pull everyone currently waiting into one room (up to MAX_ROOM_SIZE)
    const batch = this.matchmakingQueue.splice(0, MAX_ROOM_SIZE);
    const [host, ...rest] = batch;

    const room = this.createRoom(host.socket, host.playerName, host.avatarColor);
    const hostPlayer = room.getPlayerBySocket(host.socket.id)!;

    host.socket.emit('match_found', { roomCode: room.roomCode });
    host.socket.emit('room_created', { room: room.getRoomState(), playerId: hostPlayer.id });

    for (const entry of rest) {
      const player = room.addPlayer(entry.socket, entry.playerName, entry.avatarColor);
      entry.socket.emit('match_found', { roomCode: room.roomCode });
      entry.socket.emit('room_joined', { room: room.getRoomState(), playerId: player.id });
    }

    this.io.to(room.roomCode).emit('room_updated', { room: room.getRoomState() });

    // Keep the room open for more players unless it's already full
    if (room.players.size < MAX_ROOM_SIZE) {
      this.openMatchRooms.add(room.roomCode);
      console.log(`[GameManager] Room ${room.roomCode} is open for more players`);
    }
  }

  // ── Accessors ────────────────────────────────────────────────────────────────

  getRoom(roomCode: string): GameRoom | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }

  handleDisconnect(socketId: string): void {
    this.cancelMatchmaking(socketId);

    for (const room of this.rooms.values()) {
      const playerId = room.disconnectPlayer(socketId);
      if (playerId) {
        this.io.to(room.roomCode).emit('player_disconnected', { playerId });
        this.io.to(room.roomCode).emit('room_updated', { room: room.getRoomState() });
        break;
      }
    }
  }

  getRoomForSocket(socketId: string): GameRoom | null {
    for (const room of this.rooms.values()) {
      const player = room.getPlayerBySocket(socketId);
      if (player) return room;
    }
    return null;
  }
}
