// client/src/components/Game/TurnTimer.tsx
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';

export default function TurnTimer() {
  const namingPhase = useGameStore((s) => s.namingPhase);
  const gameState = useGameStore((s) => s.gameState);
  const [remaining, setRemaining] = useState(0);
  const [pct, setPct] = useState(1);

  const timerDuration = gameState?.settings.timerDuration ?? 30;

  useEffect(() => {
    if (!namingPhase.active || !namingPhase.endsAt) {
      setRemaining(0);
      setPct(1);
      return;
    }

    const tick = () => {
      const now = Date.now();
      const rem = Math.max(0, namingPhase.endsAt! - now);
      setRemaining(Math.ceil(rem / 1000));
      setPct(rem / (timerDuration * 1000));
    };

    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [namingPhase.active, namingPhase.endsAt, timerDuration]);

  if (!namingPhase.active) return null;

  const isUrgent = remaining <= 5 && remaining > 0;

  return (
    <div className="flex flex-col items-center gap-2 w-full max-w-xs mx-auto">
      {/* Number */}
      <motion.span
        key={remaining}
        initial={{ scale: 1.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={[
          'font-heading font-bold text-3xl tabular-nums',
          isUrgent ? 'text-red-400 animate-pulse-fast' : 'text-gold-400',
        ].join(' ')}
      >
        {remaining}s
      </motion.span>

      {/* Bar */}
      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          className={`h-full rounded-full timer-bar ${isUrgent ? 'urgent' : ''}`}
          animate={{ width: `${Math.max(0, pct * 100)}%` }}
          transition={{ duration: 0.1, ease: 'linear' }}
        />
      </div>
    </div>
  );
}
