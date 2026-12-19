import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GameLayout, GameScreen, Choices, type GameCtx } from './Shell';
import { BASE, LEVELS, type Plant } from './sprout';

export default function StateSprout() {
  return <GameScreen id="state-sprout" topic="useState" count={LEVELS.length} Level={SproutLevel} />;
}

function SproutLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const start = { ...BASE, ...level.start };
  const [choice, setChoice] = useState<number | null>(null);
  const [plant, setPlant] = useState<Plant>(start);
  const [taps, setTaps] = useState(0);
  const [renders, setRenders] = useState(1);

  function pick(i: number) {
    // Changer de façon d'arroser repart de zéro.
    setChoice(i);
    setPlant(start);
    setTaps(0);
    setRenders(1);
  }
  function tap() {
    if (choice === null) return;
    const r = level.options[choice].tap(plant);
    setPlant(r.s);
    setTaps((t) => t + 1);
    setRenders((x) => x + r.renders);
  }

  const [before, after] = level.code.split('___');
  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={taps > 0}
      onCheck={() => (level.goal(plant, taps, renders - 1) ? true : level.why)}
      stage={
        <div className="stage sprout-stage">
          <motion.span key={renders} className="stage-counter" initial={{ scale: 1.3 }} animate={{ scale: 1 }}>
            rendus : {renders}
          </motion.span>
          <span className="sprout-sun" />
          <Sprout plant={plant} />
        </div>
      }
    >
      <div className="code-card compact">
        <pre className="code-pre flex-code">
          {before}
          <span className={choice === null ? 'tk-blank' : 'tk-val'}>{choice === null ? '____' : level.options[choice].code}</span>
          {after}
        </pre>
      </div>
      <Choices label="Ta façon de faire" options={level.options.map((o) => o.code)} value={choice} onPick={pick} disabled={g.over} />
      <motion.button className="btn btn-soft" whileTap={{ scale: 0.94, rotate: -4 }} disabled={choice === null || g.over} onClick={tap}>
        💧 {level.action} <small className="muted">({taps})</small>
      </motion.button>
    </GameLayout>
  );
}

function Sprout({ plant }: { plant: Plant }) {
  const height = Math.min(plant.eau, 6) * 18 + 10;
  return (
    <div className="sprout" aria-label={`Plante : eau ${plant.eau}, ${plant.feuilles.length} feuilles`}>
      <motion.div className="stem" animate={{ height }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
        <AnimatePresence>
          {plant.eau >= 3 && (
            <motion.span className="flower" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
              🌸
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
      <div className="leaves">
        <AnimatePresence>
          {plant.feuilles.map((f, i) => (
            <motion.span key={`${i}-${f}`} layout initial={{ scale: 0, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0, opacity: 0 }}>
              {f}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <div className={`pot pot-${plant.pot.couleur}`}>
        <small>
          {plant.engrais > 0 && `engrais ${plant.engrais} · `}
          {plant.taille > 0 && `taille ${plant.taille} · `}
          pot {plant.pot.taille}
        </small>
      </div>
      <div className="ground" />
    </div>
  );
}
