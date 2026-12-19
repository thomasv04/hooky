import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { api, ApiError } from '../api';
import type { PuzzleView, Mark } from '../../server/puzzle.ts';
import { useApp } from '../store';
import { MascotView } from '../three/Stage';
import { Icon } from '../icons';
import { celebrate } from '../fx';
import { Countdown } from './Games';

const ROWS = 6;
const KEYS = ['azertyuiop', 'qsdfghjklm', 'wxcvbn'];
const RANK: Record<Mark, number> = { no: 0, near: 1, ok: 2 };

export default function Puzzle() {
  const navigate = useNavigate();
  const { stats, applyReward } = useApp();
  const [view, setView] = useState<PuzzleView | null>(null);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.puzzle().then(setView, () => setError('Impossible de charger le jeu du jour.'));
  }, []);

  const submit = useCallback(async () => {
    if (!view || view.over || busy) return;
    if (typed.length !== view.length) {
      setError(`Il faut ${view.length} lettres.`);
      setShake((s) => s + 1);
      return;
    }
    setBusy(true);
    try {
      const r = await api.guess(typed);
      setView(r.puzzle);
      setTyped('');
      setError(null);
      applyReward(r);
      if (r.puzzle.won) celebrate(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Connexion perdue, réessaie.');
      setShake((s) => s + 1);
    }
    setBusy(false);
  }, [view, typed, busy, applyReward]);

  const press = useCallback(
    (k: string) => {
      if (!view || view.over) return;
      if (k === 'Enter') return void submit();
      if (k === 'Backspace') return setTyped((t) => t.slice(0, -1));
      if (/^[a-z]$/i.test(k)) setTyped((t) => (t.length < view.length ? t + k.toLowerCase() : t));
    },
    [view, submit],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      press(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  if (!view) return <div className="skeleton page-skeleton" />;

  // Meilleure couleur connue par lettre, pour le clavier.
  const best = new Map<string, Mark>();
  for (const r of view.rows)
    r.guess.split('').forEach((c, i) => {
      const prev = best.get(c);
      if (!prev || RANK[r.marks[i]] > RANK[prev]) best.set(c, r.marks[i]);
    });

  const speech = view.won
    ? `Trouvé en ${view.rows.length} essai${view.rows.length > 1 ? 's' : ''} ! C’était **${view.word}**.`
    : view.over
      ? `Raté de peu ! Le mot était **${view.word}**. ${view.clue}`
      : view.clue
        ? `Indice : ${view.clue}`
        : view.family
          ? `Indice : c’est un·e **${view.family}**.`
          : `Un mot de **${view.length} lettres** autour de React et du web. 6 essais.`;

  return (
    <div className="focus-page puzzle-page">
      <header className="focus-head">
        <button className="icon-btn" onClick={() => navigate('/')} aria-label="Fermer">
          <Icon name="close" />
        </button>
        <div className="focus-title">
          <strong>Jeu du jour</strong>
          <small>
            Série {stats?.puzzle.streak ?? 0} · nouveau mot dans <Countdown />
          </small>
        </div>
        <span className="pill tint-lilac">jusqu’à +40 XP</span>
      </header>

      <div className="puzzle-hero">
        <MascotView className="puzzle-mascot" clip={view.won ? 'Celebrate' : view.over ? 'Sad' : 'Idle'} label="" />
        <motion.p key={speech} className="bubble" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
          {speech.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
        </motion.p>
      </div>

      <div className="puzzle-grid" style={{ ['--cols' as string]: view.length }} role="grid" aria-label="Essais">
        {Array.from({ length: ROWS }, (_, r) => {
          const row = view.rows[r];
          const current = !row && r === view.rows.length && !view.over;
          const letters = row ? row.guess : current ? typed : '';
          return (
            <motion.div key={current ? `try-${shake}` : r} className="puzzle-row" role="row" animate={current && shake ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.35 }}>
              {Array.from({ length: view.length }, (_, i) => (
                <motion.span
                  key={i}
                  role="gridcell"
                  className={`puzzle-tile ${row ? row.marks[i] : letters[i] ? 'typed' : ''}`}
                  initial={false}
                  animate={row ? { rotateX: [90, 0] } : { scale: letters[i] ? [1.12, 1] : 1 }}
                  transition={{ delay: row ? i * 0.06 : 0, duration: 0.25 }}
                >
                  {letters[i]?.toUpperCase() ?? ''}
                </motion.span>
              ))}
            </motion.div>
          );
        })}
      </div>

      {error && (
        <p className="form-error puzzle-error" role="alert">
          {error}
        </p>
      )}

      {view.over ? (
        <div className="puzzle-end">
          <p className="muted">{view.won ? `Série de ${stats?.puzzle.streak ?? 1} jour${(stats?.puzzle.streak ?? 1) > 1 ? 's' : ''}. Reviens demain pour un nouveau mot !` : 'La série repart demain. Courage !'}</p>
          <button className="btn btn-primary" onClick={() => navigate('/jeux')}>
            Voir les autres jeux
          </button>
        </div>
      ) : (
        <div className="puzzle-keys" aria-label="Clavier">
          {KEYS.map((row, i) => (
            <div key={row} className="puzzle-keyrow">
              {i === 2 && (
                <button className="puzzle-key wide" onClick={() => press('Enter')} disabled={busy}>
                  Entrée
                </button>
              )}
              {row.split('').map((k) => (
                <button key={k} className={`puzzle-key ${best.get(k) ?? ''}`} onClick={() => press(k)}>
                  {k.toUpperCase()}
                </button>
              ))}
              {i === 2 && (
                <button className="puzzle-key wide" onClick={() => press('Backspace')} aria-label="Effacer">
                  ⌫
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
