import { useState } from 'react';
import { motion } from 'motion/react';
import { MascotView } from '../three/Stage';
import { GameLayout, GameScreen, Choices, type GameCtx } from './Shell';
import { LEVELS, lostAt } from './relay';

export default function PropsRelay() {
  return <GameScreen id="props-relay" topic="props" count={LEVELS.length} Level={RelayLevel} />;
}

function RelayLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const [picks, setPicks] = useState<(number | null)[]>(level.hops.map(() => null));
  // Relais où la donnée s'est perdue au dernier essai (null = elle est arrivée).
  const [lost, setLost] = useState<number | null>(null);
  const [sent, setSent] = useState(false);

  function check() {
    setSent(true);
    const at = lostAt(level, picks);
    setLost(at < 0 ? null : at);
    return at < 0 ? true : `La donnée se perd à l’étape **${level.hops[at].label}**. ${level.tip}`;
  }
  const reached = sent && lost === null;

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={picks.every((p) => p !== null)}
      onCheck={check}
      stage={
        <div className="stage relay-stage">
          <div className="relay-node source">
            <code>{level.source}</code>
          </div>
          {level.hops.map((h, i) => {
            const state = sent && lost !== null && i >= lost ? (i === lost ? 'lost' : 'dim') : sent ? 'ok' : '';
            const [a, b] = h.tpl.split('___');
            return (
              <div key={i} className="relay-hop">
                <motion.span className={`relay-wire ${state}`} animate={sent && state !== 'dim' ? { opacity: [0.4, 1] } : {}} />
                <motion.div className={`relay-node ${state}`} animate={state === 'lost' ? { x: [0, -8, 8, -4, 4, 0] } : {}}>
                  <pre>
                    {a}
                    <span className={picks[i] === null ? 'tk-blank' : 'tk-val'}>{picks[i] === null ? '___' : h.choices[picks[i]!]}</span>
                    {b}
                  </pre>
                </motion.div>
              </div>
            );
          })}
          <div className={`relay-end ${reached ? 'ok' : ''}`}>
            <MascotView className="relay-mascot" clip={reached ? 'Joy' : 'Idle'} label="" />
            <strong>{reached ? level.result : 'En attente de la donnée…'}</strong>
          </div>
        </div>
      }
    >
      {level.hops.map((h, i) => (
        <Choices
          key={i}
          label={h.label}
          options={h.choices}
          value={picks[i]}
          disabled={g.over}
          onPick={(c) => {
            setPicks((ps) => ps.map((p, j) => (j === i ? c : p)));
            setSent(false);
          }}
        />
      ))}
    </GameLayout>
  );
}
