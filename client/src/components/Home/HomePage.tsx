// client/src/components/Home/HomePage.tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useGame } from '../../hooks/useGame';
import { useGameStore } from '../../store/gameStore';
import Button from '../ui/Button';
import { AVATAR_COLORS } from '../../lib/utils';

type SubMode = 'none' | 'code' | 'create';

export default function HomePage() {
  const [playerName, setPlayerName] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [subMode, setSubMode] = useState<SubMode>('none');
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const { createRoom, joinRoom, searchMatch, cancelSearch } = useGame();
  const connectionStatus = useGameStore((s) => s.connectionStatus);

  const validate = (requireCode = false) => {
    if (!playerName.trim()) {
      setError('Enter your name first');
      return false;
    }
    if (playerName.trim().length > 20) {
      setError('Name must be 20 characters or less');
      return false;
    }
    if (requireCode && !roomCode.trim()) {
      setError('Enter a room code');
      return false;
    }
    setError('');
    return true;
  };

  const handleFindGame = () => {
    if (!validate()) return;
    setIsSearching(true);
    searchMatch(playerName.trim(), avatarColor);
  };

  const handleCancelSearch = () => {
    setIsSearching(false);
    cancelSearch();
  };

  const handleCreate = () => {
    if (!validate()) return;
    createRoom(playerName.trim(), avatarColor);
  };

  const handleJoinCode = () => {
    if (!validate(true)) return;
    joinRoom(roomCode.trim().toUpperCase(), playerName.trim(), avatarColor);
  };

  const toggleSubMode = (mode: SubMode) => {
    setSubMode((prev) => (prev === mode ? 'none' : mode));
    setError('');
    setRoomCode('');
  };

  if (isSearching) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <PitchLines />
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-10 w-full max-w-sm text-center flex flex-col gap-6 items-center"
        >
          {/* Pulsing orb */}
          <div className="relative w-24 h-24">
            <div className="absolute inset-0 rounded-full bg-gold-400/10 animate-ping" />
            <div className="absolute inset-0 rounded-full border-4 border-gold-400/20" />
            <div className="absolute inset-0 rounded-full border-4 border-t-gold-400 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-3xl">
              ⚽
            </div>
          </div>

          <div>
            <h2 className="font-heading text-2xl font-bold mb-2 text-cream-100">
              Finding a Game
            </h2>
            <p className="text-cream-100/50 text-sm font-body leading-relaxed">
              Matching you with players online…
              <br />
              This usually takes a few seconds.
            </p>
          </div>

          {/* Player preview */}
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-heading font-bold text-white shrink-0"
              style={{ backgroundColor: avatarColor }}
            >
              {playerName.trim()[0]?.toUpperCase()}
            </div>
            <span className="font-heading font-bold text-cream-100">
              {playerName.trim()}
            </span>
            <span className="text-cream-100/30 text-xs font-body ml-auto">
              in queue
            </span>
          </div>

          <Button variant="secondary" onClick={handleCancelSearch} className="w-full">
            Cancel
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <PitchLines />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-5xl md:text-6xl font-heading font-bold text-cream-100 tracking-tight leading-none">
          Ball
          <span className="text-gold-400"> Knowledge</span>
        </h1>
        <p className="text-cream-100/40 font-body text-sm mt-3 tracking-wide">
          Real-time multiplayer football trivia
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="w-full max-w-sm flex flex-col gap-4"
      >
        {/* Name + colour card */}
        <div className="glass rounded-2xl p-5 flex flex-col gap-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-body text-cream-100/50 mb-2 uppercase tracking-widest">
              Your Name
            </label>
            <input
              className="field text-base"
              type="text"
              placeholder="e.g. Emir"
              value={playerName}
              onChange={(e) => { setPlayerName(e.target.value); setError(''); }}
              maxLength={20}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleFindGame();
              }}
            />
          </div>

          {/* Avatar colour */}
          <div>
            <label className="block text-xs font-body text-cream-100/50 mb-2 uppercase tracking-widest">
              Colour
            </label>
            <div className="flex gap-2 flex-wrap">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  className="w-7 h-7 rounded-full transition-all duration-150 focus:outline-none"
                  style={{
                    backgroundColor: c,
                    boxShadow:
                      avatarColor === c
                        ? `0 0 0 2px #0d2818, 0 0 0 4px ${c}`
                        : 'none',
                    transform: avatarColor === c ? 'scale(1.2)' : 'scale(1)',
                  }}
                  onClick={() => setAvatarColor(c)}
                  aria-label={`Select colour ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-red-400 text-sm font-body text-center -mt-1"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Primary CTA */}
        <Button
          size="lg"
          onClick={handleFindGame}
          className="w-full text-lg py-4"
        >
          ⚽ Find a Game
        </Button>

        {/* Secondary options */}
        <div className="flex gap-2">
          <button
            onClick={() => toggleSubMode('create')}
            className={[
              'flex-1 rounded-xl py-3 text-sm font-heading font-bold transition-all duration-200',
              subMode === 'create'
                ? 'bg-white/12 border border-white/20 text-cream-100'
                : 'btn-secondary text-cream-100/70',
            ].join(' ')}
          >
            + Create Room
          </button>
          <button
            onClick={() => toggleSubMode('code')}
            className={[
              'flex-1 rounded-xl py-3 text-sm font-heading font-bold transition-all duration-200',
              subMode === 'code'
                ? 'bg-white/12 border border-white/20 text-cream-100'
                : 'btn-secondary text-cream-100/70',
            ].join(' ')}
          >
            🔗 Use a Code
          </button>
        </div>

        {/* Expandable sub-panels */}
        <AnimatePresence>
          {subMode === 'code' && (
            <motion.div
              key="code-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="glass rounded-2xl p-4 flex flex-col gap-3">
                <label className="text-xs font-body text-cream-100/50 uppercase tracking-widest">
                  Room Code
                </label>
                <input
                  className="field font-heading text-2xl tracking-[0.3em] text-center uppercase"
                  type="text"
                  placeholder="ABC123"
                  value={roomCode}
                  onChange={(e) => { setRoomCode(e.target.value.toUpperCase()); setError(''); }}
                  maxLength={6}
                  autoFocus
                  onKeyDown={(e) => { if (e.key === 'Enter') handleJoinCode(); }}
                />
                <Button onClick={handleJoinCode} className="w-full">
                  Join Room
                </Button>
              </div>
            </motion.div>
          )}

          {subMode === 'create' && (
            <motion.div
              key="create-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="glass rounded-2xl p-4 flex flex-col gap-3">
                <p className="text-xs text-cream-100/50 font-body">
                  Create a private room and share the code with friends.
                </p>
                <Button onClick={handleCreate} className="w-full">
                  Create Private Room
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Connection error */}
        {connectionStatus === 'error' && (
          <p className="text-red-400 text-xs text-center font-body">
            Cannot reach server — make sure it's running on port 3001
          </p>
        )}

        {/* Footer links */}
        <div className="text-center pt-1">
          <Link
            to="/leaderboard"
            className="text-cream-100/30 hover:text-gold-400 text-xs font-body transition-colors"
          >
            Leaderboard →
          </Link>
        </div>
      </motion.div>

      <p className="absolute bottom-4 text-cream-100/20 text-xs font-body">
        2–6 players · Real-time · Mobile friendly
      </p>
    </div>
  );
}

function PitchLines() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-5">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border-2 border-white rounded-full" />
      <div className="absolute top-1/2 left-0 right-0 h-px bg-white" />
      <div className="absolute top-0 bottom-0 left-1/2 w-px bg-white" />
    </div>
  );
}
