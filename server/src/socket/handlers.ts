// server/src/socket/handlers.ts
import { Server, Socket } from 'socket.io';
import { GameManager } from '../game/GameManager';
import { searchPlayers } from '../services/footballApi';

export function registerSocketHandlers(io: Server, manager: GameManager): void {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    socket.on('create_room', ({ playerName, avatarColor }) => {
      try {
        const room = manager.createRoom(socket, playerName, avatarColor);
        const player = room.getPlayerBySocket(socket.id)!;
        socket.emit('room_created', {
          room: room.getRoomState(),
          playerId: player.id,
        });
        io.to(room.roomCode).emit('room_updated', { room: room.getRoomState() });
      } catch (err) {
        socket.emit('error', { message: 'Failed to create room' });
      }
    });

    socket.on('join_room', ({ roomCode, playerName, avatarColor }) => {
      try {
        const result = manager.joinRoom(socket, roomCode, playerName, avatarColor);
        if ('error' in result) {
          socket.emit('error', { message: result.error });
          return;
        }
        const { room, player } = result;
        socket.emit('room_joined', {
          room: room.getRoomState(),
          playerId: player.id,
        });
        io.to(room.roomCode).emit('room_updated', { room: room.getRoomState() });
      } catch {
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    socket.on('search_match', ({ playerName, avatarColor }) => {
      try {
        manager.enterMatchmaking(socket, playerName, avatarColor);
        socket.emit('searching', { inQueue: true });
      } catch {
        socket.emit('error', { message: 'Matchmaking failed' });
      }
    });

    socket.on('cancel_search', () => {
      manager.cancelMatchmaking(socket.id);
      socket.emit('searching', { inQueue: false });
    });

    socket.on('set_ready', ({ ready }) => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      room.setReady(player.id, ready);
    });

    socket.on('update_settings', ({ settings }) => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      room.updateSettings(player.id, settings);
    });

    socket.on('start_game', () => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player || !player.isHost) return;
      if (!room.canStart()) {
        socket.emit('error', { message: 'Not all players are ready' });
        return;
      }
      room.startGame();
    });

    socket.on('buzz_in', () => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      room.handleBuzzIn(player.id);
    });

    socket.on('play_card', ({ cardId, pileIndex }) => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      room.handlePlayCard(player.id, cardId, pileIndex);
    });

    socket.on('select_block_target', ({ pileIndex }) => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      room.handleBlockTarget(player.id, pileIndex);
    });

    socket.on('submit_name', async ({ name }) => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      await room.handleNameSubmit(player.id, name);
    });

    socket.on('play_again', () => {
      const room = manager.getRoomForSocket(socket.id);
      if (!room) return;
      const player = room.getPlayerBySocket(socket.id);
      if (!player) return;
      room.handlePlayAgain(player.id);
    });

    socket.on('search_players', async ({ query }: { query: string }) => {
      try {
        if (!query || query.trim().length < 2) {
          socket.emit('player_suggestions', { query, suggestions: [] });
          return;
        }
        const suggestions = await searchPlayers(query.trim());
        socket.emit('player_suggestions', { query, suggestions });
      } catch {
        socket.emit('player_suggestions', { query, suggestions: [] });
      }
    });

    socket.on('ping_room', () => {
      const room = manager.getRoomForSocket(socket.id);
      if (room) {
        socket.emit('game_state', { gameState: room.getPublicState() });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
      manager.handleDisconnect(socket.id);
    });
  });
}
