import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { api, type CourseChapter, type Stats } from '../api';
import { useApp } from '../store';
import { MascotView, useFirstWelcome } from '../three/Stage';
import { Icon } from '../icons';
import { SettingsButton } from '../components/Settings';
import { GameCard } from './Games';
import { GAME_ORDER } from '../games/catalog';
import { Progress, stagger } from '../ui';

export function nextLesson(course: CourseChapter[], stats: Stats) {
  const all = course.flatMap((c, ci) => c.lessons.map((l, li) => ({ ...l, chapter: c, ci, li })));
  return (
    all.find((l) => !(l.id in stats.lessonsDone) && !stats.acquired.includes(l.chapter.id)) ??
    all.find((l) => !(l.id in stats.lessonsDone)) ??
    null
  );
}

function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString('fr-FR'));
  useEffect(() => animate(mv, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1] }).stop, [mv, value]);
  return <motion.span>{text}</motion.span>;
}

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Anneau de l'objectif du jour. */
function GoalRing({ value, done }: { value: number; done: boolean }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  return (
    <div className={`goal-ring ${done ? 'done' : ''}`} role="img" aria-label={done ? 'Objectif du jour atteint' : `Objectif du jour : ${Math.round(Math.min(1, value) * 100)} %`}>
      <svg viewBox="0 0 60 60" width="60" height="60">
        <circle cx="30" cy="30" r={r} className="goal-track" />
        <motion.circle cx="30" cy="30" r={r} className="goal-fill" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, value)) }} transition={{ type: 'spring', stiffness: 60, damping: 16 }} />
      </svg>
      <span>{done ? '✓' : `${Math.round(Math.min(1, value) * 100)}%`}</span>
    </div>
  );
}

