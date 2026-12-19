import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GameLayout, GameScreen, type GameCtx } from './Shell';
import { LEVELS, shuffled, verdict } from './loop';

export default function EventLoop() {
  return <GameScreen id="event-loop" topic="event loop" count={LEVELS.length} Level={LoopLevel} />;
}

function LoopLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const [pool] = useState(() => shuffled(level));
  const [order, setOrder] = useState<number[]>([]);
  const left = pool.map((_, i) => i).filter((i) => !order.includes(i));

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={order.length === pool.length}
      onCheck={() => verdict(level, order.map((i) => pool[i]))}
      stage={
        <div className="stage loop-stage">
          <div className="code-card compact">
            <pre className="code-pre flex-code">{level.code}</pre>
          </div>
        </div>
      }
    >
      <div className="prop-group">
        <p className="eyebrow">Console</p>
        <ol className="loop-console">
          <AnimatePresence initial={false}>
            {order.map((i) => (
              <motion.li key={i} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
                <button className="loop-log" disabled={g.over} onClick={() => setOrder(order.filter((x) => x !== i))} aria-label={`Retirer ${pool[i]}`}>
                  {pool[i]}
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {!order.length && <li className="muted small">Clique les logs dans l’ordre d’affichage.</li>}
        </ol>
      </div>
      <div className="prop-group">
        <p className="eyebrow">Logs à placer</p>
        <div className="chips">
          {left.map((i) => (
            <motion.button key={i} layout whileTap={{ scale: 0.92 }} className="chip mono" disabled={g.over} onClick={() => setOrder([...order, i])}>
              {pool[i]}
            </motion.button>
          ))}
        </div>
      </div>
    </GameLayout>
  );
}
