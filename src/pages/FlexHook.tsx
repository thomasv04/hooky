import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { api } from '../api';
import { useApp } from '../store';
import { MascotView } from '../three/Stage';
import type { BotColor, Clip } from '../three/Stage';
import { Icon } from '../icons';
import { inline } from '../ui';
import { celebrate } from '../fx';

type Prop = 'flexDirection' | 'justifyContent' | 'alignItems' | 'flexWrap' | 'alignContent';
type Level = { intro: string; bots: BotColor[]; props: Prop[]; solution: Partial<Record<Prop, string>>; base?: CSSProperties };

const OPTIONS: Record<Prop, string[]> = {
  flexDirection: ['row', 'row-reverse', 'column', 'column-reverse'],
  justifyContent: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'],
  alignItems: ['flex-start', 'center', 'flex-end'],
  flexWrap: ['nowrap', 'wrap', 'wrap-reverse'],
  alignContent: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around'],
};
const CSS_NAME: Record<Prop, string> = { flexDirection: 'flex-direction', justifyContent: 'justify-content', alignItems: 'align-items', flexWrap: 'flex-wrap', alignContent: 'align-content' };

const LEVELS: Level[] = [
  { intro: 'Hooky doit rejoindre sa **borne de recharge**, à droite. `justifyContent` place les éléments sur l’axe principal : horizontal par défaut.', bots: ['teal'], props: ['justifyContent'], solution: { justifyContent: 'flex-end' } },
  { intro: 'Cette fois, la borne est **au centre** de la ligne.', bots: ['teal'], props: ['justifyContent'], solution: { justifyContent: 'center' } },
  { intro: 'Pixel rejoint l’équipe ! Une borne à **chaque extrémité**, rien entre les deux.', bots: ['teal', 'orange'], props: ['justifyContent'], solution: { justifyContent: 'space-between' } },
  { intro: 'Borne **en bas à droite**. `alignItems` gère l’axe secondaire : vertical ici.', bots: ['teal'], props: ['justifyContent', 'alignItems'], solution: { justifyContent: 'flex-end', alignItems: 'flex-end' } },
  { intro: 'Pile **au milieu du plateau**, dans les deux sens.', bots: ['teal', 'orange'], props: ['justifyContent', 'alignItems'], solution: { justifyContent: 'center', alignItems: 'center' } },
  { intro: 'Byte arrive. Il faut **le même espace** partout : entre les robots et sur les bords.', bots: ['teal', 'orange', 'violet'], props: ['justifyContent'], solution: { justifyContent: 'space-evenly' }, base: { alignItems: 'center' } },
  { intro: 'Les bornes sont **empilées en bas**. Astuce : en `column`, `justifyContent` devient vertical !', bots: ['teal', 'orange'], props: ['flexDirection', 'justifyContent'], solution: { flexDirection: 'column', justifyContent: 'flex-end' } },
  { intro: 'Regarde bien les couleurs : chacun doit trouver **sa** borne. L’ordre est inversé…', bots: ['teal', 'orange', 'violet'], props: ['flexDirection'], solution: { flexDirection: 'row-reverse' }, base: { alignItems: 'center' } },
  { intro: 'Une colonne qui occupe **toute la hauteur**, centrée horizontalement.', bots: ['teal', 'orange', 'violet'], props: ['flexDirection', 'justifyContent', 'alignItems'], solution: { flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center' } },
  { intro: 'Trop de robots pour une seule ligne ! Laisse-les **passer à la ligne**, et centre chaque rangée.', bots: ['teal', 'orange', 'violet', 'pink', 'teal', 'orange'], props: ['flexWrap', 'justifyContent'], solution: { flexWrap: 'wrap', justifyContent: 'center' } },
  { intro: 'Colonne **inversée**, collée à droite. Hooky doit finir tout en bas.', bots: ['teal', 'orange'], props: ['flexDirection', 'alignItems'], solution: { flexDirection: 'column-reverse', alignItems: 'flex-end' } },
  { intro: 'Boss final : plusieurs rangées. `alignContent` répartit **les lignes elles-mêmes**.', bots: ['teal', 'orange', 'violet', 'pink', 'teal'], props: ['flexWrap', 'justifyContent', 'alignContent'], solution: { flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between' } },
];

const HEARTS = 3;

export default function FlexHook() {
  const { stats, applyReward } = useApp();
  const navigate = useNavigate();
  const unlocked = Math.min(LEVELS.length, (stats?.games['flex-hook'] ?? 0) + 1);
  const [n, setN] = useState(unlocked);
  return <Board key={n} n={n} unlocked={unlocked} setN={setN} onWin={async () => applyReward(await api.gameLevel('flex-hook', n))} onClose={() => navigate('/jeux')} />;
}

function Board({ n, unlocked, setN, onWin, onClose }: { n: number; unlocked: number; setN: (n: number) => void; onWin: () => Promise<void>; onClose: () => void }) {
  const level = LEVELS[n - 1];
  const [values, setValues] = useState<Partial<Record<Prop, string>>>({});
  const [hearts, setHearts] = useState(HEARTS);
  const [status, setStatus] = useState<'play' | 'win' | 'miss' | 'out'>('play');
  const [clip, setClip] = useState<Clip>('Idle');
  const [replay, setReplay] = useState(0);
  const react = (c: Clip) => {
    setClip(c);
    setReplay((r) => r + 1);
  };
  const bots = useRef<(HTMLDivElement | null)[]>([]);
  const stations = useRef<(HTMLDivElement | null)[]>([]);

  const style = (v: Partial<Record<Prop, string>>): CSSProperties => ({ ...level.base, ...v }) as CSSProperties;
  const complete = level.props.every((p) => values[p]);

  useEffect(() => {
    if (status === 'miss') {
      const t = setTimeout(() => setStatus('play'), 900);
      return () => clearTimeout(t);
    }
  }, [status]);

  function check() {
    // On compare les positions de mise en page réelles : toute solution équivalente est acceptée.
    const ok = level.bots.every((_, i) => {
      const b = bots.current[i];
      const s = stations.current[i];
      return b && s && Math.abs(b.offsetLeft - s.offsetLeft) < 4 && Math.abs(b.offsetTop - s.offsetTop) < 4;
    });
    if (ok) {
      setStatus('win');
      react('Wink');
      celebrate(n === LEVELS.length);
      onWin();
    } else {
      const left = hearts - 1;
      // Sad au premier raté et à la dernière vie, pas à chaque erreur.
      if (hearts === HEARTS || !left) react('Sad');
      setHearts(left);
      setStatus(left ? 'miss' : 'out');
    }
  }

  function reset() {
    setValues({});
    setHearts(HEARTS);
    setStatus('play');
    setClip('Idle');
  }

  return (
    <div className="focus-page flex-game">
      <header className="focus-head">
        <button className="icon-btn" onClick={onClose} aria-label="Fermer">
          <Icon name="close" />
        </button>
        <div className="focus-title">
          <strong>Flex Hook</strong>
          <small>
            Niveau {n} sur {LEVELS.length}
          </small>
        </div>
        <div className="hearts" aria-label={`${hearts} vies`}>
          {Array.from({ length: HEARTS }, (_, i) => (
            <motion.span key={i} animate={{ scale: i < hearts ? 1 : 0.6, opacity: i < hearts ? 1 : 0.25 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
              <Icon name="heart" size={16} />
            </motion.span>
          ))}
        </div>
      </header>

      <div className="level-dots" role="tablist" aria-label="Niveaux">
        {LEVELS.map((_, i) => (
          <button key={i} className={`${i + 1 === n ? 'on' : ''} ${i + 1 < unlocked ? 'done' : ''}`} disabled={i + 1 > unlocked} onClick={() => setN(i + 1)} aria-label={`Niveau ${i + 1}`}>
            {i + 1}
          </button>
        ))}
      </div>

      <div className="flex-layout">
        <div>
          <motion.p className="bubble wide" key={n} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {inline(level.intro)}
          </motion.p>

          <div className={`plateau ${status}`}>
            <div className="plateau-layer" style={style(level.solution)} aria-hidden>
              {level.bots.map((c, i) => (
                <div key={i} ref={(el) => void (stations.current[i] = el)} className={`station st-${c}`} />
              ))}
            </div>
            <div className="plateau-layer" style={style(values)}>
              {level.bots.map((c, i) => (
                <motion.div key={i} ref={(el) => void (bots.current[i] = el)} layout transition={{ type: 'spring', stiffness: 170, damping: 19 }} className="bot">
                  <MascotView className="bot-view" color={c} clip={clip} replay={replay} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-controls">
          <div className="code-card tone-react compact">
            <pre className="code-pre flex-code">
              <span className="tk-tag">{'<Plateau'}</span>
              {'\n  style={{\n'}
              {level.base &&
                Object.entries(level.base).map(([k, v]) => (
                  <span key={k} className="tk-dim">
                    {`    ${k}: '${v}',\n`}
                  </span>
                ))}
              {level.props.map((p) => (
                <span key={p}>
                  {`    ${p}: `}
                  <motion.span key={values[p] ?? 'empty'} className={values[p] ? 'tk-val' : 'tk-blank'} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                    {values[p] ? `'${values[p]}'` : `'____'`}
                  </motion.span>
                  {',\n'}
                </span>
              ))}
              {'  }}\n'}
              <span className="tk-tag">{'>'}</span> <span className="tk-fn">{`<Hooky />${level.bots.length > 1 ? ` ×${level.bots.length}` : ''}`}</span> <span className="tk-tag">{'</Plateau>'}</span>
            </pre>
          </div>

          {level.props.map((p) => (
            <div key={p} className="prop-group">
              <p className="eyebrow">
                {p} <span className="muted">· {CSS_NAME[p]}</span>
              </p>
              <div className="chips">
                {OPTIONS[p].map((o) => (
                  <motion.button key={o} whileTap={{ scale: 0.92 }} className={`chip mono ${values[p] === o ? 'on' : ''}`} disabled={status === 'win' || status === 'out'} onClick={() => setValues((v) => ({ ...v, [p]: o }))}>
                    {o}
                  </motion.button>
                ))}
              </div>
            </div>
          ))}

          <AnimatePresence mode="wait">
            {status === 'win' ? (
              <motion.div key="win" className="game-result ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <strong>{n === LEVELS.length ? 'Flexpert ! Tu as fini Flex Hook 🎉' : 'Branché ! ⚡'}</strong>
                {n < LEVELS.length ? (
                  <motion.button className="btn btn-primary" whileTap={{ scale: 0.95 }} onClick={() => setN(n + 1)} autoFocus>
                    Niveau suivant
                  </motion.button>
                ) : (
                  <button className="btn btn-primary" onClick={onClose}>
                    Retour aux jeux
                  </button>
                )}
              </motion.div>
            ) : status === 'out' ? (
              <motion.div key="out" className="game-result ko" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <strong>Plus de batterie ! Relis l’indice et retente.</strong>
                <button className="btn btn-primary" onClick={reset}>
                  Recommencer
                </button>
              </motion.div>
            ) : (
              <motion.div key="play" className="game-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <button className="btn btn-ghost" onClick={() => setValues({})}>
                  Recommencer
                </button>
                <motion.button className="btn btn-primary btn-grow" whileTap={{ scale: 0.95 }} disabled={!complete} onClick={check} animate={status === 'miss' ? { x: [0, -10, 10, -6, 6, 0] } : {}}>
                  {status === 'miss' ? 'Raté, encore un essai' : 'Vérifier'}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
