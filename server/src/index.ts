// server/src/index.ts
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { env } from './config/env';
import { initPlayerIndex } from './services/footballApi';
import { GameManager } from './game/GameManager';
import { registerSocketHandlers } from './socket/handlers';
import leaderboardRouter from './routes/leaderboard';
import healthRouter from './routes/health';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: env.clientUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 20000,
  pingInterval: 10000,
});

app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json());

app.use('/health', healthRouter);
app.use('/leaderboard', leaderboardRouter);

const manager = new GameManager(io);
registerSocketHandlers(io, manager);

initPlayerIndex();

httpServer.listen(env.port, () => {
  console.log(`[Server] Ball Knowledge server running on port ${env.port}`);
  console.log(`[Server] Client origin: ${env.clientUrl}`);
});

export { app, httpServer };
