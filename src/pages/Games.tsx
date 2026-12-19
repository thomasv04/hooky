import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { useApp } from '../store';
import type { Stats } from '../api';
import { MascotView } from '../three/Stage';
import { Progress, inline, stagger } from '../ui';
import { GAME_META, GAME_ORDER, gamePath } from '../games/catalog';

type GameInfo = Stats['gameList'][number];
const FILTERS = ['Tous', 'CSS', 'JS', 'Hooks', 'JSX'] as const;

export default function Games() {
  const { stats } = useApp();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Tous');
  if (!stats) return null;
  const list = GAME_ORDER.map((id) => stats.gameList.find((g) => g.id === id)!);
  const shown = list.filter((g) => filter === 'Tous' || GAME_META[g.id].tag === filter);
  const daily = list.find((g) => g.id === stats.dailyGame);
  const hero = daily ?? list.find((g) => g.unlocked && g.level < g.levels) ?? list[0];
  const quest = stats.quests.find((q) => q.id === 'games-3');

  return (
    <div className="games-page">
      <header className="games-head">
        <div>
          <p className="muted small">Apprendre en jouant</p>
          <h1 className="h-title">Jeux</h1>
        </div>
        <div className="chips games-filters" role="tablist">
          {FILTERS.map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      </header>

      <div className="games-layout">
        <motion.div className="games-main" variants={stagger.container} initial="hidden" animate="show">
          <motion.div variants={stagger.item}>
            <Link to={gamePath(hero.id)} className="games-hero">
              <div className="games-hero-text">
                {daily && (
                  <span className="pill daily-pill">
                    Défi du jour · ×2 XP · <Countdown />
                  </span>
                )}
                <h2>{GAME_META[hero.id].title}</h2>
                <p>{inline(GAME_META[hero.id].desc)}</p>
                <div className="hero-actions">
                  <span className="btn btn-white">{hero.level >= hero.levels ? 'Rejouer' : `Jouer le niveau ${hero.level + 1}`} →</span>
                  <span className="hero-meta">
                    {hero.level} / {hero.levels} réussis
                  </span>
                </div>
              </div>
              <span className="hero-orb" />
              <span className="games-hero-ring" aria-hidden />
              <MascotView className="games-hero-mascot" clip="Present" label="" />
            </Link>
          </motion.div>

          <motion.div className="games-cards" variants={stagger.item}>
            {shown.map((g) => (
              <GameCard key={g.id} info={g} />
            ))}
          </motion.div>
        </motion.div>

        <motion.aside className="games-side" variants={stagger.container} initial="hidden" animate="show">
          <motion.section className="card" variants={stagger.item}>
            <h3>Tes stats</h3>
            <div className="mini-stats">
              <div className="tint-mint">
                <strong>{stats.gameLevels}</strong>
                <small>niveaux réussis</small>
              </div>
              <div className="tint-blue">
                <strong>{stats.gameXp}</strong>
                <small>XP gagnés</small>
              </div>
              <div className="tint-peach">
                <strong>{list.filter((g) => g.level >= g.levels).length}</strong>
                <small>jeux terminés</small>
              </div>
              <div className="tint-lilac">
                <strong>
                  {list.filter((g) => g.unlocked).length} / {list.length}
                </strong>
                <small>jeux débloqués</small>
              </div>
            </div>
          </motion.section>
          {quest && (
            <motion.section className="card week-challenge" variants={stagger.item}>
              <p className="eyebrow">Défi de la semaine</p>
              <h3>{quest.title}</h3>
              <div className="segments">
                {Array.from({ length: quest.target }, (_, i) => (
                  <i key={i} className={i < quest.progress ? 'on' : ''} />
                ))}
              </div>
              <p className="muted small">
                {quest.claimed ? '✓ Réussi' : `${quest.progress} / ${quest.target}`} · récompense : {quest.xp} XP
              </p>
            </motion.section>
          )}
        </motion.aside>
      </div>
    </div>
  );
}

export function GameCard({ info }: { info: GameInfo }) {
  const m = GAME_META[info.id];
  const body = (
    <>
      <code>{m.code}</code>
      <strong>{m.title}</strong>
      <small className="tagline">{m.tagline}</small>
      {info.unlocked && <Progress value={info.level / info.levels} />}
      <small className="meta">{!info.unlocked ? `Débloqué au chapitre « ${info.chapter} »` : info.level >= info.levels ? 'Terminé ✓' : info.level ? `Niveau ${info.level} / ${info.levels}` : `Nouveau · ${info.levels} niveaux`}</small>
    </>
  );
  return info.unlocked ? (
    <Link to={gamePath(info.id)} className={`game-card tint-${m.tint}`}>
      {body}
    </Link>
  ) : (
    <div className={`game-card tint-${m.tint} locked`} aria-disabled>
      {body}
    </div>
  );
}

/** Temps restant avant minuit (fin du défi du jour). */
export function Countdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const pad = (x: number) => String(x).padStart(2, '0');
  return <span className="mono">{`${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`}</span>;
}
