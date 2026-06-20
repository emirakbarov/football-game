// client/src/pages/Leaderboard.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { LeaderboardEntry } from '@shared/types';
import { formatMs } from '../lib/utils';
import Avatar from '../components/ui/Avatar';
import { AVATAR_COLORS } from '../lib/utils';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${SERVER_URL}/leaderboard`)
      .then((r) => r.json())
      .then((data) => {
        setEntries(data.entries ?? []);
        setLoading(false);
      })
      .catch(() => {
        setError('Could not load leaderboard');
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-dvh p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8 pt-8">
        <div>
          <Link to="/" className="text-cream-100/40 text-sm hover:text-cream-100 transition-colors font-body">
            ← Back
          </Link>
          <h1 className="font-heading text-4xl font-bold text-cream-100 mt-2">
            Leaderboard
          </h1>
          <p className="text-cream-100/50 font-body text-sm">Top players worldwide</p>
        </div>
        <span className="text-4xl">🏆</span>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <svg className="animate-spin w-8 h-8 text-gold-400" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {error && (
        <div className="glass rounded-2xl p-8 text-center">
          <p className="text-cream-100/50 font-body">{error}</p>
        </div>
      )}

      {!loading && !error && entries.length === 0 && (
        <div className="glass rounded-2xl p-8 text-center">
          <p className="text-cream-100/50 font-body">No games played yet — be the first!</p>
        </div>
      )}

      {!loading && entries.length > 0 && (
        <div className="flex flex-col gap-3">
          {entries.map((entry, idx) => (
            <motion.div
              key={entry.playerId}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`glass rounded-2xl p-4 flex items-center gap-4 ${
                idx === 0 ? 'border border-gold-400/40' : ''
              }`}
            >
              {/* Rank */}
              <div className="w-8 text-center shrink-0">
                {idx === 0 ? (
                  <span className="text-xl">🥇</span>
                ) : idx === 1 ? (
                  <span className="text-xl">🥈</span>
                ) : idx === 2 ? (
                  <span className="text-xl">🥉</span>
                ) : (
                  <span className="text-cream-100/40 font-heading font-bold">
                    {idx + 1}
                  </span>
                )}
              </div>

              {/* Avatar */}
              <Avatar
                name={entry.playerName}
                color={AVATAR_COLORS[idx % AVATAR_COLORS.length]}
                size="md"
              />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-heading font-bold text-cream-100 truncate">
                  {entry.playerName}
                </p>
                <p className="text-xs text-cream-100/50 font-body">
                  {entry.gamesPlayed} games · {entry.winRate}% win rate
                </p>
              </div>

              {/* Stats */}
              <div className="text-right shrink-0">
                <p className="font-heading font-bold text-gold-400">
                  {entry.wins} wins
                </p>
                {entry.fastestAnswerMs && (
                  <p className="text-xs text-cream-100/40 font-body">
                    ⚡ {formatMs(entry.fastestAnswerMs)}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
