import { useState } from 'react';
import { motion } from 'motion/react';
import { GameLayout, GameScreen, type GameCtx } from './Shell';
import { LEVELS, cook, same, verdict } from './chef';

export default function ArrayChef() {
  return <GameScreen id="array-chef" topic="map, filter, reduce" count={LEVELS.length} Level={ChefLevel} />;
}

const MAX = 4;
const show = (v: unknown) => (v === null ? '💥' : JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', '));

function ChefLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const [chain, setChain] = useState<number[]>([]);
  const out = cook(level, chain);
  const ok = same(out, level.target);

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={chain.length > 0}
      onCheck={() => verdict(level, chain)}
      stage={
        <div className="stage chef-stage">
          <p className="eyebrow">Ingrédients</p>
          <code className="chef-val">{show(level.input)}</code>
          <p className="eyebrow">Ton plat</p>
          <code className={`chef-val ${ok ? 'ok' : ''}`}>{show(out)}</code>
          <p className="eyebrow">Commande</p>
          <code className="chef-val target">{show(level.target)}</code>
        </div>
      }
    >
      <div className="code-card compact">
        <pre className="code-pre flex-code chef-code">
          <span className="tk-fn">ingredients</span>
          {chain.map((i, k) => (
            <button key={k} className="chef-step" disabled={g.over} onClick={() => setChain(chain.filter((_, j) => j !== k))} aria-label={`Retirer ${level.blocks[i].code}`}>
              {level.blocks[i].code}
            </button>
          ))}
          {chain.length < MAX && <span className="tk-blank">___</span>}
        </pre>
      </div>
      <div className="prop-group">
        <p className="eyebrow">Méthodes (clique pour ajouter, clique dans le code pour retirer)</p>
        <div className="chips">
          {level.blocks.map((b, i) => (
            <motion.button key={b.code} whileTap={{ scale: 0.92 }} className="chip mono" disabled={g.over || chain.length >= MAX} onClick={() => setChain([...chain, i])}>
              {b.code.length > 46 ? b.code.slice(0, 44) + '…)' : b.code}
            </motion.button>
          ))}
        </div>
      </div>
    </GameLayout>
  );
}
