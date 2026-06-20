// client/src/components/Game/TopBar.tsx
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import Avatar from '../ui/Avatar';

export default function TopBar() {
  const gameState = useGameStore((s) => s.gameState);
  const myPlayerId = useGameStore((s) => s.myPlayerId);

  if (!gameState) return null;

  const me = gameState.players.find((p) => p.id === myPlayerId);
  const currentPlayer = gameState.players.find(
    (p) => p.id === gameState.currentPlayerId
  );
  const isMyTurn = gameState.currentPlayerId === myPlayerId;

  const orderedPlayers = [...gameState.players].sort((a, b) => {
    const aIdx = gameState.players.indexOf(a);
    const bIdx = gameState.players.indexOf(b);
    return aIdx - bIdx;
  });

  return (
    <div className="glass border-b border-white/5 px-4 py-2 flex items-center gap-4">
      {/* Logo/code */}
      <div className="shrink-0">
        <span className="font-heading font-bold text-gold-400 text-sm">BK</span>
        <span className="text-cream-100/30 text-xs ml-2 font-body">
          {gameState.roomCode}
        </span>
      </div>

      {/* Turn indicator */}
      <div className="flex-1 flex items-center justify-center gap-2">
        <AnimatePresence mode="wait">
          {currentPlayer && (
            <motion.div
              key={currentPlayer.id}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex items-center gap-2"
            >
              {isMyTurn ? (
                <span className="text-gold-400 font-heading font-bold text-sm animate-pulse">
                  Your turn!
                </span>
              ) : (
                <>
                  <Avatar
                    name={currentPlayer.name}
                    color={currentPlayer.avatarColor}
                    size="xs"
                  />
                  <span className="text-cream-100/70 font-body text-sm">
                    {currentPlayer.name}'s turn
                  </span>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Turn order carousel */}
      <div className="flex items-center gap-1">
        {orderedPlayers.map((player, idx) => {
          const isCurrent = player.id === gameState.currentPlayerId;
          return (
            <div key={player.id} className="relative">
              <Avatar
                name={player.name}
                color={player.avatarColor}
                size="xs"
                className={isCurrent ? 'ring-2 ring-gold-400' : 'opacity-50'}
              />
              {isCurrent && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-gold-400" />
              )}
            </div>
          );
        })}
        {/* Direction arrow */}
        <span
          className={`text-cream-100/40 text-xs ml-1 transition-transform ${
            gameState.turnDirection === -1 ? 'scale-x-[-1]' : ''
          }`}
        >
          →
        </span>
      </div>

      {/* My avatar */}
      {me && (
        <div className="shrink-0 flex items-center gap-2">
          <Avatar name={me.name} color={me.avatarColor} size="sm" />
          <div className="hidden md:block text-right">
            <p className="text-xs font-heading font-bold">{me.name}</p>
            <p className="text-xs text-cream-100/40 font-body">
              {useGameStore.getState().myHand.length} cards
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
