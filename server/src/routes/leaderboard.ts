// server/src/routes/leaderboard.ts
import { Router } from 'express';
import { getLeaderboard } from '../services/leaderboard';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const entries = await getLeaderboard(50);
    res.json({ entries });
  } catch {
    res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

export default router;
