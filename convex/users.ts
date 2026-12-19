import { v } from 'convex/values';
import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import { components } from './_generated/api';
import { currentUser, fail, loadData, normEmail, reward } from './lib';
import { getStats } from '../server/game.ts';
import { CHAPTERS } from '../server/content.ts';

export const config = query({ args: {}, handler: async () => ({ gemini: !!process.env.GEMINI_API_KEY }) });

/** Écran de connexion : adresse invitée sans mot de passe ("new"), déjà inscrite ("existing") ou inconnue. */
export const lookup = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = normEmail(args.email);
    const user = await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', email)).unique();
    if (!user) return 'unknown' as const;
    return (await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username: email })) ? ('existing' as const) : ('new' as const);
  },
});

// shortcut: la date du jour est figée au premier calcul de la requête ; après minuit, les stats se recalculent à la prochaine écriture.
export const me = query({
  args: {},
  handler: async (ctx) => getStats(await loadData(ctx, await currentUser(ctx))),
});

export const onboarding = mutation({
  args: { levels: v.record(v.string(), v.number()), stack: v.array(v.string()) },
  handler: async (ctx, args) => {
    const user = await currentUser(ctx);
    const levels: Record<string, number> = {};
    for (const c of CHAPTERS) {
      const n = args.levels[c.id] ?? 0;
      levels[c.id] = Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0;
    }
    return reward(ctx, user, 'onboarding', async () => {
      await ctx.db.patch(user._id, { profile: { stack: args.stack.map(String).slice(0, 20), levels } });
      return user.profile ? 0 : 20;
    });
  },
});

// --- Pour les actions (Gemini) -----------------------------------------------------

export const current = internalQuery({ args: {}, handler: (ctx) => currentUser(ctx) });

export const countChat = internalMutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const user = (await ctx.db.query('users').withIndex('by_key', (q) => q.eq('key', key)).unique())!;
    await ctx.db.patch(user._id, { chatCount: user.chatCount + 1 });
  },
});

// --- Comptes -------------------------------------------------------------------------

/** Appelée par Convex Auth à la création d'un mot de passe : le compte est relié aux données par l'adresse e-mail. */
export const createAccount = internalMutation({
  args: { method: v.object({ name: v.literal('usernamePassword'), profile: v.object({}) }) },
  returns: v.id('accounts'),
  handler: (ctx) => ctx.db.insert('accounts', {}),
});

/** Admin : npx convex run users:invite '{"name":"Adeline","email":"adeline@exemple.fr"}'. Donne l'adresse à l'utilisatrice de ce prénom, ou crée son compte. */
export const invite = internalMutation({
  args: { name: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    const email = normEmail(args.email);
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw fail(400, 'adresse invalide');
    const taken = await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', email)).unique();
    const named = (await ctx.db.query('users').collect()).filter((u) => u.name === args.name.trim());
    if (named.length > 1) throw fail(409, `plusieurs comptes s'appellent ${args.name}`);
    if (taken && taken._id !== named[0]?._id) throw fail(409, `adresse déjà donnée à ${taken.name}`);
    if (named[0]) await ctx.db.patch(named[0]._id, { email });
    else await ctx.db.insert('users', { key: crypto.randomUUID(), email, name: args.name.trim().slice(0, 40), profile: null, chatCount: 0 });
    return named[0] ? `${args.name} : adresse mise à jour` : `${args.name} : compte créé`;
  },
});

/** Admin, mot de passe oublié : npx convex run users:resetPassword '{"email":"adeline@exemple.fr"}'. À sa prochaine visite, elle en crée un nouveau ; ses données restent. */
export const resetPassword = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const account = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username: normEmail(args.email) });
    if (!account) return 'aucun mot de passe pour cette adresse';
    await ctx.runMutation(components.authUsername.public.deleteUsername, { userId: account });
    return 'mot de passe effacé';
  },
});

/** Admin, repartir de zéro : npx convex run users:resetProgress '{"email":"adeline@exemple.fr"}'. Efface XP, leçons, jeux, quiz, badges et test de niveau ; le compte et le mot de passe restent. Définitif. */
export const resetProgress = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db.query('users').withIndex('by_email', (q) => q.eq('email', normEmail(args.email))).unique();
    if (!user) throw fail(404, 'adresse inconnue');
    let rows = 0;
    for (const table of ['xpEvents', 'lessonsDone', 'dailyQuiz', 'games', 'adaptedLessons', 'mistakes', 'badgeDates', 'questClaims', 'puzzles'] as const)
      for (const row of await ctx.db.query(table).withIndex('by_user', (q) => q.eq('user', user.key)).collect()) {
        await ctx.db.delete(row._id);
        rows++;
      }
    await ctx.db.patch(user._id, { profile: null, chatCount: 0 });
    return `${user.name} : progression remise à zéro (${rows} lignes effacées)`;
  },
});
