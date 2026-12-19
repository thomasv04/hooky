import { v } from 'convex/values';
import { mutation } from './_generated/server';
import { fail, loadData, reward, userByKey } from './lib';
import { GAMES, GAME_XP, getStats, type GameId } from '../server/game.ts';

export const level = mutation({
  args: { key: v.string(), id: v.string(), level: v.number() },
  handler: async (ctx, args) => {
    if (!(args.id in GAMES)) throw fail(404, 'jeu inconnu');
    const id = args.id as GameId;
    const level = args.level;
    if (!Number.isInteger(level) || level < 1 || level > GAMES[id].levels) throw fail(400, 'niveau invalide');
    const user = await userByKey(ctx, args.key);
    const stats = getStats(await loadData(ctx, user));
    const prev = stats.games[id] ?? 0;
    // On ne saute pas de niveau, et un jeu verrouillé ne rapporte rien.
    if (level > prev + 1 || !stats.gameList.find((g) => g.id === id)?.unlocked) throw fail(403, 'niveau verrouillé');
    return reward(ctx, user, `game:${id}:${level}`, async () => {
      if (level <= prev) return 0;
      const row = await ctx.db.query('games').withIndex('by_user', (q) => q.eq('user', user.key).eq('gameId', id)).unique();
      if (row) await ctx.db.patch(row._id, { level });
      else await ctx.db.insert('games', { user: user.key, gameId: id, level });
      return stats.dailyGame === id ? GAME_XP * 2 : GAME_XP;
    });
  },
});
