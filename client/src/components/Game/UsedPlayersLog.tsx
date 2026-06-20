// client/src/components/Game/UsedPlayersLog.tsx
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import Avatar from '../ui/Avatar';

export default function UsedPlayersLog() {
  const gameState = useGameStore((s) => s.gameState);

  if (!gameState) return null;

  const { usedPlayers, players } = gameState;

  return (
    <div className="flex flex-col h-full">
      {/* Player hand counts */}
      <div className="mb-4">
        <h3 className="text-xs text-cream-100/50 uppercase tracking-widest font-body mb-3">
          Players
        </h3>
        <div className="flex flex-col gap-2">
          {players.map((p) => (
            <div key={p.id} className="flex items-center gap-2">
              <Avatar name={p.name} color={p.avatarColor} size="xs" />
              <span className="text-sm font-heading font-bold flex-1 truncate">
                {p.name}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-xs text-cream-100/50 font-body">
                  {p.handCount}
                </span>
                <span className="text-xs text-cream-100/30">🃏</span>
              </div>
              {p.id === gameState.currentPlayerId && (
                <span className="w-1.5 h-1.5 rounded-full bg-gold-400 shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Used players */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        <h3 className="text-xs text-cream-100/50 uppercase tracking-widest font-body mb-3 shrink-0">
          Used Players ({usedPlayers.length})
        </h3>
        <div className="flex-1 overflow-y-auto no-scrollbar">
          <div className="flex flex-col gap-1">
            <AnimatePresence>
              {[...usedPlayers].reverse().map((name) => (
                <motion.div
                  key={name}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-xs text-cream-100/60 font-body py-1 px-2 rounded-lg bg-white/5 truncate"
                >
                  {name}
                </motion.div>
              ))}
            </AnimatePresence>
            {usedPlayers.length === 0 && (
              <p className="text-xs text-cream-100/20 font-body text-center py-4">
                No players used yet
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
