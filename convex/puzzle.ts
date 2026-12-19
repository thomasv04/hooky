import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { currentUser, fail, reward } from './lib';
import { today } from '../server/game.ts';
import { MAX_TRIES, cleanGuess, puzzleView, puzzleXp, wordOf } from '../server/puzzle.ts';

const row = (ctx: Parameters<typeof currentUser>[0], user: string, day: string) =>
  ctx.db.query('puzzles').withIndex('by_user', (q) => q.eq('user', user).eq('day', day)).unique();

// shortcut: comme users.me, la date est figée au premier calcul de la requête ; elle se met à jour au prochain essai.
export const get = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    const t = today();
    const r = await row(ctx, user.key, t);
    return puzzleView(t, r?.guesses ?? [], r?.won ?? false);
  },
});

export const guess = mutation({
  args: { guess: v.string() },
  handler: async (ctx, args) => {
    const user = await currentUser(ctx);
    const t = today();
    const word = wordOf(t).word.toLowerCase();
    const g = cleanGuess(args.guess, word.length);
    if (!g) throw fail(400, `Un mot de ${word.length} lettres, sans espace ni accent.`);
    const r = await row(ctx, user.key, t);
    if (r && (r.won || r.guesses.length >= MAX_TRIES)) throw fail(409, 'Le jeu du jour est terminé : reviens demain !');
    const guesses = [...(r?.guesses ?? []), g];
    const won = g === word;
    const result = await reward(ctx, user, 'puzzle', async () => {
      if (r) await ctx.db.patch(r._id, { guesses, won });
      else await ctx.db.insert('puzzles', { user: user.key, day: t, guesses, won });
      return won ? puzzleXp(guesses.length) : 0;
    });
    return { ...result, puzzle: puzzleView(t, guesses, won) };
  },
});
