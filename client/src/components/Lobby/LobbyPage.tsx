// client/src/components/Lobby/LobbyPage.tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { useGame } from '../../hooks/useGame';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import type { GameSettings } from '@shared/types';
import { AVAILABLE_PACKS } from './packConfig';

export default function LobbyPage() {
  const roomState = useGameStore((s) => s.roomState);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const { setReady, updateSettings, startGame } = useGame();
  const [copied, setCopied] = useState(false);

  if (!roomState) return null;

  const me = roomState.players.find((p) => p.id === myPlayerId);
  const isHost = me?.isHost ?? false;
  const allReady = roomState.players
    .filter((p) => !p.isHost)
    .every((p) => p.isReady);
  const canStart = roomState.players.length >= 2 && allReady;

  const copyCode = () => {
    navigator.clipboard.writeText(roomState.roomCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleSettingChange = (key: keyof GameSettings, value: unknown) => {
    updateSettings({ ...roomState.settings, [key]: value });
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="font-heading text-4xl font-bold text-cream-100">
            Ball <span className="text-gold-400">Knowledge</span>
          </h1>
          <p className="text-cream-100/50 mt-1 text-sm">Waiting for players…</p>
        </motion.div>

        {/* Room code */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-5 text-center"
        >
          <p className="text-cream-100/50 text-xs uppercase tracking-widest mb-2 font-body">
            Room Code
          </p>
          <div className="flex items-center justify-center gap-4">
            <span className="font-heading text-5xl font-bold tracking-widest text-cream-100">
              {roomState.roomCode}
            </span>
            <button
              onClick={copyCode}
              className="glass rounded-xl px-4 py-2 text-sm font-body text-cream-100/60 hover:text-cream-100 transition-colors"
            >
              {copied ? '✓ Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-cream-100/30 text-xs mt-3 font-body">
            Share this code with friends to join
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Players */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass rounded-2xl p-5"
          >
            <h2 className="font-heading text-lg font-bold mb-4 flex items-center gap-2">
              <span>Players</span>
              <span className="text-sm text-cream-100/40 font-body font-normal">
                {roomState.players.length}/6
              </span>
            </h2>
            <div className="flex flex-col gap-3">
              <AnimatePresence>
                {roomState.players.map((player) => (
                  <motion.div
                    key={player.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="flex items-center gap-3"
                  >
                    <Avatar
                      name={player.name}
                      color={player.avatarColor}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm truncate">
                          {player.name}
                        </span>
                        {player.isHost && (
                          <span className="text-gold-400 text-xs font-body">
                            Host
                          </span>
                        )}
                        {!player.isConnected && (
                          <span className="text-red-400 text-xs font-body">
                            Disconnected
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      {player.isHost ? (
                        <span className="text-gold-400 text-lg">👑</span>
                      ) : player.isReady ? (
                        <span className="text-green-400 text-lg">✓</span>
                      ) : (
                        <span className="text-cream-100/20 text-lg">○</span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {Array.from({ length: Math.max(0, 2 - roomState.players.length) }).map(
                (_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 opacity-20"
                  >
                    <div className="w-10 h-10 rounded-full border-2 border-dashed border-cream-100/30" />
                    <span className="text-sm font-body">Waiting…</span>
                  </div>
                )
              )}
            </div>

            {/* Ready button */}
            {me && !me.isHost && (
              <Button
                variant={me.isReady ? 'secondary' : 'primary'}
                onClick={() => setReady(!me.isReady)}
                className="w-full mt-4"
              >
                {me.isReady ? 'Not Ready' : 'Ready!'}
              </Button>
            )}
          </motion.div>

          {/* Settings */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="glass rounded-2xl p-5"
          >
            <h2 className="font-heading text-lg font-bold mb-4">Game Settings</h2>

            {/* Centre Piles */}
            <SettingRow label="Centre Piles">
              {([2, 3] as const).map((n) => (
                <PillButton
                  key={n}
                  active={roomState.settings.numPiles === n}
                  disabled={!isHost}
                  onClick={() => handleSettingChange('numPiles', n)}
                >
                  {n}
                </PillButton>
              ))}
            </SettingRow>

            {/* Timer */}
            <SettingRow label="Timer">
              {([15, 30, 60] as const).map((t) => (
                <PillButton
                  key={t}
                  active={roomState.settings.timerDuration === t}
                  disabled={!isHost}
                  onClick={() => handleSettingChange('timerDuration', t)}
                >
                  {t}s
                </PillButton>
              ))}
            </SettingRow>

            {/* Retired players */}
            <SettingRow label="Retired Players">
              <button
                disabled={!isHost}
                onClick={() =>
                  handleSettingChange(
                    'allowRetired',
                    !roomState.settings.allowRetired
                  )
                }
                className={[
                  'relative w-12 h-6 rounded-full transition-colors duration-200',
                  roomState.settings.allowRetired
                    ? 'bg-gold-400'
                    : 'bg-white/10',
                  !isHost && 'opacity-50 cursor-not-allowed',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span
                  className={[
                    'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200',
                    roomState.settings.allowRetired
                      ? 'translate-x-6'
                      : 'translate-x-0.5',
                  ].join(' ')}
                />
              </button>
            </SettingRow>

            {/* Pack selection */}
            <div className="mt-4">
              <p className="text-xs text-cream-100/50 uppercase tracking-widest mb-2 font-body">
                Card Pack
              </p>
              <div className="flex flex-col gap-2">
                {AVAILABLE_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    disabled={pack.isPremium || !isHost}
                    onClick={() =>
                      !pack.isPremium && handleSettingChange('packId', pack.id)
                    }
                    className={[
                      'flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all',
                      roomState.settings.packId === pack.id
                        ? 'bg-gold-400/20 border border-gold-400/40'
                        : 'bg-white/5 border border-white/10',
                      (pack.isPremium || !isHost) &&
                        'opacity-50 cursor-not-allowed',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="flex-1">
                      <p className="text-sm font-heading font-bold">{pack.name}</p>
                      <p className="text-xs text-cream-100/50 font-body">
                        {pack.description}
                      </p>
                    </div>
                    {pack.isPremium && (
                      <span className="text-gold-400 text-xs font-heading font-bold">
                        PREMIUM
                      </span>
                    )}
                    {!pack.isPremium &&
                      roomState.settings.packId === pack.id && (
                        <span className="text-gold-400">✓</span>
                      )}
                  </button>
                ))}
              </div>
            </div>

            {/* Start game (host only) */}
            {isHost && (
              <Button
                onClick={startGame}
                disabled={!canStart}
                className="w-full mt-4"
                size="lg"
              >
                {canStart ? 'Start Game!' : 'Waiting for players to ready up…'}
              </Button>
            )}

            {!isHost && (
              <p className="text-center text-cream-100/30 text-xs mt-4 font-body">
                Waiting for host to start the game…
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function SettingRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
      <span className="text-sm font-body text-cream-100/70">{label}</span>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

function PillButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        'px-3 py-1 rounded-lg text-sm font-heading font-bold transition-all',
        active
          ? 'bg-gold-400 text-pitch-900'
          : 'bg-white/10 text-cream-100/60 hover:bg-white/20',
        disabled && 'cursor-default pointer-events-none',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
}
