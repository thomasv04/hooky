import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MascotView } from '../three/Stage';
import { GameLayout, GameScreen, type GameCtx } from './Shell';
import { CYCLES, LEVELS, effectClean, effectRun } from './cleanup';

export default function EffectCleanup() {
  return <GameScreen id="effect-cleanup" topic="useEffect" count={LEVELS.length} Level={CleanupLevel} />;
}

function CleanupLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const need = level.rerenders ?? 0;
  const [choice, setChoice] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [rerenders, setRerenders] = useState(0);
  const [broken, setBroken] = useState(false);
  const opt = choice === null ? null : level.options[choice];
  const ghosts = mounted ? Math.max(0, active - 1) : active;

  function pick(i: number) {
    setChoice(i);
    setMounted(false);
    setActive(0);
    setCycles(0);
    setRerenders(0);
    setBroken(false);
  }
  const run = (a: number) => {
    if (opt!.cleanup === 'immediate') setBroken(true);
    return effectRun(opt!, a);
  };
  const clean = (a: number) => effectClean(opt!, a);

  function toggle() {
    if (!opt) return;
    if (mounted) {
      setActive(clean(active));
      setCycles(cycles + 1);
    } else setActive(run(active));
    setMounted(!mounted);
  }
  function rerender() {
    if (!opt || !mounted) return;
    setRerenders(rerenders + 1);
    if (opt.deps === 'none') setActive(run(clean(active)));
  }

  function check() {
    if (broken) return 'L’abonnement est retiré **tout de suite** : la carte n’écoute plus rien. Le nettoyage doit être une **fonction** renvoyée.';
    if (ghosts > 0) return `${ghosts} fantôme${ghosts > 1 ? 's' : ''} sur window ! Le cleanup doit retirer **exactement** ce que l’effet a ajouté.`;
    return true;
  }
  const ready = cycles >= CYCLES && rerenders >= need && !mounted;

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={ready}
      onCheck={check}
      stage={
        <div className={`stage cleanup-stage ${ghosts ? 'haunted' : ''}`}>
          <span className="stage-label">window</span>
          <motion.span key={ghosts} className="stage-counter" initial={{ scale: 1.3 }} animate={{ scale: 1 }}>
            fantômes : {ghosts}
          </motion.span>
          <div className="ghosts" aria-hidden>
            <AnimatePresence>
              {Array.from({ length: ghosts }, (_, i) => (
                <motion.span key={i} initial={{ opacity: 0, y: 20, scale: 0.5 }} animate={{ opacity: 1, y: [0, -8, 0], scale: 1 }} exit={{ opacity: 0 }} transition={{ y: { repeat: Infinity, duration: 2 + i * 0.3 } }}>
                  👻
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {mounted && (
              <motion.div className="carte" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
                <MascotView className="carte-mascot" clip={broken ? 'Sad' : 'Idle'} label="" />
                <code>{'<Carte />'}</code>
                <small>{broken ? 'n’écoute rien' : `écoute : ${level.what}`}</small>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      }
    >
      <div className="code-card compact">
        <pre className="code-pre flex-code">
          <span className="tk-fn">useEffect</span>
          {'(() => {\n'}
          <span className={opt ? 'tk-val' : 'tk-blank'}>{opt ? indent(opt.code) : '  ____'}</span>
          {opt && /^\}/m.test(opt.code) ? '\n' : '\n}, []);\n'}
        </pre>
      </div>
      <div className="prop-group">
        <p className="eyebrow">Corps de l’effet</p>
        <div className="choices one-col">
          {level.options.map((o, i) => (
            <motion.button key={i} whileTap={{ scale: 0.97 }} className={`choice ${choice === i ? 'pending' : ''}`} disabled={g.over} onClick={() => pick(i)}>
              <pre className="choice-code">{o.code}</pre>
            </motion.button>
          ))}
        </div>
      </div>
      <div className="row gap">
        <motion.button className={`btn ${mounted ? 'btn-white' : 'btn-soft'}`} whileTap={{ scale: 0.95 }} disabled={!opt || g.over} onClick={toggle}>
          {mounted ? 'Démonter <Carte>' : 'Monter <Carte>'}
        </motion.button>
        {need > 0 && (
          <motion.button className="btn btn-soft" whileTap={{ scale: 0.95 }} disabled={!opt || !mounted || g.over} onClick={rerender}>
            Re-rendre ({rerenders}/{need})
          </motion.button>
        )}
      </div>
      <p className="muted small">
        Cycles montage / démontage : {Math.min(cycles, CYCLES)} / {CYCLES}
      </p>
    </GameLayout>
  );
}

const indent = (code: string) =>
  code
    .split('\n')
    .map((l) => (l.startsWith('}') ? l : `  ${l}`))
    .join('\n');
