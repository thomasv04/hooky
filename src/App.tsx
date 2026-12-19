import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { useApp } from './store';
import { api } from './api';
import { Icon, type IconName } from './icons';
import { SettingsButton } from './components/Settings';
import { MascotView } from './three/Stage';
import Dashboard from './pages/Dashboard';
import Games from './pages/Games';

// Pages chargées à la demande : le premier écran reste léger.
// Elles sont ensuite préchargées au repos, pour qu'aucune navigation n'affiche de squelette.
const loaders: (() => Promise<unknown>)[] = [];
const page = <T extends ComponentType>(load: () => Promise<{ default: T }>) => (loaders.push(load), lazy(load));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const Login = lazy(() => import('./pages/Login'));
const Course = page(() => import('./pages/Course'));
const LessonPage = page(() => import('./pages/Lesson'));
const DailyQuiz = page(() => import('./pages/DailyQuiz'));
const FlexHook = page(() => import('./pages/FlexHook'));
const Badges = page(() => import('./pages/Badges'));
const StateSprout = page(() => import('./games/StateSprout'));
const EffectCleanup = page(() => import('./games/EffectCleanup'));
const PropsRelay = page(() => import('./games/PropsRelay'));
const LostKeys = page(() => import('./games/LostKeys'));
const GridHook = page(() => import('./games/GridHook'));
const SelectorHunt = page(() => import('./games/SelectorHunt'));
const EventLoop = page(() => import('./games/EventLoop'));
const ArrayChef = page(() => import('./games/ArrayChef'));
const RenderRadar = page(() => import('./games/RenderRadar'));
const DepsDetective = page(() => import('./games/DepsDetective'));
const Puzzle = page(() => import('./pages/Puzzle'));
const Profile = page(() => import('./pages/Profile'));
const Assistant = page(() => import('./pages/Assistant'));
const MascotLab = lazy(() => import('./pages/MascotLab'));

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/parcours', label: 'Parcours', icon: 'map' },
  { to: '/quiz', label: 'Quiz du jour', icon: 'quiz' },
  { to: '/jeu-du-jour', label: 'Jeu du jour', icon: 'puzzle' },
  { to: '/jeux', label: 'Jeux', icon: 'game' },
  { to: '/badges', label: 'Badges', icon: 'badge' },
  { to: '/hooky', label: 'Assistant', icon: 'spark' },
];

export default function App() {
  const { stats, ready } = useApp();
  const location = useLocation();

  if (!ready) return <div className="splash" />;
  if (import.meta.env.DEV && location.pathname === '/lab')
    return (
      <Suspense fallback={<div className="splash" />}>
        <MascotLab />
      </Suspense>
    );
  if (!stats)
    return (
      <Suspense fallback={<div className="splash" />}>
        <Login />
      </Suspense>
    );
  if (!stats.user.profile || location.pathname === '/test')
    return (
      <Suspense fallback={<div className="splash" />}>
        <Onboarding />
      </Suspense>
    );
  return <Shell />;
}

