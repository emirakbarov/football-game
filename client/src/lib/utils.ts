// client/src/lib/utils.ts

export function cls(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${s}s`;
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function cardTypeLabel(type: string): string {
  const map: Record<string, string> = {
    position: 'Position',
    age: 'Age',
    nationality: 'Nationality',
    club: 'Club / League',
    action: 'Action',
  };
  return map[type] ?? type;
}

const CARD_TYPE_COLOURS: Record<string, string> = {
  position: '#2563eb',
  age: '#7c3aed',
  nationality: '#059669',
  club: '#0891b2',
  action: '#c9a84c',
};

export function cardTypeColor(type: string): string {
  return CARD_TYPE_COLOURS[type] ?? '#6b7280';
}

export const AVATAR_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
  '#f59e0b', // amber
];

export function generatePlayerId(): string {
  return Math.random().toString(36).slice(2, 10);
}