export default function Dashboard() {
  const { stats } = useApp();
  const welcome = useFirstWelcome();
  const [course, setCourse] = useState(api.courseNow);
  useEffect(() => {
    api.course().then(setCourse);
  }, []);
  if (!stats) return null;

  const next = course ? nextLesson(course, stats) : undefined;
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const maxXp = Math.max(60, ...stats.week.map((d) => d.xp));
  const earned = stats.badges.filter((b) => b.earned);

  return (
    <motion.div className="dashboard" variants={stagger.container} initial="hidden" animate="show">
      <motion.header className="dash-head" variants={stagger.item}>
        <Link to="/profil" className="avatar" aria-label="Profil">
          {stats.user.name[0]?.toUpperCase()}
        </Link>
        <div>
          <p className="muted cap">{date}</p>
          <h1 className="h-title">
            Salut {stats.user.name}
            <span className="hide-mobile">, on continue ?</span>
          </h1>
        </div>
        <div className="hide-desktop">
          <SettingsButton />
        </div>
        <div className="streak-pill" title="Jours d’affilée">
          <Icon name="flame" size={16} /> {stats.streak} j
        </div>
      </motion.header>

      <div className="dash-grid">
        <div className="dash-main">
          <motion.section className="hero" variants={stagger.item}>
            <div className="hero-text">
              {next === undefined ? (
                <div className="skeleton" style={{ height: 120 }} />
              ) : next ? (
                <>
                  <p className="eyebrow light">
                    Chapitre {next.ci + 1} · Leçon {next.li + 1}
                  </p>
                  <h2>{next.title}</h2>
                  <p className="hero-sub hide-mobile">{next.chapter.subtitle}</p>
                  <Progress value={next.li / next.chapter.lessons.length} className="on-dark" />
                  <div className="hero-actions">
                    <Link to={`/lecon/${next.id}`} className="btn btn-white">
                      {next.li > 0 || Object.keys(stats.lessonsDone).length ? 'Reprendre' : 'Commencer'} <Icon name="arrow" size={18} />
                    </Link>
                    <span className="hero-meta">{next.minutes} min</span>
                  </div>
                </>
              ) : (
                <>
                  <p className="eyebrow light">Parcours terminé</p>
                  <h2>Tu as tout validé 🎉</h2>
                  <p className="hero-sub">Révise avec le quiz du jour ou défie Flex Hook.</p>
                </>
              )}
            </div>
            <div className="hero-orb" />
            <MascotView className="hero-mascot" clip={welcome ? 'Wave' : 'Idle'} />
          </motion.section>

          <div className="duo">
            <motion.div variants={stagger.item}>
              <Link to="/quiz" className={`tile tint-peach ${stats.dailyQuizDone ? 'done' : ''}`}>
                <span className="tile-icon">
                  <Icon name="quiz" />
                </span>
                <strong>Quiz du jour</strong>
                <small>{stats.dailyQuizDone ? 'Fait ✓ · reviens demain' : stats.reviewDue ? `3 questions · ${Math.min(stats.reviewDue, 2)} à revoir` : '3 questions · +30 XP'}</small>
              </Link>
            </motion.div>
            <motion.div variants={stagger.item}>
              <Link to="/jeu-du-jour" className={`tile tint-lilac ${stats.puzzle.done ? 'done' : ''}`}>
                <span className="tile-icon">
                  <Icon name="puzzle" />
                </span>
                <strong>Jeu du jour</strong>
                <small>{stats.puzzle.done ? (stats.puzzle.won ? 'Trouvé ✓ · reviens demain' : 'Raté · reviens demain') : `Devine le mot React · série ${stats.puzzle.streak}`}</small>
              </Link>
            </motion.div>
          </div>

          <motion.section className="games-row" variants={stagger.item}>
            {GAME_ORDER.slice(0, 3).map((id) => (
              <GameCard key={id} info={stats.gameList.find((g) => g.id === id)!} />
            ))}
          </motion.section>
        </div>

        <div className="dash-side">
          <motion.section className="card rhythm" variants={stagger.item}>
            <div className="rhythm-head">
              <div>
                <p className="eyebrow">Objectif du jour</p>
                <p className="big-num">
                  <CountUp value={stats.todayXp} /> <small>/ {stats.goal.target} XP</small>
                </p>
                <p className="muted">
                  Niv. {stats.level} · {stats.rank}
                </p>
              </div>
              <GoalRing value={stats.todayXp / stats.goal.target} done={stats.goal.done || stats.todayXp >= stats.goal.target} />
            </div>
            <div className="bars">
              {stats.week.map((d, i) => (
                <div key={d.day} className={`bar-col ${d.today ? 'today' : ''} ${d.future ? 'future' : ''}`}>
                  <div className="bar-track">
                    <motion.div className="bar" initial={{ height: 0 }} animate={{ height: d.future ? '100%' : `${Math.max(8, (d.xp / maxXp) * 100)}%` }} transition={{ delay: 0.2 + i * 0.05, type: 'spring', stiffness: 160, damping: 18 }} />
                  </div>
                  <span>{DAYS[i]}</span>
                </div>
              ))}
            </div>
            <p className="muted week-total">{stats.weekXp.toLocaleString('fr-FR')} XP cette semaine</p>
          </motion.section>

          <motion.section className="card quests" variants={stagger.item}>
            <div className="row-between">
              <h3>Quêtes de la semaine</h3>
              <span className="pill">
                {stats.quests.filter((q) => q.claimed).length} / {stats.quests.length}
              </span>
            </div>
            <ul>
              {stats.quests.map((q) => (
                <li key={q.id} className={q.claimed ? 'done' : ''}>
                  <div className="row-between">
                    <span>{q.title}</span>
                    <small>{q.claimed ? '✓ Réussie' : `+${q.xp} XP`}</small>
                  </div>
                  <Progress value={q.progress / q.target} className={q.claimed ? 'teal' : ''} />
                  <small className="muted">
                    {q.progress} / {q.target}
                  </small>
                </li>
              ))}
            </ul>
          </motion.section>

          <motion.section className="card" variants={stagger.item}>
            <div className="row-between">
              <h3>
                Badges · {earned.length} / {stats.badges.length}
              </h3>
              <Link to="/badges" className="link">
                Tout voir
              </Link>
            </div>
            <div className="badge-row">
              {stats.badges
                .slice()
                .sort((a, b) => Number(b.earned) - Number(a.earned))
                .slice(0, 4)
                .map((b) => (
                  <div key={b.id} className={`badge ${b.earned ? 'earned' : ''}`} title={b.hint}>
                    <span className="badge-icon">{b.earned ? b.icon : '?'}</span>
                    <small>{b.title}</small>
                  </div>
                ))}
            </div>
          </motion.section>

          <motion.div variants={stagger.item}>
            <Link to="/hooky" className="ask-card">
              <span className="ask-icon">
                <Icon name="spark" />
              </span>
              <span>
                <strong>Demande à Hooky</strong>
                <small>« Explique-moi les Server Components comme si j’étais en Twig »</small>
              </span>
            </Link>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
