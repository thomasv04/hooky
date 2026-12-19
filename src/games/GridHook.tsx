import { useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { MascotView } from '../three/Stage';
import { GameLayout, GameScreen, Choices, type GameCtx } from './Shell';
import { LEVELS, areaOf, same, type Prop } from './grid';

export default function GridHook() {
  return <GameScreen id="grid-hook" topic="CSS Grid" count={LEVELS.length} Level={GridLevel} />;
}

function GridLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const props = Object.keys(level.props) as Prop[];
  const [values, setValues] = useState<Partial<Record<Prop, string>>>({});
  const grid: CSSProperties = {
    gridTemplateColumns: `repeat(${level.cols}, 1fr)`,
    gridTemplateRows: `repeat(${level.rows}, 1fr)`,
    gridTemplateAreas: level.areas?.map((r) => `"${r}"`).join(' '),
  };
  const t = level.target;
  const complete = props.every((p) => values[p]);

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={complete}
      onCheck={() => {
        const a = areaOf(level, values);
        if (same(a, t)) return true;
        const out = a.col[1] > level.cols + 1 || a.row[1] > level.rows + 1 || a.col[0] < 1;
        return out ? 'Hooky est sorti de la grille ! Le navigateur crée alors des cases **implicites**.' : `Presque : Hooky occupe colonnes ${a.col[0]}→${a.col[1]}, lignes ${a.row[0]}→${a.row[1]}. ${level.tip}`;
      }}
      stage={
        <div className="stage grid-stage" style={{ aspectRatio: `${level.cols} / ${level.rows}` }}>
          <div className="grid-board" style={grid}>
            {Array.from({ length: level.cols * level.rows }, (_, i) => (
              <div key={i} className="grid-cell" style={{ gridColumn: (i % level.cols) + 1, gridRow: Math.floor(i / level.cols) + 1 }}>
                {level.areas && <small>{level.areas[Math.floor(i / level.cols)].split(' ')[i % level.cols]}</small>}
              </div>
            ))}
            <div className="grid-target" style={{ gridColumn: `${t.col[0]} / ${t.col[1]}`, gridRow: `${t.row[0]} / ${t.row[1]}` }} />
            {/* Le vrai CSS Grid place Hooky : la scène montre exactement ce que fait le navigateur. */}
            <motion.div className="grid-hooky" layout transition={{ type: 'spring', stiffness: 170, damping: 19 }} style={values.gridArea ? { gridArea: values.gridArea } : { gridColumn: values.gridColumn ?? '1', gridRow: values.gridRow ?? '1' }}>
              <MascotView className="bot-view" clip={g.clip} replay={g.replay} label="" />
            </motion.div>
          </div>
        </div>
      }
    >
      <div className="code-card compact">
        <pre className="code-pre flex-code">
          <span className="tk-tag">{'<Hooky'}</span>
          {' style={{\n'}
          {props.map((p) => (
            <span key={p}>
              {`  ${p}: `}
              <span className={values[p] ? 'tk-val' : 'tk-blank'}>{values[p] ? `'${values[p]}'` : "'____'"}</span>
              {',\n'}
            </span>
          ))}
          {'}} '}
          <span className="tk-tag">{'/>'}</span>
        </pre>
      </div>
      {props.map((p) => (
        <Choices key={p} label={p} options={level.props[p]!} value={values[p] ? level.props[p]!.indexOf(values[p]!) : null} disabled={g.over} onPick={(i) => setValues((v) => ({ ...v, [p]: level.props[p]![i] }))} />
      ))}
    </GameLayout>
  );
}
