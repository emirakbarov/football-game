// client/src/components/Game/PlayerHand.tsx
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useGame } from '../../hooks/useGame';
import GameCard from '../ui/Card';

export default function PlayerHand() {
  const myHand = useGameStore((s) => s.myHand);
  const gameState = useGameStore((s) => s.gameState);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const selectedCardId = useGameStore((s) => s.selectedCardId);
  const setSelectedCardId = useGameStore((s) => s.setSelectedCardId);
  const namingPhase = useGameStore((s) => s.namingPhase);
  const pendingBlockChoice = useGameStore((s) => s.pendingBlockChoice);
  const { playCard } = useGame();

  const isMyTurn = gameState?.currentPlayerId === myPlayerId;
  const isPlaying = gameState?.phase === 'playing';
  const canPlay = isMyTurn && isPlaying && !namingPhase.active && !pendingBlockChoice;

  const handleCardClick = (cardId: string) => {
    if (!canPlay) return;
    const card = myHand.find((c) => c.id === cardId);
    if (!card) return;

    if (card.isAction) {
      if (selectedCardId === cardId) {
        // Play action immediately (no pile needed)
        playCard(cardId);
        setSelectedCardId(null);
      } else {
        setSelectedCardId(cardId);
      }
      return;
    }

    // Attribute card: select first, then click pile
    if (selectedCardId === cardId) {
      setSelectedCardId(null);
    } else {
      setSelectedCardId(cardId);
    }
  };

  const handCount = myHand.length;

  return (
    <div className="w-full">
      {/* Hand info */}
      <div className="flex items-center justify-between mb-3 px-2">
        <span className="text-xs text-cream-100/50 font-body uppercase tracking-widest">
          Your Hand
        </span>
        <span className="text-xs text-cream-100/50 font-body">
          {handCount} card{handCount !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Cards container - horizontally scrollable on mobile */}
      <div className="relative">
        <div
          className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-3 pt-1 justify-start md:justify-center"
          style={{ scrollSnapType: 'x mandatory' }}
        >
          <AnimatePresence>
            {myHand.map((card, idx) => {
              const fanAngle = handCount > 1
                ? ((idx - (handCount - 1) / 2) / (handCount - 1)) * 8
                : 0;

              return (
                <motion.div
                  key={card.id}
                  layout
                  initial={{ opacity: 0, y: 30, scale: 0.8 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    rotate: fanAngle,
                  }}
                  exit={{ opacity: 0, y: 30, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  style={{
                    scrollSnapAlign: 'center',
                    flexShrink: 0,
                    transformOrigin: 'bottom center',
                  }}
                >
                  <GameCard
                    card={card}
                    isSelected={selectedCardId === card.id}
                    isDisabled={!canPlay}
                    onClick={() => handleCardClick(card.id)}
                    size="md"
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>

          {myHand.length === 0 && (
            <div className="flex items-center justify-center w-full py-8">
              <span className="text-cream-100/20 text-sm font-body">
                No cards in hand
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Hint */}
      {canPlay && selectedCardId && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-xs text-gold-400 font-body mt-1"
        >
          {myHand.find((c) => c.id === selectedCardId)?.isAction
            ? 'Click the card again to play the action'
            : 'Now click a centre pile to place this card'}
        </motion.p>
      )}

      {canPlay && !selectedCardId && (
        <p className="text-center text-xs text-cream-100/30 font-body mt-1">
          Select a card to play
        </p>
      )}
    </div>
  );
}
