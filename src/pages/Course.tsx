import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { api, type CourseChapter, type Stats } from '../api';
import { useApp } from '../store';
import { Icon } from '../icons';
import { MascotView } from '../three/Stage';
import { Progress, stagger } from '../ui';
import { nextLesson } from './Dashboard';
import { useMedia } from './Lesson';

const MIN_PER_DAY = 15;
const LESSON_XP = 50;

type Row = { c: CourseChapter; i: number; done: number; acquired: boolean; complete: boolean; current: boolean };

export default function Course() {
  const { stats } = useApp();
  const [course, setCourse] = useState(api.courseNow);
  const wide = useMedia('(min-width: 900px)');
  useEffect(() => {
    api.course().then(setCourse);
  }, []);
  if (!stats || !course) return <div className="skeleton page-skeleton" />;

  const next = nextLesson(course, stats);
  const rows: Row[] = course.map((c, i) => {
    const done = c.lessons.filter((l) => l.id in stats.lessonsDone).length;
    return { c, i, done, acquired: stats.acquired.includes(c.id), complete: done === c.lessons.length, current: next?.chapter.id === c.id };
  });
  const lessons = course.flatMap((c) => c.lessons);
  const doneCount = lessons.filter((l) => l.id in stats.lessonsDone).length;
  const learned = lessons.filter((l) => l.id in stats.lessonsDone).reduce((s, l) => s + l.minutes, 0);
  const left = rows.filter((r) => !r.acquired).flatMap((r) => r.c.lessons.filter((l) => !(l.id in stats.lessonsDone))).reduce((s, l) => s + l.minutes, 0);
  const end = new Date();
  end.setDate(end.getDate() + Math.ceil(left / MIN_PER_DAY));
  const summary = { doneCount, total: lessons.length, learned, end: end.toLocaleDateString('fr-FR', { day: 'numeric', month: wide ? 'short' : 'long' }), validated: stats.acquired.length };

  return wide ? <CourseWide rows={rows} next={next} stats={stats} summary={summary} /> : <CourseMobile rows={rows} next={next} stats={stats} summary={summary} />;
}

type Next = ReturnType<typeof nextLesson>;
type Summary = { doneCount: number; total: number; learned: number; end: string; validated: number };

const badge = (r: Row) => (r.acquired && r.done < r.c.lessons.length ? 'Acquis au test' : r.complete ? 'Terminé' : r.current ? `${r.done} / ${r.c.lessons.length} · en cours` : r.done ? `${r.done} / ${r.c.lessons.length}` : `${r.c.lessons.length} leçons`);
const firstOpen = (r: Row, stats: Stats) => r.c.lessons.find((l) => !(l.id in stats.lessonsDone)) ?? r.c.lessons[0];

