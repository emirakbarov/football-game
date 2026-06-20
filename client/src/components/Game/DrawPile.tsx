// client/src/components/Game/DrawPile.tsx
import { useGameStore } from '../../store/gameStore';
import GameCard from '../ui/Card';

const DUMMY_CARD = {
  id: 'draw-pile-back',
  type: 'position' as const,
  label: '',
  value: '',
  isAction: false,
  packId: 'base',
};

export default function DrawPile() {
  const gameState = useGameStore((s) => s.gameState);

  if (!gameState) return null;

  const count = gameState.drawPileCount;

  return (
    <div className="flex flex-col items-center gap-2 relative">
      <div className="relative">
        <GameCard card={DUMMY_CARD} showBack size="md" className="pile-stack" />
      </div>
      <span className="absolute -top-2 -right-2 bg-gold-400 text-pitch-900 text-xs font-heading font-bold rounded-full w-6 h-6 flex items-center justify-center">
        {count > 99 ? '99+' : count}
      </span>
    </div>
  );
}
