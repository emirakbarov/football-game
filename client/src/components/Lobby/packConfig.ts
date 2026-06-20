// client/src/components/Lobby/packConfig.ts

interface PackOption {
  id: string;
  name: string;
  description: string;
  isPremium: boolean;
}

export const AVAILABLE_PACKS: PackOption[] = [
  {
    id: 'base',
    name: 'Base Pack',
    description: '100 cards covering modern elite football',
    isPremium: false,
  },
  {
    id: 'womens',
    name: "Women's Football",
    description: 'WSL, NWSL & international stars',
    isPremium: true,
  },
  {
    id: 'retro',
    name: 'Retro Legends',
    description: 'Icons of football from the 70s–00s',
    isPremium: true,
  },
];