function CourseWide({ rows, next, stats, summary }: { rows: Row[]; next: Next; stats: Stats; summary: Summary }) {
  const [sel, setSel] = useState(rows.find((r) => r.current)?.i ?? 0);
  const r = rows[sel];
  const resume = r.current && next ? next : firstOpen(r, stats);
  return (
    <div className="course">
      <header className="course-head">
        <div>
          <p className="muted small">Parcours React moderne · adapté à ton test de niveau</p>
          <h1 className="h-title">Ton parcours</h1>
        </div>
        <div className="course-stats">
          <div>
            <strong>
              {summary.doneCount} / {summary.total}
            </strong>
            <small>leçons</small>
          </div>
          <div>
            <strong>{Math.floor(summary.learned / 60)} h {String(summary.learned % 60).padStart(2, '0')}</strong>
            <small>d’apprentissage</small>
          </div>
          <div className="tint-peach">
            <strong>{summary.end}</strong>
            <small>fin estimée à {MIN_PER_DAY} min/jour</small>
          </div>
        </div>
      </header>
      <Progress value={summary.doneCount / summary.total} className="teal course-bar" />

      <div className="course-layout">
        <motion.div className="chapter-grid" variants={stagger.container} initial="hidden" animate="show">
          {rows.map((x) => (
            <motion.button key={x.c.id} variants={stagger.item} className={`chapter-card tint-${x.c.color} ${x.i === sel ? 'selected' : ''}`} onClick={() => setSel(x.i)}>
              <div className="row-between">
                <span className={`chapter-num ${x.current ? 'current' : ''}`}>{x.acquired || x.complete ? <Icon name="check" size={18} /> : x.i + 1}</span>
                <span className="pill chapter-pill">{badge(x)}</span>
              </div>
              <h2>{x.c.title}</h2>
              <p className="muted">{x.c.subtitle}</p>
              <Progress value={x.acquired && !x.done ? 1 : x.done / x.c.lessons.length} />
            </motion.button>
          ))}
        </motion.div>

        <motion.aside key={r.c.id} className="card chapter-panel" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
          <p className="eyebrow">Chapitre {r.i + 1}</p>
          <h2>{r.c.title}</h2>
          <ol className="panel-lessons">
            {r.c.lessons.map((l, li) => {
              const isDone = l.id in stats.lessonsDone;
              const isNext = next?.id === l.id;
              return (
                <li key={l.id}>
                  <Link to={`/lecon/${l.id}`} className={`panel-lesson ${isDone ? 'done' : ''} ${isNext ? 'next' : ''}`}>
                    <span className="nav-num">{isDone ? <Icon name="check" size={14} /> : li + 1}</span>
                    <span className="grow">
                      <strong>{l.title}</strong>
                      <small>{isDone ? 'Terminée' : isNext ? `En cours · ${l.minutes} min` : `${l.minutes} min · +${LESSON_XP} XP`}</small>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link to={`/lecon/${resume.id}`} className="btn btn-primary btn-block">
            {r.current ? `Reprendre la leçon ${r.c.lessons.indexOf(r.c.lessons.find((l) => l.id === resume.id)!) + 1}` : r.complete || r.acquired ? 'Revoir le chapitre' : 'Commencer le chapitre'}
          </Link>
        </motion.aside>
      </div>
    </div>
  );
}

function CourseMobile({ rows, next, stats, summary }: { rows: Row[]; next: Next; stats: Stats; summary: Summary }) {
  const ci = rows.findIndex((r) => r.current);
  const current = ci >= 0 ? rows[ci] : null;
  const before = rows.filter((r) => !current || r.i < current.i);
  const after = current ? rows.slice(ci + 1) : [];
  const pct = Math.round((summary.doneCount / summary.total) * 100);
  const R = 22;
  const C = 2 * Math.PI * R;

  return (
    <div className="course course-m">
      <header className="row-between">
        <div>
          <p className="muted small">Parcours React moderne</p>
          <h1 className="h-title">Ton parcours</h1>
        </div>
        <div className="streak-pill">
          <Icon name="flame" size={16} /> {stats.streak} j
        </div>
      </header>

      <section className="card course-summary">
        <div className="ring" role="img" aria-label={`${pct} %`}>
          <svg viewBox="0 0 56 56" width="56" height="56">
            <circle cx="28" cy="28" r={R} className="goal-track" />
            <motion.circle cx="28" cy="28" r={R} className="goal-fill teal" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct / 100) }} />
          </svg>
          <span>{pct}%</span>
        </div>
        <div>
          <strong>
            {summary.doneCount} leçons sur {summary.total}
          </strong>
          <p className="muted small">
            {summary.validated ? `${summary.validated} chapitre${summary.validated > 1 ? 's' : ''} validé${summary.validated > 1 ? 's' : ''} au test de niveau. ` : ''}Fin estimée : {summary.end}.
          </p>
        </div>
      </section>

      {before.map((r) => (
        <Link key={r.c.id} to={`/lecon/${firstOpen(r, stats).id}`} className="card chapter-mini">
          <span className="chapter-num">{r.acquired || r.complete ? <Icon name="check" size={16} /> : r.i + 1}</span>
          <span className="grow">
            <strong>
              {r.i + 1} · {r.c.title}
            </strong>
            <small className="muted">
              {badge(r)} · {r.c.lessons.length} leçons
            </small>
          </span>
          <span className="link-teal">{r.complete || r.acquired ? 'Revoir' : 'Ouvrir'}</span>
        </Link>
      ))}

      {current && (
        <section className={`path-card tint-${current.c.color}`}>
          <div className="row-between">
            <div>
              <p className="eyebrow">Chapitre {current.i + 1} · en cours</p>
              <h2>{current.c.title}</h2>
            </div>
            <span className="pill">
              {current.done} / {current.c.lessons.length}
            </span>
          </div>
          <ol className="path">
            {current.c.lessons.map((l, li) => {
              const isDone = l.id in stats.lessonsDone;
              const isNext = next?.id === l.id;
              const x = Math.round(Math.sin(li * 1.15) * 70);
              return (
                <li key={l.id} style={{ transform: `translateX(${x}px)` }}>
                  {isNext && <MascotView className="path-mascot" clip="Wave" label="" />}
                  <Link to={`/lecon/${l.id}`} className={`path-node ${isDone ? 'done' : ''} ${isNext ? 'next' : ''}`} aria-label={`Leçon ${li + 1} : ${l.title}`}>
                    {isDone ? <Icon name="check" size={20} /> : li + 1}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {after[0] && (
        <Link to={`/lecon/${after[0].c.lessons[0].id}`} className="card upcoming">
          <p className="eyebrow">Chapitre {after[0].i + 1} · à venir</p>
          <h3>{after[0].c.title}</h3>
          <p className="muted small">
            {after[0].c.subtitle}.
            {after.length > 1 && ` Ensuite : ${after.slice(1).map((r) => r.c.title).join(', ')}.`}
          </p>
        </Link>
      )}

      {next && (
        <section className="card resume-bar">
          <div className="grow">
            <small className="teal-ink">
              Leçon {next.li + 1} sur {next.chapter.lessons.length} · {next.id in stats.lessonsDone ? 'à revoir' : 'en cours'}
            </small>
            <strong>{next.title}</strong>
            <small className="muted">
              {next.minutes} min · +{LESSON_XP} XP
            </small>
          </div>
          <Link to={`/lecon/${next.id}`} className="btn btn-primary">
            Reprendre
          </Link>
        </section>
      )}
    </div>
  );
}
