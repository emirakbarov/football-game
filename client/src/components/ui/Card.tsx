// client/src/components/ui/Card.tsx
import { motion } from 'framer-motion';
import type { Card as CardType } from '@shared/types';
import { cardTypeColor } from '../../lib/utils';

interface Props {
  card: CardType;
  onClick?: () => void;
  isSelected?: boolean;
  isDisabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showBack?: boolean;
  style?: React.CSSProperties;
}

const sizeMap = {
  sm: { width: 72, height: 100, labelSize: 'text-xs', valueSize: 'text-sm' },
  md: { width: 96, height: 134, labelSize: 'text-xs', valueSize: 'text-sm font-bold' },
  lg: { width: 120, height: 168, labelSize: 'text-xs', valueSize: 'text-base font-bold' },
};

export default function GameCard({
  card,
  onClick,
  isSelected,
  isDisabled,
  size = 'md',
  className = '',
  showBack = false,
  style,
}: Props) {
  const dims = sizeMap[size];
  const isAction = card.isAction;
  const accentColor = cardTypeColor(card.type);

  if (showBack) {
    return (
      <div
        style={{ width: dims.width, height: dims.height, ...style }}
        className={`rounded-xl flex items-center justify-center ${className}`}
        aria-hidden
      >
        <div
          className="w-full h-full rounded-xl relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #112e1c 0%, #163823 100%)',
            boxShadow: '0 4px 8px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.05) inset',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-gold-400/30 font-heading font-bold text-lg">BK</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      onClick={!isDisabled ? onClick : undefined}
      style={{ width: dims.width, height: dims.height, ...style }}
      className={[
        'game-card',
        isAction ? 'card-action' : '',
        isSelected ? 'card-selected' : '',
        isDisabled ? 'card-disabled' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      whileHover={!isDisabled ? { y: -6 } : undefined}
      whileTap={!isDisabled ? { scale: 0.96 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick && !isDisabled ? 0 : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onClick && !isDisabled) onClick();
      }}
    >
      <div className="flex flex-col h-full p-2 gap-1">
        {/* Type label */}
        <div
          className={`${dims.labelSize} font-body font-medium uppercase tracking-widest opacity-60`}
          style={{ color: isAction ? 'rgba(26,15,0,0.7)' : accentColor }}
        >
          {card.type}
        </div>

        {/* Main label */}
        <div className="flex-1 flex items-center justify-center text-center px-1">
          <span
            className={`${dims.valueSize} font-heading leading-tight`}
            style={{ color: isAction ? '#1a0f00' : '#1a1a1a' }}
          >
            {card.label}
          </span>
        </div>

        {/* Action badge */}
        {isAction && (
          <div className="text-center">
            <span
              className={`${dims.labelSize} font-heading font-bold uppercase tracking-widest`}
              style={{ color: 'rgba(26,15,0,0.5)' }}
            >
              Action
            </span>
          </div>
        )}

        {/* Accent bar at bottom */}
        <div
          className="h-0.5 rounded-full opacity-40"
          style={{ background: isAction ? 'rgba(26,15,0,0.4)' : accentColor }}
        />
      </div>

      {/* Shine overlay */}
      <div
        className="absolute inset-0 rounded-xl pointer-events-none"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 50%)',
        }}
      />
    </motion.div>
  );
}
