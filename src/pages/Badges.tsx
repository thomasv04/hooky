import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../store';
import type { Badge } from '../api';
import { MascotView, useOverlay } from '../three/Stage';
import { Icon } from '../icons';
import { useMedia } from './Lesson';
import { Progress, stagger } from '../ui';

const TABS = [
  ['all', 'Tous'],
  ['earned', 'Obtenus'],
  ['todo', 'À débloquer'],
] as const;
const TINTS = ['lilac', 'blue', 'yellow', 'mint', 'peach'];
/** Où aller pour progresser vers un badge. */
const WORK: Record<string, string> = {
  'flex-rookie': '/jeux/flex-hook',
  flexpert: '/jeux/flex-hook',
  sprout: '/jeux/state-sprout',
  'cleanup-crew': '/jeux/effect-cleanup',
  relay: '/jeux/props-relay',
  keys: '/jeux/lost-keys',
  grid: '/jeux/grid-hook',
  gamer: '/jeux',
  'quiz-5': '/quiz',
  reviewer: '/quiz',
  curious: '/hooky',
  'xp-1000': '/',
  week: '/',
  'goal-7': '/',
  'quest-week': '/',
};
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export default function Badges() {
  const { stats } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Sur mobile, le détail s'ouvre en panneau par-dessus la grille.
  const wide = useMedia('(min-width: 1100px)');
  const [sheet, setSheet] = useState(false);
  if (!stats) return null;
  const earned = stats.badges.filter((b) => b.earned);
  const shown = stats.badges.filter((b) => tab === 'all' || (tab === 'earned') === b.earned);
  // Par défaut : le badge non obtenu le plus avancé.
  const closest = [...stats.badges].filter((b) => !b.earned).sort((a, b) => b.progress / b.target - a.progress / a.target)[0];
  const selected = stats.badges.find((b) => b.id === selectedId) ?? closest ?? stats.badges[0];
  const near = stats.badges.filter((b) => !b.earned && b.target - b.progress <= 5 && b.target - b.progress > 0).length;

  return (
    <div className="badges-page">
      <header className="games-head">
        <div>
          <p className="muted small">
            {earned.length} badge{earned.length > 1 ? 's' : ''} obtenu{earned.length > 1 ? 's' : ''} sur {stats.badges.length}
          </p>
          <h1 className="h-title">Badges</h1>
        </div>
        <div className="segmented badge-tabs" role="tablist">
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {tab === id && <motion.span layoutId="badge-tab" className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="games-layout">
        <div className="games-main">
          <section className="card level-card">
            <div className="level-square">
              <small>Niveau</small>
              <strong>{stats.level}</strong>
            </div>
            <div className="grow">
              <h2>{stats.rank}</h2>
              <p className="muted small">
                {stats.xp.toLocaleString('fr-FR')} XP · encore {stats.xpPerLevel - stats.levelXp} XP pour devenir « {stats.nextRank} »
              </p>
              <Progress value={stats.levelXp / stats.xpPerLevel} className="cyan" />
            </div>
          </section>

          <motion.div className="badge-tiles" variants={stagger.container} initial="hidden" animate="show" key={tab}>
            {shown.map((b) => (
              <motion.button key={b.id} variants={stagger.item} className={`badge-tile ${b.earned ? 'earned' : ''} ${selected.id === b.id ? 'selected' : ''}`} onClick={() => {
                  setSelectedId(b.id);
                  if (!wide) setSheet(true);
                }}>
                <span className={`badge-disc ${b.earned ? `tint-${TINTS[stats.badges.indexOf(b) % TINTS.length]}` : ''}`}>{b.earned || b.progress > 0 ? b.icon : '?'}</span>
                <strong>{b.title}</strong>
                {b.earned ? (
                  <small className="muted">{b.since ? `Obtenu le ${day(b.since)}` : 'Obtenu'}</small>
                ) : (
                  <>
                    <Progress value={b.progress / b.target} className="teal" />
                    <small className="muted">
                      {b.progress} / {b.target}
                    </small>
                  </>
                )}
              </motion.button>
            ))}
          </motion.div>
        </div>

        <aside className="games-side">
          {wide && (
            <AnimatePresence mode="wait">
              <motion.section key={selected.id} className="card badge-detail" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <BadgeInfo b={selected} />
              </motion.section>
            </AnimatePresence>
          )}
          <section className="card tip-card">
            <MascotView className="tip-mascot" clip="Present" label="" />
            <p>
              <strong>Astuce de Hooky :</strong>{' '}
              {near ? `${near} badge${near > 1 ? 's sont' : ' est'} à moins de 5 actions. Fonce !` : 'Chaque leçon, quiz et niveau de jeu te rapproche d’un badge.'}
            </p>
          </section>
        </aside>
      </div>
      {createPortal(<AnimatePresence>{sheet && !wide && <BadgeSheet b={selected} onClose={() => setSheet(false)} />}</AnimatePresence>, document.body)}
    </div>
  );
}

function BadgeInfo({ b }: { b: Badge }) {
  return (
    <>
      <span className={`badge-disc big ${b.earned ? 'tint-yellow' : ''}`}>{b.earned || b.progress > 0 ? b.icon : '?'}</span>
      <h2>{b.title}</h2>
      <p className="muted">{b.hint}.</p>
      <Detail b={b} />
    </>
  );
}

function BadgeSheet({ b, onClose }: { b: Badge; onClose: () => void }) {
  useOverlay(true);
  return (
    <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <motion.div
        className="sheet badge-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={b.title}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, i) => (i.offset.y > 80 || i.velocity.y > 500) && onClose()}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="sheet-handle" />
        <button className="icon-btn badge-sheet-close" aria-label="Fermer" onClick={onClose} autoFocus>
          <Icon name="close" />
        </button>
        <div className="badge-detail">
          <BadgeInfo b={b} />
        </div>
      </motion.div>
    </motion.div>
  );
}

function Detail({ b }: { b: Badge }) {
  if (b.earned) return <span className="pill tint-mint">{b.since ? `Obtenu le ${day(b.since)}` : 'Obtenu'} ✓</span>;
  return (
    <>
      <span className="pill tint-mint">
        {b.progress} sur {b.target} · plus que {b.target - b.progress}
      </span>
      <Link to={WORK[b.id] ?? '/parcours'} className="btn btn-primary btn-block">
        Y travailler maintenant
      </Link>
    </>
  );
}
