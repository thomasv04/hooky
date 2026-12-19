import { CHAPTERS, FLEX_HOOK_LEVELS, QUIZ_POOL, type QuizQuestion } from './content.ts';
import { MAX_TRIES } from './puzzle.ts';

export const XP_PER_LEVEL = 250;
export const DAILY_GOAL = 50;
const GOAL_BONUS = 20;

const RANKS = ['Stagiaire jQuery', 'Apprentie JSX', 'Dompteuse de props', 'Chasseuse d’effets', 'Hookeuse', 'Architecte de composants', 'Reine des Actions', 'Server Hero', 'Légende React'];
export const rankTitle = (level: number) => RANKS[Math.min(Math.max(level, 1), RANKS.length) - 1];

// Quêtes de la semaine (lundi → dimanche), XP versé automatiquement une fois atteintes.
const QUESTS = [
  { id: 'lessons-3', title: 'Termine 3 leçons', target: 3, xp: 60 },
  { id: 'quiz-3', title: 'Fais 3 quiz du jour', target: 3, xp: 40 },
  { id: 'goal-4', title: 'Atteins ton objectif 4 jours', target: 4, xp: 60 },
  { id: 'games-3', title: 'Réussis 3 niveaux de mini-jeux', target: 3, xp: 50 },
] as const;

/** Mini-jeux : nombre de niveaux et chapitre qui les débloque (aucun = ouvert d'emblée). */
export const GAMES = {
  'flex-hook': { levels: FLEX_HOOK_LEVELS, chapter: null },
  'grid-hook': { levels: 12, chapter: null },
  'state-sprout': { levels: 10, chapter: null },
  'lost-keys': { levels: 6, chapter: 'jsx' },
  'props-relay': { levels: 10, chapter: 'props' },
  'effect-cleanup': { levels: 8, chapter: 'effects' },
  'selector-hunt': { levels: 12, chapter: null },
  'event-loop': { levels: 8, chapter: null },
  'array-chef': { levels: 8, chapter: null },
  'render-radar': { levels: 8, chapter: 'props' },
  'deps-detective': { levels: 8, chapter: 'effects' },
} as const satisfies Record<string, { levels: number; chapter: string | null }>;
export type GameId = keyof typeof GAMES;
export const GAME_XP = 15;
const isGameSource = (source: string) => source === 'flex-hook' || source.startsWith('game:');

/** Note maximale d'une leçon : une par quiz et par code à trous. */
export const maxScore = (steps: { type: string }[]) => steps.filter((s) => s.type === 'quiz' || s.type === 'fill').length;

