// client/src/components/ui/Avatar.tsx
import { getInitials } from '../../lib/utils';

interface Props {
  name: string;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
};

export default function Avatar({ name, color, size = 'md', className = '' }: Props) {
  return (
    <div
      className={`avatar ${sizeMap[size]} ${className}`}
      style={{ backgroundColor: color }}
      aria-label={name}
      title={name}
    >
      <span className="text-white font-heading font-bold">{getInitials(name)}</span>
    </div>
  );
}
