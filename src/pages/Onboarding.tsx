import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { api, setUserId } from '../api';
import { useApp } from '../store';
import { MascotView, useFirstWelcome } from '../three/Stage';
import { inline } from '../ui';

type Question = { chapter: string[]; topic: string; title: React.ReactNode; answers: [string, string][] };

const QUESTIONS: Question[] = [
  {
    chapter: ['jsx'],
    topic: 'JSX',
    title: <>Le <code className="inline-code">JSX</code> et <code className="inline-code">useState</code>, tu en es où ?</>,
    answers: [
      ['Jamais vraiment', 'J’ai surtout fait du jQuery'],
      ['Ça me parle', 'Les keys et le state m’embrouillent'],
      ['À l’aise', 'map, conditions, useState : ok'],
      ['Expert·e', 'Je sais pourquoi un composant re-rend'],
    ],
  },
  {
    chapter: ['props'],
    topic: 'Composition',
    title: <>Props, <code className="inline-code">children</code>, remonter l’état ?</>,
    answers: [
      ['Jamais vraiment', 'Je pense encore en include Twig'],
      ['Je l’utilise', 'Mais je m’y perds vite'],
      ['À l’aise', 'Callbacks, children, lifting : ok'],
      ['Expert·e', 'Context, composition, je maîtrise'],
    ],
  },
  {
    chapter: ['effects'],
    topic: 'Hooks',
    title: <>Avec <code className="inline-code">useEffect</code>, tu en es où ?</>,
    answers: [
      ['Jamais vraiment', 'Surtout des composants classe'],
      ['Je l’utilise, sans tout maîtriser', 'Les dépendances me piègent'],
      ['À l’aise', 'Cleanup, deps, fetch : ok'],
      ['Expert·e', 'Je sais quand ne PAS l’utiliser'],
    ],
  },
  {
    chapter: ['forms'],
    topic: 'Formulaires',
    title: <>Formulaires : inputs contrôlés, <code className="inline-code">useActionState</code> ?</>,
    answers: [
      ['Jamais vraiment', 'Je fais .val() au submit'],
      ['Inputs contrôlés, oui', 'Les Actions React 19, non'],
      ['À l’aise', 'Les deux me parlent'],
      ['Expert·e', 'useFormStatus, useOptimistic…'],
    ],
  },
  {
    chapter: ['fetching', 'rsc'],
    topic: 'Data & serveur',
    title: <>Data fetching moderne et Server Components ?</>,
    answers: [
      ['Jamais vraiment', 'fetch dans un useEffect, point'],
      ['Un peu', 'TanStack Query ou Suspense, de loin'],
      ['À l’aise', 'Cache, Suspense, use() : ok'],
      ['Expert·e', 'RSC et Server Actions en prod'],
    ],
  },
];

const STACK = ['Twig', 'jQuery', 'CSS / Sass', 'Symfony', 'React 17', 'React 18', 'Webpack', 'TypeScript', 'Vite', 'Next.js'];
const LETTERS = ['A', 'B', 'C', 'D'];
const TINTS = ['peach', 'blue', 'mint', 'lilac'];

const SPEECH = [
  'Salut ! Moi c’est **Hooky**. Je vais t’aider à remettre React à jour. Tu t’appelles comment ?',
  'Dis-moi d’où tu pars, je saute ce que tu sais déjà.',
  'Pas de mauvaise réponse ici, c’est juste pour régler ton parcours.',
  'Le grand classique ! Sois honnête, je ne juge pas.',
  'React 19 a pas mal bougé de ce côté.',
  'Dernière question, promis.',
];

