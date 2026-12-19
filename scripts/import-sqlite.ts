// Copie l'ancienne base SQLite (data/hooky.db) dans le déploiement Convex courant (celui de `npx convex dev`).
// Remplace le contenu des tables Convex : à lancer une seule fois, au moment de la bascule.
//   npm run import-data            → déploiement de dev
//   npm run import-data -- --prod  → déploiement de production
import { DatabaseSync } from 'node:sqlite';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const db = new DatabaseSync(process.env.DB_PATH ?? 'data/hooky.db', { readOnly: true });
const rows = (sql: string) => db.prepare(sql).all() as Record<string, any>[];

const tables: Record<string, Record<string, unknown>[]> = {
  users: rows('SELECT * FROM users').map((r) => ({ key: r.id, name: r.name, profile: r.profile ? JSON.parse(r.profile) : null, chatCount: r.chat_count })),
  xpEvents: rows('SELECT * FROM xp_events').map((r) => ({ user: r.user_id, day: r.day, amount: r.amount, source: r.source })),
  lessonsDone: rows('SELECT * FROM lessons_done').map((r) => ({ user: r.user_id, lessonId: r.lesson_id, score: r.score })),
  dailyQuiz: rows('SELECT * FROM daily_quiz').map((r) => ({ user: r.user_id, day: r.day, questionIds: JSON.parse(r.question_ids), answers: JSON.parse(r.answers) })),
  games: rows('SELECT * FROM games').map((r) => ({ user: r.user_id, gameId: r.game_id, level: r.level })),
  adaptedLessons: rows('SELECT * FROM adapted_lessons').map((r) => ({ user: r.user_id, lessonId: r.lesson_id, steps: JSON.parse(r.content) })),
  mistakes: rows('SELECT * FROM mistakes').map((r) => ({ user: r.user_id, questionId: r.question_id, since: r.since, due: r.due, fixed: !!r.fixed })),
  badgeDates: rows('SELECT * FROM badge_dates').map((r) => ({ user: r.user_id, badgeId: r.badge_id, day: r.day })),
  questClaims: rows('SELECT * FROM quest_claims').map((r) => ({ user: r.user_id, week: r.week, questId: r.quest_id })),
};

const dir = 'data/convex-import';
mkdirSync(dir, { recursive: true });
const prod = process.argv.includes('--prod') ? ' --prod' : '';
for (const [table, docs] of Object.entries(tables)) {
  const file = `${dir}/${table}.jsonl`;
  writeFileSync(file, docs.map((d) => JSON.stringify(d)).join('\n') + '\n');
  console.log(`${table} : ${docs.length}`);
  // Arguments fixes (noms de tables et de fichiers du script) : pas d'injection possible.
  if (docs.length) execSync(`npx convex import --table ${table} ${file} --replace -y${prod}`, { stdio: 'inherit' });
}
