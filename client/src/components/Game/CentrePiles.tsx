// client/src/components/Game/CentrePiles.tsx
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useGame } from '../../hooks/useGame';
import GameCard from '../ui/Card';
import { invalidPilesForCard } from '@shared/contradictions';
import type { CentrePile, Card } from '@shared/types';

export default function CentrePiles() {
  const gameState = useGameStore((s) => s.gameState);
  const selectedCardId = useGameStore((s) => s.selectedCardId);
  const pendingBlockChoice = useGameStore((s) => s.pendingBlockChoice);
  const availableBlockPiles = useGameStore((s) => s.availableBlockPiles);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const myHand = useGameStore((s) => s.myHand);
  const { playCard, selectBlockTarget } = useGame();

  if (!gameState) return null;

  const isMyTurn = gameState.currentPlayerId === myPlayerId;
  const selectedCard = myHand.find((c) => c.id === selectedCardId);

  // Piles that would create an impossible cross-pile combination
  const invalidPiles = selectedCard && !selectedCard.isAction
    ? invalidPilesForCard(selectedCard, gameState.centrePiles)
    : new Set<number>();

  const canPlayOnPile = (pileIdx: number): boolean => {
    if (!isMyTurn) return false;
    if (gameState.phase !== 'playing') return false;
    if (pendingBlockChoice) return false;
    if (!selectedCard) return false;
    if (selectedCard.isAction) return false;
    const pile = gameState.centrePiles[pileIdx];
    if (pile.isBlocked) return false;
    if (invalidPiles.has(pileIdx)) return false;
    return true;
  };

  const handlePileClick = (pileIdx: number) => {
    if (pendingBlockChoice && availableBlockPiles.includes(pileIdx)) {
      selectBlockTarget(pileIdx);
      return;
    }
    if (canPlayOnPile(pileIdx)) {
      playCard(selectedCardId!, pileIdx);
      useGameStore.getState().setSelectedCardId(null);
    }
  };

  return (
    <div className="flex items-center justify-center gap-6 md:gap-10">
      <AnimatePresence>
        {gameState.centrePiles.map((pile, idx) => (
          <CentrePileSlot
            key={pile.id}
            pile={pile}
            pileIdx={idx}
            isClickable={
              canPlayOnPile(idx) ||
              (pendingBlockChoice && availableBlockPiles.includes(idx))
            }
            isHighlighted={
              pendingBlockChoice && availableBlockPiles.includes(idx)
            }
            isBlocked={pile.isBlocked}
            isConflict={!!selectedCard && !selectedCard.isAction && invalidPiles.has(idx)}
            onClick={() => handlePileClick(idx)}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

function CentrePileSlot({
  pile,
  pileIdx,
  isClickable,
  isHighlighted,
  isBlocked,
  isConflict,
  onClick,
}: {
  pile: CentrePile;
  pileIdx: number;
  isClickable: boolean;
  isHighlighted: boolean;
  isBlocked: boolean;
  isConflict: boolean;
  onClick: () => void;
}) {
  const topCard: Card | undefined = pile.cards[pile.cards.length - 1];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="flex flex-col items-center gap-3"
    >
      {/* Pile label */}
      <span className={`text-xs font-body uppercase tracking-widest ${isConflict ? 'text-red-400/70' : 'text-cream-100/40'}`}>
        {isConflict ? 'Conflicts' : `Pile ${pileIdx + 1}`}
      </span>

      {/* Card stack */}
      <motion.button
        onClick={onClick}
        disabled={!isClickable && !isHighlighted}
        className={[
          'relative rounded-xl transition-all duration-200',
          isClickable || isHighlighted
            ? 'cursor-pointer'
            : 'cursor-default',
          isHighlighted
            ? 'ring-4 ring-red-400 ring-offset-2 ring-offset-pitch-900'
            : '',
          isClickable && !isHighlighted
            ? 'ring-4 ring-gold-400/60 ring-offset-2 ring-offset-pitch-900'
            : '',
          isConflict ? 'opacity-40 grayscale' : '',
          isBlocked ? 'opacity-40 grayscale' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        whileHover={isClickable ? { scale: 1.02 } : undefined}
        whileTap={isClickable ? { scale: 0.98 } : undefined}
      >
        {topCard ? (
          <div className="pile-stack">
            <GameCard
              card={topCard}
              size="lg"
              isDisabled
            />
          </div>
        ) : (
          <div
            className="w-[120px] h-[168px] rounded-xl border-2 border-dashed border-white/20 flex items-center justify-center"
          >
            <span className="text-cream-100/20 text-xs font-body">Empty</span>
          </div>
        )}

        {/* Blocked overlay */}
        {isBlocked && (
          <div className="absolute inset-0 rounded-xl flex items-center justify-center bg-black/50">
            <span className="text-red-400 text-2xl">🚫</span>
          </div>
        )}

        {/* Pile size badge */}
        {pile.cards.length > 1 && (
          <span className="absolute -bottom-2 -right-2 bg-pitch-800 text-cream-100/60 text-xs font-body rounded-full w-5 h-5 flex items-center justify-center border border-white/10">
            {pile.cards.length}
          </span>
        )}
      </motion.button>

      {/* Active attribute — top card only */}
      {!isBlocked && pile.cards.length > 0 && (() => {
        const top = pile.cards[pile.cards.length - 1];
        return (
        <div className="flex flex-wrap gap-1 max-w-[140px] justify-center">
          <span
            key={top.id}
            className="text-xs rounded-full px-2 py-0.5 font-body font-medium"
            style={{
              background: top.isAction
                ? 'rgba(201,168,76,0.15)'
                : 'rgba(255,255,255,0.08)',
              color: top.isAction ? '#c9a84c' : 'rgba(245,240,232,0.7)',
              border: top.isAction
                ? '1px solid rgba(201,168,76,0.3)'
                : '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {top.label}
          </span>
        </div>
        );
      })()}
    </motion.div>
  );
}
