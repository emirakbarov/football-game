// client/src/components/WinScreen/WinScreen.tsx
import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useGameStore } from '../../store/gameStore';
import { useGame } from '../../hooks/useGame';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import { formatMs } from '../../lib/utils';

export default function WinScreen() {
  const winResult = useGameStore((s) => s.winResult);
  const gameState = useGameStore((s) => s.gameState);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const { playAgain } = useGame();
  const firedRef = useRef(false);

  const amIHost = gameState?.players.find(
    (p) => p.id === myPlayerId
  )?.isHost ?? false;

  useEffect(() => {
    if (!winResult || firedRef.current) return;
    firedRef.current = true;

    const duration = 4000;
    const end = Date.now() + duration;

    const colors = ['#c9a84c', '#e8c96a', '#f5f0e8', '#22c55e', '#3b82f6'];

    (function frame() {
      confetti({
        particleCount: 6,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors,
      });
      confetti({
        particleCount: 6,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }, [winResult]);

  if (!winResult || !gameState) return null;

  const winner = gameState.players.find((p) => p.id === winResult.winnerId);
  const isIWinner = winResult.winnerId === myPlayerId;

  const playerStats = gameState.players.map((p) => ({
    player: p,
    stats: winResult.stats[p.id] ?? {
      correctAnswers: 0,
      wrongAnswers: 0,
      actionCardsPlayed: 0,
      fastestAnswerMs: null,
      cardsDrawn: 0,
    },
  }));

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-10"
          style={{
            background:
              'radial-gradient(circle, #c9a84c 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="w-full max-w-lg flex flex-col gap-6 relative">
        {/* Winner announcement */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="text-center"
        >
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="font-heading text-5xl font-bold text-cream-100 mb-2">
            {isIWinner ? 'You Won!' : 'Game Over!'}
          </h1>
          {winner && (
            <div className="flex items-center justify-center gap-3 mt-3">
              <Avatar
                name={winner.name}
                color={winner.avatarColor}
                size="lg"
              />
              <div className="text-left">
                <p className="font-heading font-bold text-2xl text-cream-100">
                  {winner.name}
                </p>
                <p className="text-gold-400 text-sm font-body">
                  Emptied their hand first!
                </p>
              </div>
            </div>
          )}
        </motion.div>

        {/* Highlights */}
        {(winResult.fastestAnswer || winResult.mostActionCards) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass rounded-2xl p-5 grid grid-cols-2 gap-4"
          >
            {winResult.fastestAnswer && (
              <div className="text-center">
                <div className="text-2xl mb-1">⚡</div>
                <p className="text-xs text-cream-100/50 font-body uppercase tracking-widest mb-1">
                  Fastest Answer
                </p>
                <p className="font-heading font-bold text-cream-100">
                  {winResult.fastestAnswer.playerName}
                </p>
                <p className="text-gold-400 text-sm font-body">
                  {formatMs(winResult.fastestAnswer.ms)}
                </p>
              </div>
            )}
            {winResult.mostActionCards && (
              <div className="text-center">
                <div className="text-2xl mb-1">🃏</div>
                <p className="text-xs text-cream-100/50 font-body uppercase tracking-widest mb-1">
                  Most Action Cards
                </p>
                <p className="font-heading font-bold text-cream-100">
                  {winResult.mostActionCards.playerName}
                </p>
                <p className="text-gold-400 text-sm font-body">
                  {winResult.mostActionCards.count} played
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* Player stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass rounded-2xl p-5"
        >
          <h3 className="font-heading font-bold text-sm text-cream-100/50 uppercase tracking-widest mb-4">
            Final Stats
          </h3>
          <div className="flex flex-col gap-3">
            {playerStats.map(({ player, stats }) => (
              <div key={player.id} className="flex items-center gap-3">
                <Avatar
                  name={player.name}
                  color={player.avatarColor}
                  size="sm"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-bold text-sm text-cream-100 truncate">
                    {player.name}
                    {player.id === winResult.winnerId && (
                      <span className="ml-2 text-gold-400">👑</span>
                    )}
                  </p>
                  <div className="flex gap-3 text-xs text-cream-100/50 font-body mt-0.5">
                    <span>✓ {stats.correctAnswers}</span>
                    <span>✕ {stats.wrongAnswers}</span>
                    <span>⚡ {stats.actionCardsPlayed} actions</span>
                    {stats.fastestAnswerMs && (
                      <span>🏃 {formatMs(stats.fastestAnswerMs)}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex gap-3"
        >
          {amIHost && (
            <Button onClick={playAgain} size="lg" className="flex-1">
              ↺ Play Again
            </Button>
          )}
          <Button
            variant="secondary"
            size="lg"
            className="flex-1"
            onClick={() => {
              useGameStore.getState().reset();
            }}
          >
            🏠 Home
          </Button>
        </motion.div>

        {!amIHost && (
          <p className="text-center text-cream-100/30 text-xs font-body">
            Waiting for host to start another round…
          </p>
        )}
      </div>
    </div>
  );
}
