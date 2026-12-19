import { v } from 'convex/values';
import { action, internalMutation, mutation, query } from './_generated/server';
import { internal } from './_generated/api';
import { fail, fixMistake, loadData, recordMistake, reward, userByKey } from './lib';
import { maxScore } from '../server/game.ts';
import { CHAPTERS, LESSONS } from '../server/content.ts';
import { geminiEnabled, generateJson } from '../server/gemini.ts';
import { mergeAdapted } from '../server/adapt.ts';
import { describeProfile } from '../server/profile.ts';

const lessonOr404 = (id: string) => LESSONS.get(id) ?? (() => { throw fail(404, 'not found'); })();

export const course = query({
  args: {},
  handler: () =>
    CHAPTERS.map((c) => ({
      id: c.id,
      title: c.title,
      subtitle: c.subtitle,
      color: c.color,
      lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes })),
    })),
});

export const get = query({
  args: { key: v.string(), id: v.string() },
  handler: async (ctx, { key, id }) => {
    const lesson = lessonOr404(id);
    await userByKey(ctx, key);
    const adapted = await ctx.db.query('adaptedLessons').withIndex('by_user', (q) => q.eq('user', key).eq('lessonId', id)).unique();
    return { lesson, adapted: adapted?.steps ?? null };
  },
});

export const complete = mutation({
  args: { key: v.string(), id: v.string(), score: v.number(), wrong: v.array(v.number()) },
  handler: async (ctx, args) => {
    const lesson = lessonOr404(args.id);
    const user = await userByKey(ctx, args.key);
    const score = Math.max(0, Math.min(maxScore(lesson.steps), Math.floor(args.score) || 0));
    // Index des quiz ratés : reposés dès demain dans le quiz du jour. Les quiz réussis corrigent une ancienne erreur.
    const wrong = new Set(args.wrong);
    const prev = (await loadData(ctx, user)).lessons.find((l) => l.lessonId === lesson.id);
    return reward(ctx, user, `lesson:${lesson.id}`, async () => {
      if (!prev) await ctx.db.insert('lessonsDone', { user: user.key, lessonId: lesson.id, score });
      else if (score > prev.score) {
        const row = await ctx.db.query('lessonsDone').withIndex('by_user', (q) => q.eq('user', user.key).eq('lessonId', lesson.id)).unique();
        await ctx.db.patch(row!._id, { score });
      }
      for (const [i, s] of lesson.steps.entries()) {
        if (s.type !== 'quiz') continue;
        if (wrong.has(i)) await recordMistake(ctx, user.key, `${lesson.id}#${i}`, 1);
        else await fixMistake(ctx, user.key, `${lesson.id}#${i}`);
      }
      // XP : 50 la première fois + 10 par bonne réponse, puis seulement les points de score en plus.
      return prev ? Math.max(0, score - prev.score) * 10 : 50 + score * 10;
    });
  },
});

// --- Gemini : adapter une leçon au profil ----------------------------------

export const adapt = action({
  args: { key: v.string(), id: v.string() },
  handler: async (ctx, { key, id }) => {
    const lesson = lessonOr404(id);
    const user = await ctx.runQuery(internal.users.byKey, { key });
    if (!geminiEnabled()) throw fail(503, 'GEMINI_API_KEY manquante dans Convex (npx convex env set GEMINI_API_KEY …)');
    let steps;
    try {
      const proposal = await generateJson(
        `Tu es Hooky, mentor React bienveillant. Tu réécris des leçons pour une apprenante précise. ${describeProfile(user)}`,
        `Voici une leçon au format JSON. Réécris UNIQUEMENT les champs texte (title, body, caption, items, explain) pour coller à son profil :
- appuie-toi sur ce qu'elle connaît (Twig, jQuery, Symfony, React 17-18) avec des analogies concrètes ;
- saute ce qu'elle maîtrise déjà, insiste sur ce qui a changé depuis React 18 ;
- reste concise, en français, tutoiement, même ton ; garde **gras** et \`code\` en markdown inline.
Renvoie {"steps": [...]} avec EXACTEMENT ${lesson.steps.length} étapes, dans le même ordre et du même type. N'écris pas de code.

${JSON.stringify(lesson.steps)}`,
      );
      steps = mergeAdapted(lesson.steps, proposal);
    } catch (e) {
      console.error(e);
      throw fail(502, 'Gemini n’a pas pu adapter la leçon. Réessaie.');
    }
    await ctx.runMutation(internal.lessons.saveAdapted, { key, id, steps });
    return { adapted: steps };
  },
});

export const saveAdapted = internalMutation({
  args: { key: v.string(), id: v.string(), steps: v.any() },
  handler: async (ctx, { key, id, steps }) => {
    const row = await ctx.db.query('adaptedLessons').withIndex('by_user', (q) => q.eq('user', key).eq('lessonId', id)).unique();
    if (row) await ctx.db.patch(row._id, { steps });
    else await ctx.db.insert('adaptedLessons', { user: key, lessonId: id, steps });
  },
});

export const unadapt = mutation({
  args: { key: v.string(), id: v.string() },
  handler: async (ctx, { key, id }) => {
    await userByKey(ctx, key);
    const row = await ctx.db.query('adaptedLessons').withIndex('by_user', (q) => q.eq('user', key).eq('lessonId', id)).unique();
    if (row) await ctx.db.delete(row._id);
    return { adapted: null };
  },
});