export default function Onboarding() {
  const { stats, setStats, applyReward } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(stats ? 1 : 0); // 0 = prénom, 1..5 = questions, 6 = résultat
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState<number[]>(() => QUESTIONS.map((q) => stats?.user.profile?.levels[q.chapter[0]] ?? -1));
  const [stack, setStack] = useState<string[]>(stats?.user.profile?.stack ?? ['Twig', 'jQuery', 'React 17']);
  const welcome = useFirstWelcome();
  const [busy, setBusy] = useState(false);
  const [dir, setDir] = useState(1);

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };

  async function start() {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const s = await api.createUser(name.trim());
      setUserId(s.user.id);
      setStats(s);
      go(1);
    } finally {
      setBusy(false);
    }
  }

  const levels = () => {
    const l: Record<string, number> = {};
    QUESTIONS.forEach((q, i) => q.chapter.forEach((c, j) => (l[c] = Math.max(0, j === 1 ? (answers[i] === 3 ? 2 : Math.min(answers[i], 1)) : answers[i]))));
    return l;
  };

  async function finish() {
    setBusy(true);
    try {
      applyReward(await api.onboarding(levels(), stack));
      navigate('/', { replace: true });
    } finally {
      setBusy(false);
    }
  }

  const q = QUESTIONS[step - 1];
  const speech = step === 6 ? 'Voilà ton parcours sur mesure. Les chapitres validés restent dispo si tu veux réviser.' : SPEECH[step];
  const skip = () => {
    setAnswers((a) => a.map((v) => (v < 0 ? 0 : v)));
    go(6);
  };

  return (
    <div className="onboarding">
      <div className="ob-blob ob-blob-1" />
      <div className="ob-blob ob-blob-2" />
      <div className="ob-inner">
        <header className="ob-top">
          <div className="ob-dots" aria-label={`Étape ${Math.max(step, 1)} sur 5`}>
            {QUESTIONS.map((_, i) => (
              <motion.i key={i} className={i < step ? 'on' : ''} animate={{ width: i < step ? 22 : 8 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
            ))}
          </div>
          {step >= 1 && step <= 5 && (
            <button className="link-btn" onClick={skip}>
              Passer
            </button>
          )}
        </header>

        <div className="ob-hero">
          <MascotView className="ob-mascot" clip={step === 0 && welcome ? 'Wave' : step === 6 ? 'Celebrate' : 'Idle'} />
          <AnimatePresence mode="wait">
            <motion.div key={step} className="bubble" initial={{ opacity: 0, scale: 0.85, x: -10 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 420, damping: 26 }}>
              {inline(speech)}
            </motion.div>
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait" custom={dir}>
          <motion.section
            key={step}
            custom={dir}
            className="ob-body"
            initial={{ opacity: 0, x: dir * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -60 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {step === 0 && (
              <form
                className="ob-name"
                onSubmit={(e) => {
                  e.preventDefault();
                  start();
                }}
              >
                <label htmlFor="ob-name" className="eyebrow">
                  Ton prénom
                </label>
                <input id="ob-name" className="input big" value={name} onChange={(e) => setName(e.target.value)} placeholder="Léa" autoFocus maxLength={40} autoComplete="given-name" />
                <motion.button className="btn btn-primary btn-block" whileTap={{ scale: 0.96 }} disabled={!name.trim() || busy}>
                  C’est parti
                </motion.button>
              </form>
            )}

            {q && (
              <>
                <p className="eyebrow">
                  Question {step} · {q.topic}
                </p>
                <h1 className="ob-title">{q.title}</h1>
                <div className="answers">
                  {q.answers.map(([title, sub], i) => (
                    <motion.button
                      key={i}
                      className={`answer ${answers[step - 1] === i ? 'selected' : ''}`}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: 0.05 * i } }}
                      onClick={() => {
                        setAnswers((a) => a.map((v, j) => (j === step - 1 ? i : v)));
                      }}
                    >
                      <span className={`letter tint-${TINTS[i]}`}>{LETTERS[i]}</span>
                      <span>
                        <strong>{title}</strong>
                        <small>{sub}</small>
                      </span>
                    </motion.button>
                  ))}
                </div>
                {step === 1 && (
                  <>
                    <p className="eyebrow">Ton stack actuel</p>
                    <div className="chips">
                      {STACK.map((s) => (
                        <motion.button key={s} layout whileTap={{ scale: 0.92 }} className={`chip ${stack.includes(s) ? 'on' : ''}`} onClick={() => setStack((st) => (st.includes(s) ? st.filter((x) => x !== s) : [...st, s]))} aria-pressed={stack.includes(s)}>
                          {s}
                        </motion.button>
                      ))}
                    </div>
                  </>
                )}
                <div className="ob-actions">
                  {step > 1 && (
                    <button className="btn btn-ghost" onClick={() => go(step - 1)}>
                      Retour
                    </button>
                  )}
                  <motion.button className="btn btn-primary btn-grow" whileTap={{ scale: 0.96 }} disabled={answers[step - 1] < 0} onClick={() => go(step + 1)}>
                    {step === 5 ? 'Voir mon parcours' : 'Continuer'}
                  </motion.button>
                </div>
              </>
            )}

            {step === 6 && (
              <>
                <h1 className="ob-title">Ton parcours React moderne</h1>
                <ResultList levels={levels()} />
                <motion.button className="btn btn-primary btn-block" whileTap={{ scale: 0.96 }} disabled={busy} onClick={finish}>
                  Commencer à apprendre
                </motion.button>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </div>
    </div>
  );
}

const CHAPTER_NAMES: Record<string, string> = {
  jsx: 'JSX sans peur',
  props: 'Props et composition',
  effects: 'useEffect sans douleur',
  forms: 'Formulaires contrôlés',
  fetching: 'Data fetching moderne',
  rsc: 'Server Components',
};

function ResultList({ levels }: { levels: Record<string, number> }) {
  let first = true;
  return (
    <ol className="result-list">
      {Object.entries(CHAPTER_NAMES).map(([id, title], i) => {
        const acquired = (levels[id] ?? 0) >= 2;
        const isNext = !acquired && first;
        if (isNext) first = false;
        return (
          <motion.li key={id} className={`result ${acquired ? 'acquired' : ''} ${isNext ? 'next' : ''}`} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.08 * i, type: 'spring', stiffness: 300, damping: 26 } }}>
            <span className="result-num">{acquired ? '✓' : i + 1}</span>
            <span>
              <strong>{title}</strong>
              <small>{acquired ? 'Acquis au test' : isNext ? 'Tu commences ici' : 'Au programme'}</small>
            </span>
          </motion.li>
        );
      })}
    </ol>
  );
}
