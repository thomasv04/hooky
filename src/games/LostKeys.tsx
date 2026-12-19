import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '../icons';
import { GameLayout, GameScreen, Choices, type GameCtx } from './Shell';
import { LEVELS, rerender, verdict, type Todo } from './keys';

export default function LostKeys() {
  return <GameScreen id="lost-keys" topic="listes et key" count={LEVELS.length} Level={KeysLevel} />;
}

function KeysLevel({ n, g }: { n: number; g: GameCtx }) {
  const level = LEVELS[n - 1];
  const [key, setKey] = useState<number | null>(null);
  const [list, setList] = useState(level.todos);
  const [checked, setChecked] = useState(new Set([level.checked]));
  const done = list !== level.todos;
  const kind = key === null ? null : level.keys[key];

  function act() {
    if (!kind) return;
    const next = level.apply(list);
    setChecked(rerender(list, next, checked, kind));
    setList(next);
  }
  const check = () => verdict(kind!, checked, level.checked);
  const shownKey = (t: Todo, i: number) => (kind === 'i' ? i : kind === 't.id' ? `'${t.id}'` : kind === 't.titre' ? `'${t.titre}'` : kind ? '0.' + ((i * 7919 + list.length * 104729) % 1000) : '?');

  return (
    <GameLayout
      g={g}
      intro={level.intro}
      tip={level.tip}
      canCheck={done}
      onCheck={check}
      stage={
        <div className="stage keys-stage">
          <ul className="todo-list">
            <AnimatePresence initial={false}>
              {list.map((t, i) => (
                <motion.li key={t.id} layout initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} className={checked.has(t.id) ? 'on' : ''}>
                  <span className="todo-box">{checked.has(t.id) && <Icon name="check" size={14} />}</span>
                  <span className="grow">{t.titre}</span>
                  <code>key={shownKey(t, i)}</code>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      }
    >
      <div className="code-card compact">
        <pre className="code-pre flex-code">
          {'todos.map((t, i) =>\n  '}
          <span className="tk-tag">{'<Tache'}</span>
          {' key={'}
          <span className={kind ? 'tk-val' : 'tk-blank'}>{kind ?? '___'}</span>
          {'} '}
          <span className="tk-tag">{'/>'}</span>
          {'\n)'}
        </pre>
      </div>
      <Choices
        label="Choisis la key"
        options={level.keys}
        value={key}
        disabled={g.over || done}
        onPick={setKey}
      />
      <motion.button className="btn btn-dashed" whileTap={{ scale: 0.97 }} disabled={!kind || done || g.over} onClick={act}>
        {level.action}
      </motion.button>
    </GameLayout>
  );
}
