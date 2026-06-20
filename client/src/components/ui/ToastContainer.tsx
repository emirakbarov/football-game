// client/src/components/ui/ToastContainer.tsx
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';

const typeStyles = {
  success: 'bg-green-800/90 border-green-600',
  error: 'bg-red-900/90 border-red-700',
  warning: 'bg-amber-900/90 border-amber-600',
  info: 'bg-pitch-800/90 border-white/10',
};

const typeIcons = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

export default function ToastContainer() {
  const toasts = useGameStore((s) => s.toasts);
  const removeToast = useGameStore((s) => s.removeToast);

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 40, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.9 }}
            className={`flex items-start gap-3 rounded-xl px-4 py-3 border backdrop-blur-sm ${typeStyles[toast.type]}`}
          >
            <span className="text-sm mt-0.5">{typeIcons[toast.type]}</span>
            <p className="text-sm text-cream-100 flex-1">{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-cream-100/40 hover:text-cream-100 text-xs ml-1"
            >
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
