// client/src/components/Game/NamingPhase.tsx
import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useGame } from '../../hooks/useGame';
import TurnTimer from './TurnTimer';
import Button from '../ui/Button';
import type { PlayerSuggestion } from '@shared/types';

const POSITION_LABELS: Record<string, string> = {
  goalkeeper: 'GK',
  defender: 'DEF',
  midfielder: 'MID',
  winger: 'WIN',
  striker: 'ST',
  attacker: 'ATT',
};

function positionLabel(pos: string) {
  return POSITION_LABELS[pos?.toLowerCase()] ?? pos?.toUpperCase().slice(0, 3) ?? '?';
}

export default function NamingPhase() {
  const namingPhase = useGameStore((s) => s.namingPhase);
  const gameState = useGameStore((s) => s.gameState);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const lastAnswer = useGameStore((s) => s.lastAnswer);
  const playerSuggestions = useGameStore((s) => s.playerSuggestions);
  const { submitName, searchPlayers } = useGame();

  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMyTurn = namingPhase.playerId === myPlayerId;
  const isActive = namingPhase.active;

  // Reset on new naming phase
  useEffect(() => {
    if (isActive && isMyTurn) {
      setInput('');
      setSubmitted(false);
      setShowSuggestions(false);
      setHighlightedIdx(-1);
      useGameStore.getState().clearPlayerSuggestions();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isActive, isMyTurn]);

  // Clear submitted spinner when an answer comes back
  useEffect(() => {
    if (lastAnswer) setSubmitted(false);
  }, [lastAnswer]);

  // Close suggestions on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleInputChange = (value: string) => {
    setInput(value);
    setHighlightedIdx(-1);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length >= 3) {
      debounceRef.current = setTimeout(() => {
        searchPlayers(value.trim());
        setShowSuggestions(true);
      }, 500);
    } else {
      setShowSuggestions(false);
      useGameStore.getState().clearPlayerSuggestions();
    }
  };

  const handleSubmit = (name = input) => {
    if (!name.trim() || submitted) return;
    setSubmitted(true);
    setShowSuggestions(false);
    submitName(name.trim());
  };

  const handleSelectSuggestion = (s: PlayerSuggestion) => {
    setInput(s.name);
    setShowSuggestions(false);
    // Auto-submit — player clicked a suggestion, they've confirmed their choice
    handleSubmit(s.name);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || !playerSuggestions.length) {
      if (e.key === 'Enter') handleSubmit();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.min(prev + 1, playerSuggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIdx >= 0 && playerSuggestions[highlightedIdx]) {
        handleSelectSuggestion(playerSuggestions[highlightedIdx]);
      } else {
        handleSubmit();
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  if (!isActive) return null;

  const namingPlayer = gameState?.players.find((p) => p.id === namingPhase.playerId);
  const visibleSuggestions = showSuggestions && playerSuggestions.length > 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed inset-0 flex items-end md:items-center justify-center z-20 pointer-events-none"
      >
        <div className="w-full max-w-lg mx-4 mb-4 md:mb-0 pointer-events-auto">
          <div className="glass rounded-2xl p-5 border border-gold-400/20">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                {isMyTurn ? (
                  <h3 className="font-heading font-bold text-lg text-cream-100">
                    Name a Footballer!
                  </h3>
                ) : (
                  <h3 className="font-heading font-bold text-lg text-cream-100">
                    <span className="font-bold" style={{ color: namingPlayer?.avatarColor }}>
                      {namingPlayer?.name}
                    </span>{' '}
                    is naming…
                  </h3>
                )}
                <p className="text-xs text-cream-100/50 font-body mt-0.5">
                  Must match all active pile attributes
                </p>
              </div>
              <TurnTimer />
            </div>

            {/* Active attribute chips */}
            <div className="flex flex-wrap gap-2 mb-4">
              {namingPhase.pileAttributes.map((attrs, pileIdx) =>
                attrs.map((attr, i) => (
                  <span
                    key={`${pileIdx}-${i}`}
                    className="text-xs rounded-full px-3 py-1 bg-gold-400/15 border border-gold-400/30 text-gold-300 font-body font-medium"
                  >
                    {attr}
                  </span>
                ))
              )}
            </div>

            {/* Answer feedback */}
            <AnimatePresence>
              {lastAnswer && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`rounded-xl p-3 mb-4 ${
                    lastAnswer.valid
                      ? 'bg-green-900/50 border border-green-600/30'
                      : 'bg-red-900/50 border border-red-600/30'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{lastAnswer.valid ? '✓' : '✕'}</span>
                    <div>
                      <p className="font-heading font-bold text-sm text-cream-100">
                        {lastAnswer.resolvedName}
                      </p>
                      <p className="text-xs text-cream-100/60 font-body">{lastAnswer.reason}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input + suggestions */}
            {isMyTurn && !submitted && (
              <div ref={containerRef} className="relative">
                <div className="flex gap-3">
                  <input
                    ref={inputRef}
                    className="field flex-1"
                    type="text"
                    placeholder="Start typing a name…"
                    value={input}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => {
                      if (playerSuggestions.length > 0) setShowSuggestions(true);
                    }}
                    disabled={submitted}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <Button
                    onClick={() => handleSubmit()}
                    disabled={!input.trim() || submitted}
                    className="shrink-0"
                  >
                    Go!
                  </Button>
                </div>

                {/* Autocomplete dropdown */}
                <AnimatePresence>
                  {visibleSuggestions && (
                    <motion.ul
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.12 }}
                      className="absolute top-full left-0 right-12 mt-1 z-30 rounded-xl overflow-hidden border border-white/10 shadow-xl"
                      style={{ background: '#0f1f0f' }}
                    >
                      {playerSuggestions.map((s, idx) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault(); // keep input focused
                              handleSelectSuggestion(s);
                            }}
                            onMouseEnter={() => setHighlightedIdx(idx)}
                            className={[
                              'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                              idx === highlightedIdx
                                ? 'bg-gold-400/15'
                                : 'hover:bg-white/5',
                            ].join(' ')}
                          >
                            {/* Photo */}
                            {s.photo ? (
                              <img
                                src={s.photo}
                                alt=""
                                className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-pitch-700 shrink-0 flex items-center justify-center">
                                <span className="text-cream-100/40 text-xs">?</span>
                              </div>
                            )}

                            {/* Name + club */}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-body font-medium text-cream-100 truncate">
                                {s.name}
                              </p>
                              <p className="text-xs text-cream-100/50 font-body truncate">
                                {[s.currentClub, s.nationality].filter(Boolean).join(' · ')}
                              </p>
                            </div>

                            {/* Position badge */}
                            <span
                              className="shrink-0 text-xs font-body font-semibold px-2 py-0.5 rounded-full"
                              style={{
                                background: 'rgba(201,168,76,0.15)',
                                color: '#c9a84c',
                                border: '1px solid rgba(201,168,76,0.3)',
                              }}
                            >
                              {positionLabel(s.position)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}

            {isMyTurn && submitted && (
              <div className="flex items-center justify-center gap-2 py-2">
                <svg className="animate-spin w-4 h-4 text-gold-400" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span className="text-cream-100/50 text-sm font-body">Checking…</span>
              </div>
            )}

            {!isMyTurn && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-gold-400 animate-pulse" />
                <span className="text-cream-100/50 text-sm font-body">Waiting for answer…</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
