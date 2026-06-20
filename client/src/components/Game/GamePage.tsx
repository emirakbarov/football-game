// client/src/components/Game/GamePage.tsx
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import TopBar from './TopBar';
import CentrePiles from './CentrePiles';
import PlayerHand from './PlayerHand';
import NamingPhase from './NamingPhase';
import UsedPlayersLog from './UsedPlayersLog';
import DrawPile from './DrawPile';
import BuzzInOverlay from './BuzzInOverlay';
import { useGameStore } from '../../store/gameStore';

export default function GamePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const gameState = useGameStore((s) => s.gameState);

  if (!gameState) return null;

  return (
    <div className="min-h-dvh flex flex-col bg-pitch-900 relative">
      {/* Top bar */}
      <TopBar />

      {/* Main content */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Game area */}
        <div className="flex-1 flex flex-col">
          {/* Centre area */}
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-4 relative">
            {/* Draw pile top-right */}
            <div className="absolute top-4 right-4 z-10">
              <DrawPile />
            </div>

            {/* Phase indicator */}
            <div className="text-xs text-cream-100/30 uppercase tracking-widest font-body">
              {gameState.phase === 'buzz_in' && 'Buzz In Phase'}
              {gameState.phase === 'playing' && 'Choose a Card to Play'}
              {gameState.phase === 'naming' && 'Naming Phase'}
              {gameState.phase === 'resolving' && 'Checking Answer…'}
            </div>

            {/* Centre piles */}
            <CentrePiles />

            {/* Mobile sidebar toggle */}
            <button
              className="md:hidden absolute top-4 left-4 glass rounded-xl px-3 py-2 text-xs font-body text-cream-100/60"
              onClick={() => setSidebarOpen(true)}
            >
              Players & Log
            </button>
          </div>

          {/* Player hand (bottom) */}
          <div className="glass border-t border-white/5 py-4">
            <PlayerHand />
          </div>
        </div>

        {/* Desktop sidebar */}
        <div className="hidden md:flex w-56 glass border-l border-white/5 flex-col p-4 shrink-0">
          <UsedPlayersLog />
        </div>
      </div>

      {/* Mobile sidebar sheet */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/50 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="fixed inset-x-0 bottom-0 z-50 glass rounded-t-2xl p-6 h-96 flex flex-col md:hidden">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold">Game Info</h3>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="text-cream-100/40 hover:text-cream-100"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto">
                <UsedPlayersLog />
              </div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* Overlays */}
      <AnimatePresence>
        {gameState.phase === 'buzz_in' && <BuzzInOverlay />}
      </AnimatePresence>

      <NamingPhase />
    </div>
  );
}
