// client/src/components/Game/BuzzInOverlay.tsx
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useGame } from '../../hooks/useGame';
import Button from '../ui/Button';

export default function BuzzInOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const { buzzIn } = useGame();

  if (!gameState || gameState.phase !== 'buzz_in') return null;

  const pileAttributes = gameState.centrePiles.map((p) => {
    const top = p.cards[p.cards.length - 1];
    return top ? [top.label] : [];
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.8, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="glass rounded-2xl p-8 max-w-md w-full mx-4 text-center border border-gold-400/20"
      >
        <div className="text-5xl mb-4">⚽</div>
        <h2 className="font-heading text-3xl font-bold mb-2 text-cream-100">
          Game On!
        </h2>
        <p className="text-cream-100/60 font-body text-sm mb-6">
          First to buzz and name a matching footballer goes first
        </p>

        {/* Starting attributes */}
        <div className="glass rounded-xl p-4 mb-6">
          <p className="text-xs text-cream-100/50 uppercase tracking-widest mb-3 font-body">
            Starting Piles
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {pileAttributes.map((attrs, pileIdx) =>
              attrs.map((attr, i) => (
                <span
                  key={`${pileIdx}-${i}`}
                  className="px-3 py-1.5 rounded-full bg-gold-400/20 border border-gold-400/30 text-gold-300 text-sm font-heading font-bold"
                >
                  {attr}
                </span>
              ))
            )}
          </div>
        </div>

        <Button size="lg" onClick={buzzIn} className="w-full text-xl py-5">
          🔔 Buzz In!
        </Button>
      </motion.div>
    </motion.div>
  );
}