/** Date du jour (YYYY-MM-DD) dans le fuseau de l'app. */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: process.env.APP_TZ ?? 'Europe/Paris' }).format(now);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Série de jours consécutifs avec de l'XP, qui finit aujourd'hui ou hier. */
export function streakFrom(daysDesc: string[], todayStr: string): number {
  if (!daysDesc.length) return 0;
  let cursor = daysDesc[0] === todayStr ? todayStr : addDays(todayStr, -1);
  let streak = 0;
  for (const d of daysDesc) {
    if (d !== cursor) break;
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export type Profile = { stack: string[]; levels: Record<string, number> };

/** Tout ce qu'on sait d'une utilisatrice : les stats en sont entièrement déduites (calcul pur, sans base). */
export type UserData = {
  user: { id: string; name: string; profile: Profile | null; chatCount: number };
  xp: { day: string; amount: number; source: string }[];
  lessons: { lessonId: string; score: number }[];
  games: { gameId: string; level: number }[];
  quizzes: { day: string; questionIds: string[]; answers: number[] }[];
  mistakes: { questionId: string; since: string; due: string; fixed: boolean }[];
  badgeDates: { badgeId: string; day: string }[];
  claims: { week: string; questId: string }[];
  /** Jeu du jour : essais du mot à deviner, un par jour. */
  puzzles: { day: string; guesses: string[]; won: boolean }[];
};

const BADGES = [
  { id: 'first-step', title: 'Premiers pas', icon: '👋', hint: 'Finir l’onboarding' },
  { id: 'adieu-jquery', title: 'Adieu $()', icon: '</>', hint: 'Finir « Du $(fn) à useEffect »' },
  { id: 'jsx', title: 'JSX zen', icon: '{ }', hint: 'Valider le chapitre JSX' },
  { id: 'hook-master', title: 'Hook master', icon: 'use()', hint: 'Valider le chapitre useEffect' },
  { id: 'server-hero', title: 'Server Hero', icon: '⚡', hint: 'Valider le chapitre Server Components' },
  { id: 'week', title: 'Semaine pleine', icon: '7', hint: '7 jours de suite' },
  { id: 'quiz-5', title: 'Quiz addict', icon: '?', hint: '5 quiz du jour terminés' },
  { id: 'flex-rookie', title: 'Flex rookie', icon: '↔', hint: 'Niveau 6 de Flex Hook' },
  { id: 'flexpert', title: 'Flexpert', icon: '★', hint: 'Finir Flex Hook' },
  { id: 'curious', title: 'Curieuse', icon: '💬', hint: '10 questions à Hooky' },
  { id: 'xp-1000', title: 'Mille XP', icon: '1k', hint: 'Atteindre 1 000 XP' },
  { id: 'graduate', title: 'Diplômée React', icon: '🎓', hint: 'Valider tout le parcours' },
  { id: 'hooks-pro', title: 'Crochet d’or', icon: 'useRef', hint: 'Valider le chapitre Hooks utiles' },
  { id: 'perfect-5', title: 'Sans faute', icon: '100', hint: '5 leçons sans aucune erreur' },
  { id: 'goal-7', title: 'Régulière', icon: '◎', hint: 'Atteindre l’objectif du jour 7 fois' },
  { id: 'quest-week', title: 'Aventurière', icon: '⚑', hint: 'Toutes les quêtes d’une semaine' },
  { id: 'reviewer', title: 'Rattrapage', icon: '↺', hint: 'Corriger 5 erreurs en révision' },
  { id: 'context-pro', title: 'Sans prop drilling', icon: 'ctx', hint: 'Valider le chapitre Context' },
  { id: 'sprout', title: 'Main verte', icon: 'useState', hint: 'Finir State Sprout' },
  { id: 'cleanup-crew', title: 'Clean-up crew', icon: '()=>', hint: 'Finir Effect Cleanup' },
  { id: 'relay', title: 'Relayeuse', icon: '<P/>', hint: 'Finir Props Relay' },
  { id: 'keys', title: 'Gardienne des clés', icon: 'key', hint: 'Finir Les clés perdues' },
  { id: 'grid', title: 'Gridmaster', icon: 'grid', hint: 'Finir Grid Hook' },
  { id: 'gamer', title: 'Joueuse', icon: '30', hint: 'Réussir 30 niveaux de mini-jeux' },
  { id: 'selector', title: 'Sniper CSS', icon: '#id', hint: 'Finir Sélecteur' },
  { id: 'event-loop', title: 'Maîtresse du temps', icon: '⏱', hint: 'Finir Event Loop' },
  { id: 'chef', title: 'Cheffe des tableaux', icon: '[ ]', hint: 'Finir Array Chef' },
  { id: 'radar', title: 'Radar à rendus', icon: '◉', hint: 'Finir Render Radar' },
  { id: 'deps', title: 'Détective', icon: '[…]', hint: 'Finir Deps Detective' },
  { id: 'puzzle-7', title: 'Devineresse', icon: 'Aa', hint: 'Gagner 7 jeux du jour' },
  { id: 'typescript', title: 'Typée', icon: 'TS', hint: 'Valider le chapitre TypeScript' },
  { id: 'router', title: 'Navigatrice', icon: '/:id', hint: 'Valider le chapitre Routing' },
  { id: 'testing', title: 'Testeuse', icon: '✓', hint: 'Valider le chapitre Tests' },
  { id: 'gamer-80', title: 'Pro gameuse', icon: '80', hint: 'Réussir 80 niveaux de mini-jeux' },
] as const;

export function getStats(d: UserData, t = today()) {
  const { user } = d;
  const userId = user.id;
  // Semaine en cours, du lundi au dimanche.
  const dow = (new Date(`${t}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(t, -dow);

  const sum = (rows: { amount: number }[]) => rows.reduce((n, r) => n + r.amount, 0);
  const xp = sum(d.xp);
  const dayRows = [...new Set(d.xp.map((r) => r.day))].sort().reverse().map((day) => ({ day }));
  const weekXp = d.xp.filter((r) => r.day >= monday);
  const weekRows = [...new Set(weekXp.map((r) => r.day))].map((day) => ({ day, xp: sum(weekXp.filter((r) => r.day === day)) }));
  const doneRows = d.lessons.map((r) => ({ lesson_id: r.lessonId, score: r.score }));
  const gameRows = d.games.map((r) => ({ game_id: r.gameId, level: r.level }));
  const quizzes = d.quizzes;
  const goalDays = d.xp.filter((r) => r.source === 'goal').length;
  const fixedMistakes = d.mistakes.filter((m) => m.fixed).length;
  const perWeek = new Map<string, number>();
  for (const c of d.claims) perWeek.set(c.week, (perWeek.get(c.week) ?? 0) + 1);
  const fullWeeks = [...perWeek.values()].filter((n) => n >= QUESTS.length).length;
  const claimedRows = d.claims.filter((c) => c.week === monday).map((c) => ({ quest_id: c.questId }));
  const lessonsWeek = new Set(weekXp.filter((r) => r.source.startsWith('lesson:')).map((r) => r.source)).size;
  const goalWeek = weekXp.filter((r) => r.source === 'goal').length;
  const gamesWeek = weekXp.filter((r) => isGameSource(r.source)).length;
  const goalToday = d.xp.filter((r) => r.day === t && r.source === 'goal').length;
  const reviewDue = d.mistakes.filter((m) => !m.fixed && m.due <= t).length;
  const gameXp = sum(d.xp.filter((r) => isGameSource(r.source)));
  const streak = streakFrom(dayRows.map((r) => r.day), t);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    return { day, xp: weekRows.find((r) => r.day === day)?.xp ?? 0, future: day > t, today: day === t };
  });

  const done = Object.fromEntries(doneRows.map((r) => [r.lesson_id, r.score]));
  const acquired = CHAPTERS.filter((c) => (user.profile?.levels[c.id] ?? 0) >= 2).map((c) => c.id);
  const chapterDone = (id: string) => {
    const c = CHAPTERS.find((c) => c.id === id)!;
    return c.lessons.every((l) => l.id in done);
  };
  const chapterLessons = (id: string) => CHAPTERS.find((c) => c.id === id)!.lessons.filter((l) => l.id in done).length;
  const chapterSize = (id: string) => CHAPTERS.find((c) => c.id === id)!.lessons.length;

  const games: Record<string, number> = Object.fromEntries(gameRows.map((r) => [r.game_id, r.level]));
  const quizDone = (q: { questionIds: string[]; answers: number[] }) => q.answers.length >= q.questionIds.length;
  const quizzesDone = quizzes.filter(quizDone).length;
  const todayQuiz = quizzes.find((q) => q.day === t);

  const perfect = CHAPTERS.flatMap((c) => c.lessons).filter((l) => l.id in done && done[l.id] >= maxScore(l.steps)).length;

  const claimed = new Set(claimedRows.map((r) => r.quest_id));
  const questValue: Record<(typeof QUESTS)[number]['id'], number> = {
    'lessons-3': lessonsWeek,
    'quiz-3': quizzes.filter((q) => q.day >= monday && quizDone(q)).length,
    'goal-4': goalWeek,
    'games-3': gamesWeek,
  };
  const gameIds = Object.keys(GAMES) as GameId[];
  const unlocked = (id: GameId) => {
    const ch = GAMES[id].chapter;
    return !ch || acquired.includes(ch) || chapterLessons(ch) > 0;
  };
  // Défi du jour : un jeu ouvert et pas fini, tiré au sort de façon stable pour la journée.
  const open = gameIds.filter((id) => unlocked(id) && (games[id] ?? 0) < GAMES[id].levels);
  const dailyGame = open.length ? open[Math.floor(seeded(`${userId}:${t}:game`)() * open.length)] : null;
  const gameLevels = gameIds.reduce((s, id) => s + (games[id] ?? 0), 0);
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const todayXp = week.find((d) => d.today)?.xp ?? 0;
  const puzzleToday = d.puzzles.find((p) => p.day === t);
  const puzzleWins = d.puzzles.filter((p) => p.won).map((p) => p.day).sort().reverse();
  const puzzle = {
    done: !!puzzleToday && (puzzleToday.won || puzzleToday.guesses.length >= MAX_TRIES),
    won: !!puzzleToday?.won,
    wins: puzzleWins.length,
    streak: streakFrom(puzzleWins, t),
  };
  // Chapitres ajoutés après coup : absents tant que le contenu n'existe pas.
  const chapterDoneIf = (id: string) => CHAPTERS.some((c) => c.id === id) && chapterDone(id);
  const chIf = (id: string) => (CHAPTERS.some((c) => c.id === id) ? ch(id) : [0, 1]);

  const earned: Record<string, boolean> = {
    'first-step': !!user.profile,
    'adieu-jquery': 'effects-2' in done,
    jsx: chapterDone('jsx'),
    'hook-master': chapterDone('effects'),
    'server-hero': chapterDone('rsc'),
    week: streak >= 7,
    'quiz-5': quizzesDone >= 5,
    'flex-rookie': (games['flex-hook'] ?? 0) >= 6,
    flexpert: (games['flex-hook'] ?? 0) >= FLEX_HOOK_LEVELS,
    curious: user.chatCount >= 10,
    'xp-1000': xp >= 1000,
    graduate: CHAPTERS.every((c) => chapterDone(c.id)),
    'hooks-pro': chapterDone('hooks'),
    'perfect-5': perfect >= 5,
    'goal-7': goalDays >= 7,
    'quest-week': fullWeeks > 0,
    reviewer: fixedMistakes >= 5,
    'context-pro': chapterDone('context'),
    sprout: (games['state-sprout'] ?? 0) >= GAMES['state-sprout'].levels,
    'cleanup-crew': (games['effect-cleanup'] ?? 0) >= GAMES['effect-cleanup'].levels,
    relay: (games['props-relay'] ?? 0) >= GAMES['props-relay'].levels,
    keys: (games['lost-keys'] ?? 0) >= GAMES['lost-keys'].levels,
    grid: (games['grid-hook'] ?? 0) >= GAMES['grid-hook'].levels,
    gamer: gameLevels >= 30,
    selector: (games['selector-hunt'] ?? 0) >= GAMES['selector-hunt'].levels,
    'event-loop': (games['event-loop'] ?? 0) >= GAMES['event-loop'].levels,
    chef: (games['array-chef'] ?? 0) >= GAMES['array-chef'].levels,
    radar: (games['render-radar'] ?? 0) >= GAMES['render-radar'].levels,
    deps: (games['deps-detective'] ?? 0) >= GAMES['deps-detective'].levels,
    'puzzle-7': puzzle.wins >= 7,
    typescript: chapterDoneIf('typescript'),
    router: chapterDoneIf('router'),
    testing: chapterDoneIf('testing'),
    'gamer-80': gameLevels >= 80,
  };
  // Progression vers chaque badge, pour la page Badges.
  const g = (id: GameId, of: number = GAMES[id].levels) => [games[id] ?? 0, of];
  const ch = (id: string) => [chapterLessons(id), chapterSize(id)];
  const progress: Record<string, number[]> = {
    'first-step': [user.profile ? 1 : 0, 1],
    'adieu-jquery': ['effects-2' in done ? 1 : 0, 1],
    jsx: ch('jsx'),
    'hook-master': ch('effects'),
    'server-hero': ch('rsc'),
    week: [streak, 7],
    'quiz-5': [quizzesDone, 5],
    'flex-rookie': g('flex-hook', 6),
    flexpert: g('flex-hook'),
    curious: [user.chatCount, 10],
    'xp-1000': [xp, 1000],
    graduate: [CHAPTERS.filter((c) => chapterDone(c.id)).length, CHAPTERS.length],
    'hooks-pro': ch('hooks'),
    'perfect-5': [perfect, 5],
    'goal-7': [goalDays, 7],
    'quest-week': [claimed.size, QUESTS.length],
    reviewer: [fixedMistakes, 5],
    'context-pro': ch('context'),
    sprout: g('state-sprout'),
    'cleanup-crew': g('effect-cleanup'),
    relay: g('props-relay'),
    keys: g('lost-keys'),
    grid: g('grid-hook'),
    gamer: [gameLevels, 30],
    selector: g('selector-hunt'),
    'event-loop': g('event-loop'),
    chef: g('array-chef'),
    radar: g('render-radar'),
    deps: g('deps-detective'),
    'puzzle-7': [puzzle.wins, 7],
    typescript: chIf('typescript'),
    router: chIf('router'),
    testing: chIf('testing'),
    'gamer-80': [gameLevels, 80],
  };
  // La date d'obtention est celle où on voit le badge acquis pour la première fois (enregistrée par les mutations).
  const dates: Record<string, string> = Object.fromEntries(d.badgeDates.map((r) => [r.badgeId, r.day]));
  // Un badge obtenu le reste, même si un chapitre ou un jeu gagne du contenu ensuite.
  for (const id of Object.keys(earned)) earned[id] ||= id in dates;
  for (const id of Object.keys(earned)) if (earned[id]) dates[id] ??= t;

  return {
    user: { id: user.id, name: user.name, profile: user.profile },
    xp,
    level,
    rank: rankTitle(level),
    nextRank: rankTitle(level + 1),
    levelXp: xp % XP_PER_LEVEL,
    xpPerLevel: XP_PER_LEVEL,
    streak,
    week,
    weekXp: week.reduce((s, d) => s + d.xp, 0),
    todayXp,
    goal: { target: DAILY_GOAL, done: goalToday > 0 },
    quests: QUESTS.map((q) => ({ ...q, progress: Math.min(q.target, questValue[q.id]), claimed: claimed.has(q.id) })),
    reviewDue,
    lessonsDone: done,
    acquired,
    games,
    gameList: gameIds.map((id) => ({ id, level: games[id] ?? 0, levels: GAMES[id].levels, chapter: CHAPTERS.find((c) => c.id === GAMES[id].chapter)?.title ?? null, unlocked: unlocked(id) })),
    dailyGame,
    puzzle,
    gameLevels,
    gameXp,
    dailyQuizDone: todayQuiz ? quizDone(todayQuiz) : false,
    badges: BADGES.map((b) => ({ ...b, earned: earned[b.id], since: dates[b.id] ?? null, progress: Math.min(progress[b.id][0], progress[b.id][1]), target: progress[b.id][1] })),
  };
}

export type Stats = ReturnType<typeof getStats>;

/** Générateur pseudo-aléatoire déterministe : même quiz toute la journée. */
function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** 3 questions : d'abord jusqu'à 2 erreurs à revoir, puis les chapitres déjà vus. */
export function pickDailyQuestions(userId: string, day: string, seen: Set<string>, due: string[] = []): QuizQuestion[] {
  const rand = seeded(userId + day);
  const shuffle = <T,>(arr: T[]) => arr.map((v) => [rand(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const review = due.map((id) => QUIZ_POOL.find((q) => q.id === id)).filter((q): q is QuizQuestion => !!q).slice(0, 2);
  const rest = QUIZ_POOL.filter((q) => !review.includes(q));
  const known = shuffle(rest.filter((q) => q.chapter === null || seen.has(q.chapter)));
  const others = shuffle(rest.filter((q) => !known.includes(q)));
  return [...review, ...known, ...others].slice(0, 3);
}

// --- Révision des erreurs -------------------------------------------------------

export const dueMistakes = (d: UserData, day: string) =>
  d.mistakes.filter((m) => !m.fixed && m.due <= day).sort((a, b) => a.due.localeCompare(b.due)).map((m) => m.questionId);

/** Erreurs enregistrées avant `day` : leurs questions sont marquées « Révision » dans le quiz du jour. */
export const reviewIds = (d: UserData, day: string) => new Set(d.mistakes.filter((m) => m.since < day).map((m) => m.questionId));

// --- Bonus : objectif du jour et quêtes ----------------------------------------------

/** Bonus débloqués par le dernier gain d'XP : écritures à faire, et libellés pour les toasts. */
export function pendingBonuses(d: UserData, t = today()) {
  const data = { ...d, xp: [...d.xp], claims: [...d.claims] };
  const xp: UserData['xp'] = [];
  const claims: UserData['claims'] = [];
  const bonuses: { label: string; xp: number }[] = [];
  let s = getStats(data, t);
  if (!s.goal.done && s.todayXp >= DAILY_GOAL) {
    xp.push({ day: t, amount: GOAL_BONUS, source: 'goal' });
    bonuses.push({ label: 'Objectif du jour', xp: GOAL_BONUS });
    data.xp.push(xp[0]);
    s = getStats(data, t);
  }
  const monday = s.week[0].day;
  for (const q of s.quests) {
    if (q.claimed || q.progress < q.target) continue;
    claims.push({ week: monday, questId: q.id });
    xp.push({ day: t, amount: q.xp, source: `quest:${q.id}` });
    bonuses.push({ label: `Quête : ${q.title}`, xp: q.xp });
  }
  return { xp, claims, bonuses };
}
