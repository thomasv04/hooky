import { ConvexError } from 'convex/values';
import type { MutationCtx, QueryCtx } from './_generated/server';
import type { Doc } from './_generated/dataModel';
import { components } from './_generated/api';
import { getAuthUserId } from '@convex-dev/auth/server';
import { addDays, getStats, pendingBonuses, today, type UserData } from '../server/game.ts';

/** Erreur lisible côté front : `status` reprend les codes HTTP de l'ancienne API. */
export const fail = (status: number, message: string) => new ConvexError({ status, message });

export const normEmail = (email: string) => email.trim().toLowerCase();

/** Utilisatrice connectée : compte Convex Auth → son identifiant (l'adresse e-mail) → la ligne `users` invitée avec cette adresse. */
export async function currentUser(ctx: QueryCtx) {
  const account = await getAuthUserId<'accounts'>(ctx);
  const email = account && (await ctx.runQuery(components.authUsername.public.getUsername, { userId: account }));
  const user = email && (await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', email)).unique());
  if (!user) throw fail(401, 'not signed in');
  return user;
}

/** Toutes les lignes d'une utilisatrice : peu de données, les stats sont calculées en mémoire. */
export async function loadData(ctx: QueryCtx, user: Doc<'users'>): Promise<UserData> {
  const k = user.key;
  const [xp, lessons, games, quizzes, mistakes, badgeDates, claims, puzzles] = await Promise.all([
    ctx.db.query('xpEvents').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('lessonsDone').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('games').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('dailyQuiz').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('mistakes').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('badgeDates').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('questClaims').withIndex('by_user', (q) => q.eq('user', k)).collect(),
    ctx.db.query('puzzles').withIndex('by_user', (q) => q.eq('user', k)).collect(),
  ]);
  return { user: { id: k, name: user.name, profile: user.profile, chatCount: user.chatCount }, xp, lessons, games, quizzes, mistakes, badgeDates, claims, puzzles };
}

/** Stats à jour, en enregistrant la date des badges obtenus à l'instant. */
export async function freshStats(ctx: MutationCtx, user: Doc<'users'>, t = today()) {
  const data = await loadData(ctx, (await ctx.db.get(user._id))!);
  const stats = getStats(data, t);
  const known = new Set(data.badgeDates.map((b) => b.badgeId));
  for (const b of stats.badges) if (b.earned && !known.has(b.id)) await ctx.db.insert('badgeDates', { user: user.key, badgeId: b.id, day: t });
  return stats;
}

/** Applique une récompense (+ objectif du jour et quêtes débloqués) et renvoie les stats et les badges gagnés à l'instant. */
export async function reward(ctx: MutationCtx, user: Doc<'users'>, source: string, mutate: () => Promise<number>) {
  const t = today();
  const before = new Set(getStats(await loadData(ctx, user), t).badges.filter((b) => b.earned).map((b) => b.id));
  const amount = await mutate();
  if (amount > 0) await ctx.db.insert('xpEvents', { user: user.key, day: t, amount, source });
  const bonus = pendingBonuses(await loadData(ctx, (await ctx.db.get(user._id))!), t);
  for (const e of bonus.xp) await ctx.db.insert('xpEvents', { user: user.key, ...e });
  for (const c of bonus.claims) await ctx.db.insert('questClaims', { user: user.key, ...c });
  const stats = await freshStats(ctx, user, t);
  return { xpGained: amount, bonuses: bonus.bonuses, stats, newBadges: stats.badges.filter((b) => b.earned && !before.has(b.id)) };
}

/** Erreur à revoir dans le quiz du jour, à partir de `inDays` jours. */
export async function recordMistake(ctx: MutationCtx, user: string, questionId: string, inDays: number) {
  const t = today();
  const row = await ctx.db.query('mistakes').withIndex('by_user', (q) => q.eq('user', user).eq('questionId', questionId)).unique();
  if (row) await ctx.db.patch(row._id, { due: addDays(t, inDays), fixed: false });
  else await ctx.db.insert('mistakes', { user, questionId, since: t, due: addDays(t, inDays), fixed: false });
}

export async function fixMistake(ctx: MutationCtx, user: string, questionId: string) {
  const row = await ctx.db.query('mistakes').withIndex('by_user', (q) => q.eq('user', user).eq('questionId', questionId)).unique();
  if (row && !row.fixed) await ctx.db.patch(row._id, { fixed: true });
}
