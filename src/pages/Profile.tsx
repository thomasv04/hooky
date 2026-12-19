import { Link } from 'react-router';
import { motion } from 'motion/react';
import { useApp } from '../store';
import { MascotView } from '../three/Stage';
import { Progress, stagger } from '../ui';
import { ThemeSwitch } from '../components/Settings';

export default function Profile() {
  const { stats, logout } = useApp();
  if (!stats) return null;
  const lessons = Object.keys(stats.lessonsDone).length;
  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show">
      <motion.header className="profile-head card" variants={stagger.item}>
        <MascotView className="profile-mascot" />
        <div className="grow">
          <p className="eyebrow">
            Niveau {stats.level} · {stats.rank}
          </p>
          <h1 className="h-title">{stats.user.name}</h1>
          <Progress value={stats.levelXp / stats.xpPerLevel} className="teal" />
          <p className="muted small">
            {stats.levelXp} / {stats.xpPerLevel} XP avant « {stats.nextRank} »
          </p>
        </div>
      </motion.header>

      <motion.div className="stat-grid" variants={stagger.item}>
        {[
          [stats.xp.toLocaleString('fr-FR'), 'XP au total'],
          [`${stats.streak} j`, 'Série en cours'],
          [lessons, 'Leçons terminées'],
          [`${stats.games['flex-hook'] ?? 0}/12`, 'Flex Hook'],
        ].map(([v, l]) => (
          <div key={String(l)} className="card stat">
            <strong>{v}</strong>
            <small>{l}</small>
          </div>
        ))}
      </motion.div>

      <motion.section className="card" variants={stagger.item}>
        <h3>
          Badges · {stats.badges.filter((b) => b.earned).length} / {stats.badges.length}
        </h3>
        <div className="badge-grid">
          {stats.badges.map((b, i) => (
            <motion.div key={b.id} className={`badge ${b.earned ? 'earned' : ''}`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.04, type: 'spring', stiffness: 300, damping: 18 }} whileHover={{ y: -4, rotate: b.earned ? -3 : 0 }}>
              <span className="badge-icon">{b.earned ? b.icon : '?'}</span>
              <small>{b.title}</small>
              <em>{b.hint}</em>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <motion.section className="card" variants={stagger.item}>
        <div className="row-between">
          <h3>Ton profil</h3>
          <div className="profile-theme">
            <ThemeSwitch id="profile" />
          </div>
        </div>
        <div className="chips">
          {(stats.user.profile?.stack ?? []).map((s) => (
            <span key={s} className="chip on">
              {s}
            </span>
          ))}
        </div>
        <div className="row gap mt">
          <Link to="/test" className="btn btn-ghost">
            Refaire le test de niveau
          </Link>
          <button className="btn btn-ghost" onClick={logout}>
            Changer d’utilisateur
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}
