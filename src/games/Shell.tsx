import { useState, type ComponentType, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { api, type GameId } from '../api';
import { useApp } from '../store';
import { MascotView, type Clip } from '../three/Stage';
import { Icon } from '../icons';
import { inline } from '../ui';
import { celebrate } from '../fx';
import { GAME_META } from './catalog';

/** `true` : niveau gagné. Une chaîne : raté, Hooky explique pourquoi. */
export type Verdict = true | string;

export type GameCtx = {
  n: number;
  count: number;
  /** Partie finie (gagnée ou plus de vies) : on fige les commandes. */
  over: boolean;
  status: 'play' | 'win' | 'miss' | 'out';
  message: string | null;
  clip: Clip;
  replay: number;
  verify: (v: Verdict) => void;
  restart: () => void;
  next: () => void;
  close: () => void;
};

const HEARTS = 3;

/** Écran d'un mini-jeu : en-tête, vies, niveaux. Chaque niveau est rendu par `Level`. */
export function GameScreen({ id, topic, count, Level }: { id: GameId; topic: string; count: number; Level: ComponentType<{ n: number; g: GameCtx }> }) {
  const { stats } = useApp();
  const unlocked = Math.min(count, (stats?.games[id] ?? 0) + 1);
  const [n, setN] = useState(unlocked);
  const info = stats?.gameList.find((g) => g.id === id);
  if (info && !info.unlocked)
    return (
      <div className="focus-page quiz-end">
        <MascotView className="end-mascot" clip="Think" label="" />
        <h2>{GAME_META[id].title} est encore verrouillé</h2>
        <p className="muted">Il se débloque avec le chapitre « {info.chapter} ».</p>
        <Link to="/parcours" className="btn btn-primary">
          Voir le parcours
        </Link>
      </div>
    );
  return <Run key={n} id={id} topic={topic} count={count} n={n} unlocked={unlocked} setN={setN} Level={Level} />;
}

function Run({ id, topic, count, n, unlocked, setN, Level }: { id: GameId; topic: string; count: number; n: number; unlocked: number; setN: (n: number) => void; Level: ComponentType<{ n: number; g: GameCtx }> }) {
  const { applyReward } = useApp();
  const navigate = useNavigate();
  const [hearts, setHearts] = useState(HEARTS);
  const [status, setStatus] = useState<GameCtx['status']>('play');
  const [message, setMessage] = useState<string | null>(null);
  const [clip, setClip] = useState<Clip>('Idle');
  const [replay, setReplay] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const react = (c: Clip) => {
    setClip(c);
    setReplay((r) => r + 1);
  };

  const g: GameCtx = {
    n,
    count,
    over: status === 'win' || status === 'out',
    status,
    message,
    clip,
    replay,
    verify(v) {
      if (v === true) {
        setStatus('win');
        setMessage(null);
        react('Wink');
        celebrate(n === count);
        api.gameLevel(id, n).then(applyReward, () => {});
        return;
      }
      const left = hearts - 1;
      // Sad au premier raté et à la dernière vie, pas à chaque erreur.
      if (hearts === HEARTS || !left) react('Sad');
      setHearts(left);
      setMessage(v);
      setStatus(left ? 'miss' : 'out');
    },
    restart() {
      if (status === 'out') setHearts(HEARTS);
      setStatus('play');
      setMessage(null);
      setClip('Idle');
      setAttempt((a) => a + 1);
    },
    next: () => setN(n + 1),
    close: () => navigate('/jeux'),
  };

  return (
    <div className="focus-page mini-game">
      <header className="focus-head">
        <button className="icon-btn" onClick={g.close} aria-label="Fermer">
          <Icon name="close" />
        </button>
        <div className="focus-title">
          <strong>{GAME_META[id].title}</strong>
          <small>
            Niveau {n} sur {count} · {topic}
          </small>
        </div>
        <div className="hearts" aria-label={`${hearts} vies`}>
          {Array.from({ length: HEARTS }, (_, i) => (
            <motion.span key={i} animate={{ scale: i < hearts ? 1 : 0.6, opacity: i < hearts ? 1 : 0.25 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
              <Icon name="heart" size={16} />
            </motion.span>
          ))}
        </div>
      </header>
      <div className="level-dots" role="tablist" aria-label="Niveaux">
        {Array.from({ length: count }, (_, i) => (
          <button key={i} className={`${i + 1 === n ? 'on' : ''} ${i + 1 < unlocked ? 'done' : ''}`} disabled={i + 1 > unlocked} onClick={() => setN(i + 1)} aria-label={`Niveau ${i + 1}`}>
            {i + 1}
          </button>
        ))}
      </div>
      <Level key={attempt} n={n} g={g} />
    </div>
  );
}

/** Mise en page commune : consigne + scène à gauche, commandes à droite, puis indice et boutons. */
export function GameLayout({ g, intro, stage, children, tip, canCheck, onCheck }: { g: GameCtx; intro: string; stage: ReactNode; children: ReactNode; tip: string; canCheck: boolean; onCheck: () => Verdict }) {
  return (
    <div className="flex-layout">
      <div className="mg-left">
        <motion.p className="bubble wide" key={g.n} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {inline(intro)}
        </motion.p>
        {stage}
      </div>
      <div className="flex-controls">
        {children}
        <div className="mg-tip">
          <MascotView className="mg-tip-mascot" clip={g.clip} replay={g.replay} label="" />
          <motion.p key={g.message ?? tip} className="bubble" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
            {inline(g.message ?? tip)}
          </motion.p>
        </div>
        <AnimatePresence mode="wait">
          {g.status === 'win' ? (
            <motion.div key="win" className="game-result ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <strong>{g.n === g.count ? 'Jeu terminé, bravo ! 🎉' : 'Niveau réussi ! ⚡'}</strong>
              {g.n < g.count ? (
                <motion.button className="btn btn-primary" whileTap={{ scale: 0.95 }} onClick={g.next} autoFocus>
                  Niveau suivant
                </motion.button>
              ) : (
                <button className="btn btn-primary" onClick={g.close}>
                  Retour aux jeux
                </button>
              )}
            </motion.div>
          ) : g.status === 'out' ? (
            <motion.div key="out" className="game-result ko" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <strong>Plus de vies ! Relis l’indice et retente.</strong>
              <button className="btn btn-primary" onClick={g.restart}>
                Recommencer
              </button>
            </motion.div>
          ) : (
            <motion.div key="play" className="game-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <button className="btn btn-ghost" onClick={g.restart}>
                Recommencer
              </button>
              <motion.button className="btn btn-primary btn-grow" whileTap={{ scale: 0.95 }} disabled={!canCheck} onClick={() => g.verify(onCheck())} animate={g.status === 'miss' ? { x: [0, -10, 10, -6, 6, 0] } : {}}>
                Vérifier
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Groupe de choix en puces (mono). */
export function Choices({ label, options, value, onPick, disabled }: { label: string; options: string[]; value: number | null; onPick: (i: number) => void; disabled?: boolean }) {
  return (
    <div className="prop-group">
      <p className="eyebrow">{label}</p>
      <div className="chips">
        {options.map((o, i) => (
          <motion.button key={o} whileTap={{ scale: 0.92 }} className={`chip mono ${value === i ? 'on' : ''}`} disabled={disabled} onClick={() => onPick(i)}>
            {o}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
