import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useConvexAuth } from 'convex/react';
import { useAuthActions, useAuthToken } from '@convex-dev/auth/react';
import { api, ApiError, setAuthToken, type Badge, type Reward, type Stats } from './api';
import { MascotView, useOverlay } from './three/Stage';
import { celebrate } from './fx';

type AppState = {
  stats: Stats | null;
  ready: boolean;
  gemini: boolean;
  setStats: (s: Stats) => void;
  applyReward: (r: Reward) => void;
  logout: () => void;
};

const AppContext = createContext<AppState | null>(null);
type Celebration = { kind: 'badge'; badge: Badge } | { kind: 'level'; level: number; rank: string };
export const useApp = () => use(AppContext)!;

export function AppProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [ready, setReady] = useState(false);
  const [gemini, setGemini] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; xp: number; label?: string }[]>([]);
  const [queue, setQueue] = useState<Celebration[]>([]);
  const level = useRef<number | null>(null);
  useEffect(() => {
    if (stats) level.current = stats.level;
  }, [stats]);

  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  setAuthToken(useAuthToken());
  useEffect(() => {
    api.config().then((c) => setGemini(c.gemini)).catch(() => {});
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) return (setStats(null), setReady(true));
    // Compte sans données (mot de passe effacé, adresse retirée) : on revient à la connexion. Serveur injoignable : on réessaie.
    let retry: ReturnType<typeof setTimeout>;
    const load = () =>
      api
        .me()
        .then((s) => (setStats(s), setReady(true)))
        .catch((e) => {
          if (e instanceof ApiError && e.status === 401) void signOut();
          else retry = setTimeout(load, 3000);
        });
    load();
    return () => clearTimeout(retry);
  }, [isLoading, isAuthenticated, signOut]);

  const applyReward = useCallback((r: Reward) => {
    const prevLevel = level.current;
    setStats(r.stats);
    // Gain principal puis bonus (objectif du jour, quêtes), décalés pour qu'on les lise.
    const gains = [...(r.xpGained > 0 ? [{ xp: r.xpGained, label: undefined }] : []), ...r.bonuses];
    gains.forEach((g, i) =>
      setTimeout(() => {
        const id = Date.now() + Math.random();
        setToasts((t) => [...t, { id, ...g }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), g.label ? 2600 : 1800);
      }, i * 700),
    );
    const next: Celebration[] = r.newBadges.map((badge) => ({ kind: 'badge', badge }));
    if (prevLevel !== null && r.stats.level > prevLevel) next.unshift({ kind: 'level', level: r.stats.level, rank: r.stats.rank });
    if (next.length) setQueue((q) => [...q, ...next]);
  }, []);

  const logout = useCallback(() => void signOut(), [signOut]);

  return (
    <AppContext value={{ stats, ready, gemini, setStats, applyReward, logout }}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className="xp-toast"
              initial={{ y: -40, opacity: 0, scale: 0.6 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -30, opacity: 0, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            >
              <span className="xp-spark">✦</span> {t.label && <span className="toast-label">{t.label}</span>} +{t.xp} XP
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {queue[0] && <CelebrationModal key={queue[0].kind === 'badge' ? queue[0].badge.id : `level-${queue[0].level}`} item={queue[0]} onClose={() => setQueue((q) => q.slice(1))} />}
      </AnimatePresence>
    </AppContext>
  );
}

function CelebrationModal({ item, onClose }: { item: Celebration; onClose: () => void }) {
  useOverlay(true);
  useEffect(() => {
    celebrate();
  }, []);
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="modal-card"
        role="dialog"
        aria-label={item.kind === 'badge' ? `Badge débloqué : ${item.badge.title}` : `Niveau ${item.level} : ${item.rank}`}
        initial={{ scale: 0.7, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.8, y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <MascotView layer="overlay" className="modal-mascot" clip="Celebrate" />
        <p className="eyebrow">{item.kind === 'badge' ? 'Nouveau badge' : 'Niveau supérieur'}</p>
        <motion.div className={`badge badge-big earned ${item.kind === 'level' ? 'level' : ''}`} initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 300, damping: 14 }}>
          <span className="badge-icon">{item.kind === 'badge' ? item.badge.icon : item.level}</span>
        </motion.div>
        <h2>{item.kind === 'badge' ? item.badge.title : item.rank}</h2>
        <p className="muted">{item.kind === 'badge' ? item.badge.hint : `Tu passes niveau ${item.level}. Nouveau rang débloqué !`}</p>
        <motion.button className="btn btn-primary" whileTap={{ scale: 0.95 }} onClick={onClose} autoFocus>
          Trop bien !
        </motion.button>
      </motion.div>
    </motion.div>
  );
}
