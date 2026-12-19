import { useState } from 'react';
import { motion } from 'motion/react';
import { GameLayout, GameScreen, type GameCtx } from './Shell';
import { LEVELS, verdict, type Level, type Node } from './radar';

export default function RenderRadar() {
  return <GameScreen id="render-radar" topic="re-rendus et memo" count={LEVELS.length} Level={RadarLevel} />;
}

function RadarLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const toggle = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck
      onCheck={() => verdict(level, picked)}
      stage={
        <div className="stage radar-stage">
          {level.nodes
            .filter((x) => x.parent === null)
            .map((root) => (
              <Branch key={root.id} node={root} level={level} picked={picked} toggle={toggle} disabled={g.over} />
            ))}
        </div>
      }
    >
      <div className="prop-group">
        <p className="eyebrow">Légende</p>
        <div className="chips radar-legend">
          <span className="chip soft">setState = source du changement</span>
          <span className="chip soft">memo = React.memo</span>
          <span className="chip soft">props = reçoit la valeur qui change</span>
          <span className="chip soft">ctx = useContext</span>
        </div>
      </div>
      <p className="muted small">{picked.size ? `${picked.size} composant${picked.size > 1 ? 's' : ''} marqué${picked.size > 1 ? 's' : ''}` : 'Clique les composants qui se re-rendent.'}</p>
    </GameLayout>
  );
}

function Branch({ node, level, picked, toggle, disabled }: { node: Node; level: Level; picked: Set<string>; toggle: (id: string) => void; disabled: boolean }) {
  const kids = level.nodes.filter((x) => x.parent === node.id);
  const on = picked.has(node.id);
  return (
    <div className="radar-node">
      <motion.button whileTap={{ scale: 0.95 }} className={`radar-box ${on ? 'on' : ''}`} aria-pressed={on} disabled={disabled} onClick={() => toggle(node.id)}>
        <code>{`<${node.id} />`}</code>
        {node.id === level.source && <span className="radar-tag src">setState</span>}
        {node.memo && <span className="radar-tag">memo</span>}
        {node.gets && <span className="radar-tag">props</span>}
        {node.ctx && <span className="radar-tag">ctx</span>}
      </motion.button>
      {kids.length > 0 && (
        <div className="radar-kids">
          {kids.map((k) => (
            <Branch key={k.id} node={k} level={level} picked={picked} toggle={toggle} disabled={disabled} />
          ))}
        </div>
      )}
    </div>
  );
}
