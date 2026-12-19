import { useState } from 'react';
import { motion } from 'motion/react';
import { GameLayout, GameScreen, type GameCtx } from './Shell';
import { LEVELS, verdict } from './deps';

export default function DepsDetective() {
  return <GameScreen id="deps-detective" topic="tableau de dépendances" count={LEVELS.length} Level={DepsLevel} />;
}

function DepsLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const toggle = (name: string) => {
    const next = new Set(picked);
    if (!next.delete(name)) next.add(name);
    setPicked(next);
  };
  const deps = level.candidates.filter((c) => picked.has(c.name)).map((c) => c.name);
  const [before, after] = level.code.split('___');

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck
      onCheck={() => verdict(level, picked)}
      stage={
        <div className="stage deps-stage">
          <div className="code-card compact">
            <pre className="code-pre flex-code">
              {before}
              <span className={deps.length ? 'tk-val' : 'tk-blank'}>{deps.length ? deps.join(', ') : ' '}</span>
              {after}
            </pre>
          </div>
        </div>
      }
    >
      <div className="prop-group">
        <p className="eyebrow">Dépendances de {level.hook} (aucune = tableau vide)</p>
        <div className="chips">
          {level.candidates.map((c) => (
            <motion.button key={c.name} whileTap={{ scale: 0.92 }} className={`chip mono ${picked.has(c.name) ? 'on' : ''}`} aria-pressed={picked.has(c.name)} disabled={g.over} onClick={() => toggle(c.name)}>
              {c.name}
            </motion.button>
          ))}
        </div>
      </div>
    </GameLayout>
  );
}
