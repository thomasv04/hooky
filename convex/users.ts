import { v } from 'convex/values';
import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import { fail, freshStats, loadData, reward, userByKey } from './lib';
import { getStats } from '../server/game.ts';
import { CHAPTERS } from '../server/content.ts';

export const config = query({ args: {}, handler: async () => ({ gemini: !!process.env.GEMINI_API_KEY }) });

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const name = args.name.trim().slice(0, 40);
    if (!name) throw fail(400, 'name required');
    const id = await ctx.db.insert('users', { key: crypto.randomUUID(), name, profile: null, chatCount: 0 });
    return freshStats(ctx, (await ctx.db.get(id))!);
  },
});

// shortcut: la date du jour est figée au premier calcul de la requête ; après minuit, les stats se recalculent à la prochaine écriture.
export const me = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => getStats(await loadData(ctx, await userByKey(ctx, key))),
});

export const onboarding = mutation({
  args: { key: v.string(), levels: v.record(v.string(), v.number()), stack: v.array(v.string()) },
  handler: async (ctx, args) => {
    const user = await userByKey(ctx, args.key);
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

export const byKey = internalQuery({ args: { key: v.string() }, handler: (ctx, { key }) => userByKey(ctx, key) });

export const countChat = internalMutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const user = await userByKey(ctx, key);
    await ctx.db.patch(user._id, { chatCount: user.chatCount + 1 });
  },
});