function Shell() {
  const location = useLocation();
  // Mise en page (barre latérale ou plein écran) de la page affichée : elle ne change
  // qu'une fois l'ancienne page sortie, sinon celle-ci saute pendant son fondu.
  const [shown, setShown] = useState(location.pathname);
  useEffect(() => {
    // Safari n'a pas requestIdleCallback : un délai suffit, après le premier rendu.
    const t = setTimeout(() => [api.course, ...loaders].forEach((load) => load().catch(() => {})), 1200);
    return () => clearTimeout(t);
  }, []);

  // Leçons, quiz et jeux : plein écran, sans navigation.
  const focus = /^\/(lecon|quiz|jeux\/|jeu-du-jour)/.test(shown);

  return (
    <div className={`shell ${focus ? 'focus' : ''}`}>
      {!focus && <Sidebar />}
      <main className="main">
        <AnimatePresence
          mode="wait"
          initial={false}
          onExitComplete={() => {
            setShown(location.pathname);
            window.scrollTo(0, 0);
          }}
        >
          <motion.div
            key={location.pathname}
            className="page"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, transition: { duration: 0.1, ease: 'easeIn' } }}
          >
            <Suspense fallback={<div className="skeleton page-skeleton" />}>
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/parcours" element={<Course />} />
                <Route path="/lecon/:id" element={<LessonPage />} />
                <Route path="/quiz" element={<DailyQuiz />} />
                <Route path="/jeux" element={<Games />} />
                <Route path="/jeux/flex-hook" element={<FlexHook />} />
                <Route path="/jeux/state-sprout" element={<StateSprout />} />
                <Route path="/jeux/effect-cleanup" element={<EffectCleanup />} />
                <Route path="/jeux/props-relay" element={<PropsRelay />} />
                <Route path="/jeux/lost-keys" element={<LostKeys />} />
                <Route path="/jeux/grid-hook" element={<GridHook />} />
                <Route path="/jeux/selector-hunt" element={<SelectorHunt />} />
                <Route path="/jeux/event-loop" element={<EventLoop />} />
                <Route path="/jeux/array-chef" element={<ArrayChef />} />
                <Route path="/jeux/render-radar" element={<RenderRadar />} />
                <Route path="/jeux/deps-detective" element={<DepsDetective />} />
                <Route path="/jeu-du-jour" element={<Puzzle />} />
                <Route path="/badges" element={<Badges />} />
                <Route path="/profil" element={<Profile />} />
                <Route path="/hooky" element={<Assistant />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      {!focus && <TabBar />}
    </div>
  );
}

function Sidebar() {
  const { stats } = useApp();
  const streak = stats?.streak ?? 0;
  const goal = streak < 7 ? 7 : Math.ceil((streak + 1) / 7) * 7;
  return (
    <aside className="sidebar">
      <div className="brand">
        <MascotView className="brand-mascot" />
        <span>Hooky</span>
      </div>
      <nav>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end className="side-link">
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="side-active" className="side-active" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <Icon name={n.icon} />
                <span>{n.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <SettingsButton variant="link" />
      <div className="streak-card">
        <strong>{streak > 0 ? `Série de ${streak} jour${streak > 1 ? 's' : ''}` : 'Lance ta série !'}</strong>
        <span>{streak > 0 ? `Encore ${goal - streak} jour${goal - streak > 1 ? 's' : ''} pour la prochaine étape.` : 'Gagne de l’XP aujourd’hui pour démarrer.'}</span>
        <div className="streak-dots">
          {Array.from({ length: 5 }, (_, i) => (
            <motion.i key={i} className={i < Math.min(5, Math.round((streak / goal) * 5)) ? 'on' : ''} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3 + i * 0.07 }} />
          ))}
        </div>
      </div>
    </aside>
  );
}

function TabBar() {
  const tabs: { to: string; label: string; icon: IconName }[] = [
    { to: '/', label: 'Accueil', icon: 'home' },
    { to: '/parcours', label: 'Parcours', icon: 'map' },
    { to: '/jeux', label: 'Jeux', icon: 'game' },
    { to: '/badges', label: 'Badges', icon: 'badge' },
  ];
  const link = (t: (typeof tabs)[number]) => (
    <NavLink key={t.to} to={t.to} end className="tab">
      {({ isActive }) => (
        <>
          <motion.span animate={{ y: isActive ? -2 : 0, scale: isActive ? 1.1 : 1 }} transition={{ type: 'spring', stiffness: 500, damping: 25 }}>
            <Icon name={t.icon} size={22} />
          </motion.span>
          <span>{t.label}</span>
        </>
      )}
    </NavLink>
  );
  return (
    <nav className="tabbar">
      {tabs.slice(0, 2).map(link)}
      <NavLink to="/hooky" className="tab-hooky" aria-label="Demander à Hooky">
        <motion.span whileTap={{ scale: 0.9 }} className="tab-hooky-btn">
          <Icon name="spark" size={24} />
        </motion.span>
      </NavLink>
      {tabs.slice(2).map(link)}
    </nav>
  );
}
