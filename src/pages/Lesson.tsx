import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { api, type CourseChapter, type Lesson, type Step } from '../api';
import { useApp } from '../store';
import { MascotView, useOverlay } from '../three/Stage';
import { Icon } from '../icons';
import { CodeBlock, Md, Progress, inline } from '../ui';
import { ChatPanel } from '../components/ChatPanel';
import { celebrate } from '../fx';

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
  );
}

type Loaded = { lesson: Lesson & { chapterId: string }; adapted: Step[] | null };

export default function LessonPage() {
  const { id = '' } = useParams();
  const [data, setData] = useState<Loaded | null>(null);
  const [course, setCourse] = useState(api.courseNow);
  useEffect(() => {
    setData(null);
    api.lesson(id).then(setData);
    api.course().then(setCourse);
  }, [id]);
  if (!data || !course) return <div className="skeleton page-skeleton" />;
  return <LessonView key={id} data={data} course={course} onAdapted={(adapted) => setData({ ...data, adapted })} />;
}

function LessonView({ data, course, onAdapted }: { data: Loaded; course: CourseChapter[]; onAdapted: (s: Step[] | null) => void }) {
  const { lesson } = data;
  const { stats, gemini, applyReward } = useApp();
  const navigate = useNavigate();
  const wide = useMedia('(min-width: 1100px)');
  const [useAdapted, setUseAdapted] = useState(true);
  const [adapting, setAdapting] = useState(false);
  const [adaptError, setAdaptError] = useState('');
  const [revealed, setRevealed] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState<{ xp: number } | null>(null);
  const [sheet, setSheet] = useState(false);
  const [prompt, setPrompt] = useState<{ text: string; id: number }>();
  const lastStep = useRef<HTMLDivElement>(null);

  const steps = useAdapted && data.adapted ? data.adapted : lesson.steps;
  const chapter = course.find((c) => c.id === lesson.chapterId)!;
  const ci = course.indexOf(chapter);
  const li = chapter.lessons.findIndex((l) => l.id === lesson.id);
  const flat = course.flatMap((c) => c.lessons);
  const nextId = flat[flat.findIndex((l) => l.id === lesson.id) + 1]?.id;

  const current = steps[revealed - 1];
  const blocked = (current.type === 'quiz' || current.type === 'fill') && !(revealed - 1 in answers);
  const allShown = revealed === steps.length;
  // Un quiz compte s'il a la bonne réponse, un code à trous s'il est entièrement juste (réponse 1).
  const score = steps.reduce((s, st, i) => s + ((st.type === 'quiz' && answers[i] === st.answer) || (st.type === 'fill' && answers[i] === 1) ? 1 : 0), 0);
  const total = steps.filter((s) => s.type === 'quiz' || s.type === 'fill').length;

  useEffect(() => {
    if (revealed > 1) lastStep.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [revealed]);

  async function adapt() {
    setAdapting(true);
    setAdaptError('');
    try {
      const r = await api.adapt(lesson.id);
      onAdapted(r.adapted);
      setUseAdapted(true);
    } catch (e) {
      setAdaptError((e as Error).message);
    } finally {
      setAdapting(false);
    }
  }

  async function finish() {
    const wrong = steps.flatMap((st, i) => (st.type === 'quiz' && answers[i] !== st.answer ? [i] : []));
    const r = await api.completeLesson(lesson.id, score, wrong);
    applyReward(r);
    setFinished({ xp: r.xpGained });
    celebrate(true);
  }

  const ask = (text: string) => {
    setPrompt({ text, id: Date.now() });
    if (!wide) setSheet(true);
  };
  const suggestions = ['Explique autrement', 'Et côté Twig ?', 'Donne-moi un exercice'];

  return (
    <div className="lesson-layout">
      {wide && (
        <aside className="lesson-nav">
          <Link to="/" className="back-link">
            <Icon name="back" size={16} /> Tableau de bord
          </Link>
          <h2>Parcours React moderne</h2>
          <ol>
            {course.map((c, i) => {
              const done = c.lessons.every((l) => l.id in (stats?.lessonsDone ?? {}));
              const acquired = stats?.acquired.includes(c.id);
              const total = c.lessons.length;
              return (
                <li key={c.id} className={c.id === chapter.id ? 'current' : ''}>
                  <Link to={`/lecon/${c.id === chapter.id ? lesson.id : c.lessons[0].id}`}>
                    <span className={`nav-num ${done || acquired ? 'ok' : ''}`}>{done || acquired ? <Icon name="check" size={14} /> : i + 1}</span>
                    <span>
                      <strong>{c.title}</strong>
                      <small>{c.id === chapter.id ? `En cours · ${li + 1}/${total}` : acquired ? 'Acquis au test' : done ? 'Terminé' : `${total} leçons`}</small>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </aside>
      )}

      <article className="lesson">
        <header className="lesson-head">
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Retour">
            <Icon name="back" />
          </button>
          <div className="lesson-head-text">
            <div className="row-between">
              <span className="muted small">
                Chapitre {ci + 1} · {chapter.title}
              </span>
              <span className="muted small">
                Leçon {li + 1} sur {chapter.lessons.length} · {lesson.minutes} min
              </span>
            </div>
            <Progress value={revealed / steps.length} className="teal" />
          </div>
        </header>

        <h1 className="lesson-title">{lesson.title}</h1>

        {gemini && (
          <div className="adapt-bar">
            {data.adapted ? (
              <div className="segmented small">
                {[
                  [true, '✨ Version Hooky'],
                  [false, 'Originale'],
                ].map(([v, label]) => (
                  <button key={String(v)} className={useAdapted === v ? 'on' : ''} onClick={() => setUseAdapted(v as boolean)}>
                    {useAdapted === v && <motion.span layoutId="adapt-pill" className="seg-pill" />}
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <motion.button className={`btn btn-soft ${adapting ? 'shimmer' : ''}`} whileTap={{ scale: 0.96 }} onClick={adapt} disabled={adapting}>
                <Icon name="wand" size={18} /> {adapting ? 'Hooky réécrit la leçon pour toi…' : 'Adapter à mon profil'}
              </motion.button>
            )}
            {data.adapted && (
              <button className="link-btn" onClick={adapt} disabled={adapting}>
                {adapting ? 'Réécriture…' : 'Régénérer'}
              </button>
            )}
            {adaptError && <span className="chat-error">{adaptError}</span>}
          </div>
        )}

        <div className="steps">
          <AnimatePresence initial={false}>
            {steps.slice(0, revealed).map((s, i) => (
              <motion.div
                key={`${useAdapted}-${i}`}
                ref={i === revealed - 1 ? lastStep : undefined}
                className="step"
                initial={{ opacity: 0, y: 30, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ type: 'spring', stiffness: 200, damping: 26 }}
              >
                <StepView step={s} answer={answers[i]} onAnswer={(c) => setAnswers((a) => ({ ...a, [i]: c }))} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="lesson-footer">
          {!wide && (
            <div className="chips">
              {suggestions.map((s) => (
                <button key={s} className="chip soft" onClick={() => ask(s)} disabled={!gemini}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="footer-row">
            {!wide && (
              <button className="fake-input" onClick={() => setSheet(true)}>
                <Icon name="spark" size={18} /> Demande à Hooky…
              </button>
            )}
            <motion.button
              className="btn btn-primary"
              whileTap={{ scale: 0.95 }}
              disabled={blocked}
              onClick={() => (allShown ? finish() : setRevealed((r) => r + 1))}
              animate={blocked ? { opacity: 0.6 } : { opacity: 1 }}
            >
              {allShown ? 'Terminer la leçon' : 'Suivant'}
            </motion.button>
          </div>
        </div>
      </article>

      {wide && (
        <aside className="lesson-chat">
          <ChatPanel lessonId={lesson.id} intro={`Je vois que tu viens de Twig et jQuery : je compare chaque notion avec ton ancien code. Une question sur « ${lesson.title} » ?`} suggestions={suggestions} prompt={prompt} />
        </aside>
      )}

      <AnimatePresence>{sheet && !wide && <ChatSheet lessonId={lesson.id} title={lesson.title} prompt={prompt} onClose={() => setSheet(false)} />}</AnimatePresence>
      <AnimatePresence>
        {finished && (
          <Completion
            xp={finished.xp}
            score={score}
            total={total}
            onNext={() => navigate(nextId ? `/lecon/${nextId}` : '/parcours')}
            nextLabel={nextId ? 'Leçon suivante' : 'Voir le parcours'}
            onHome={() => navigate('/')}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StepView({ step, answer, onAnswer }: { step: Step; answer?: number; onAnswer: (c: number) => void }) {
  switch (step.type) {
    case 'text':
      return (
        <div className="step-text">
          {step.title && <h3>{step.title}</h3>}
          <Md text={step.body} />
        </div>
      );
    case 'code':
      return (
        <div>
          {step.title && <h3>{step.title}</h3>}
          {step.body && <Md text={step.body} />}
          <CodeBlock {...step.code} />
          {step.caption && <p className="caption">{inline(step.caption)}</p>}
        </div>
      );
    case 'compare':
      return <Compare step={step} />;
    case 'points':
      return (
        <div>
          {step.title && <h3>{step.title}</h3>}
          <ol className="points">
            {step.items.map((it, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.12 * i } }}>
                <span className={`point-num tint-${['peach', 'blue', 'mint', 'lilac'][i % 4]}`}>{i + 1}</span>
                <span>{inline(it)}</span>
              </motion.li>
            ))}
          </ol>
        </div>
      );
    case 'quiz':
      return <QuizCard q={step} chosen={answer} onAnswer={onAnswer} />;
    case 'fill':
      return <FillCard step={step} result={answer} onAnswer={onAnswer} />;
  }
}

/** Code à trous : on choisit un jeton pour chaque `___`, puis on vérifie l'ensemble. */
function FillCard({ step, result, onAnswer }: { step: Extract<Step, { type: 'fill' }>; result?: number; onAnswer: (ok: number) => void }) {
  const [picks, setPicks] = useState<number[]>(() => step.blanks.map(() => -1));
  const [active, setActive] = useState(0);
  const checked = result !== undefined;
  const parts = step.code.split('___');

  function pick(choice: number) {
    const next = picks.map((v, i) => (i === active ? choice : v));
    setPicks(next);
    const empty = next.findIndex((v) => v < 0);
    if (empty >= 0) setActive(empty);
  }

  return (
    <div className="quiz-card fill-card">
      <p className="eyebrow">
        <span className="pill tint-mint">À toi de coder</span>
      </p>
      {step.title && <h3>{step.title}</h3>}
      {step.body && <Md text={step.body} />}
      <pre className="fill-code">
        <code>
          {parts.map((text, i) => (
            <Fragment key={i}>
              {text}
              {i < step.blanks.length && (
                <button
                  className={`blank ${checked ? (picks[i] === step.answers[i] ? 'right' : 'wrong') : i === active ? 'active' : ''}`}
                  disabled={checked}
                  aria-label={`Trou ${i + 1}`}
                  onClick={() => setActive(i)}
                >
                  {checked && picks[i] !== step.answers[i] ? (
                    <>
                      {picks[i] >= 0 && <s>{step.blanks[i][picks[i]]}</s>} {step.blanks[i][step.answers[i]]}
                    </>
                  ) : picks[i] >= 0 ? (
                    step.blanks[i][picks[i]]
                  ) : (
                    '\u00a0?\u00a0'
                  )}
                </button>
              )}
            </Fragment>
          ))}
        </code>
      </pre>
      {!checked && (
        <div className="fill-pick">
          <p className="muted">
            Trou {active + 1} sur {step.blanks.length}
          </p>
          <div className="chips">
            {step.blanks[active].map((c, i) => (
              <motion.button key={c} className={`chip mono ${picks[active] === i ? 'on' : ''}`} whileTap={{ scale: 0.92 }} onClick={() => pick(i)}>
                {c}
              </motion.button>
            ))}
          </div>
          <motion.button className="btn btn-primary" whileTap={{ scale: 0.95 }} disabled={picks.some((p) => p < 0)} onClick={() => onAnswer(picks.every((p, i) => p === step.answers[i]) ? 1 : 0)}>
            Vérifier
          </motion.button>
        </div>
      )}
      <Feedback show={checked} correct={result === 1} explain={step.explain} />
    </div>
  );
}

function Feedback({ show, correct, explain }: { show: boolean; correct: boolean; explain?: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div className={`feedback ${correct ? 'ok' : 'ko'}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
          <MascotView className="feedback-mascot" clip={correct ? 'Wink' : 'Sad'} />
          <div>
            <strong>{correct ? 'Bien joué !' : 'Pas tout à fait.'}</strong>
            {explain && <p>{inline(explain)}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Compare({ step }: { step: Extract<Step, { type: 'compare' }> }) {
  const [side, setSide] = useState<'before' | 'after'>('after');
  return (
    <div>
      {step.title && <h3>{step.title}</h3>}
      {step.body && <Md text={step.body} />}
      <div className="segmented compare-tabs">
        {(['before', 'after'] as const).map((s) => (
          <button key={s} className={side === s ? 'on' : ''} onClick={() => setSide(s)}>
            {side === s && <motion.span layoutId={`cmp-${step.before.file}-${step.after.file}`} className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
            <span>{step[s].label}</span>
          </button>
        ))}
      </div>
      <div className="compare">
        <div className={side === 'before' ? '' : 'inactive'}>
          <CodeBlock {...step.before} />
        </div>
        <div className={side === 'after' ? '' : 'inactive'}>
          <CodeBlock {...step.after} highlight={(l) => /useEffect|useState|use\(|return \(\) =>|useActionState|'use (client|server)'/.test(l)} />
        </div>
      </div>
      {step.caption && <p className="caption">{inline(step.caption)}</p>}
    </div>
  );
}

type QuizLike = { question: string; code?: string; choices: string[]; answer?: number; explain?: string };

export function QuizCard({ q, chosen, onAnswer, eyebrow }: { q: QuizLike; chosen?: number; onAnswer: (c: number) => void; eyebrow?: string }) {
  const answered = chosen !== undefined && q.answer !== undefined;
  const correct = answered && chosen === q.answer;
  return (
    <div className="quiz-card">
      <p className="eyebrow">
        <span className="pill tint-peach">{eyebrow ?? 'Quiz'}</span>
      </p>
      <h3>{inline(q.question)}</h3>
      {q.code && <CodeBlock code={q.code} compact />}
      <div className="choices">
        {q.choices.map((c, i) => {
          const state = answered ? (i === q.answer ? 'right' : i === chosen ? 'wrong' : 'dim') : chosen === i ? 'pending' : '';
          return (
            <motion.button
              key={i}
              className={`choice ${state}`}
              disabled={chosen !== undefined}
              whileHover={chosen === undefined ? { y: -2 } : undefined}
              whileTap={chosen === undefined ? { scale: 0.97 } : undefined}
              animate={state === 'wrong' ? { x: [0, -8, 8, -5, 5, 0] } : state === 'right' ? { scale: [1, 1.04, 1] } : {}}
              transition={{ duration: 0.45 }}
              onClick={() => onAnswer(i)}
            >
              {c.includes('<') || c.includes('{') ? <code className="choice-code">{c}</code> : inline(c)}
            </motion.button>
          );
        })}
      </div>
      <Feedback show={answered} correct={correct} explain={q.explain} />
    </div>
  );
}

function ChatSheet({ lessonId, title, prompt, onClose }: { lessonId: string; title: string; prompt?: { text: string; id: number }; onClose: () => void }) {
  useOverlay(true);
  return (
    <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <ChatPanel layer="overlay" lessonId={lessonId} intro={`Une question sur « ${title} » ? Je compare avec Twig et jQuery si ça aide.`} suggestions={['Explique autrement', 'Et côté Twig ?', 'Donne-moi un exercice']} prompt={prompt} />
      </motion.div>
    </motion.div>
  );
}

function Completion({ xp, score, total, onNext, nextLabel, onHome }: { xp: number; score: number; total: number; onNext: () => void; nextLabel: string; onHome: () => void }) {
  useOverlay(true);
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="modal-card" initial={{ scale: 0.7, y: 60 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
        <MascotView layer="overlay" className="modal-mascot" clip="Celebrate" />
        <p className="eyebrow">Leçon terminée</p>
        <h2>{score === total ? 'Sans faute !' : 'Leçon validée'}</h2>
        <div className="completion-stats">
          <div>
            <strong>+{xp}</strong>
            <small>XP</small>
          </div>
          <div>
            <strong>
              {score}/{total}
            </strong>
            <small>quiz</small>
          </div>
        </div>
        <motion.button className="btn btn-primary btn-block" whileTap={{ scale: 0.96 }} onClick={onNext} autoFocus>
          {nextLabel}
        </motion.button>
        <button className="link-btn" onClick={onHome}>
          Retour à l’accueil
        </button>
      </motion.div>
    </motion.div>
  );
}
