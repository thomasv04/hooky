import { v } from 'convex/values';
import { mutation, type MutationCtx } from './_generated/server';
import type { Doc } from './_generated/dataModel';
import { fail, fixMistake, loadData, recordMistake, reward, userByKey } from './lib';
import { dueMistakes, getStats, pickDailyQuestions, reviewIds, today } from '../server/game.ts';
import { LESSONS, QUIZ_POOL } from '../server/content.ts';

/** Quiz du jour : tiré au premier passage de la journée (d'où une mutation), puis toujours le même. */
async function todayQuiz(ctx: MutationCtx, user: Doc<'users'>) {
  const day = today();
  const data = await loadData(ctx, user);
  let row = await ctx.db.query('dailyQuiz').withIndex('by_user', (q) => q.eq('user', user.key).eq('day', day)).unique();
  if (!row) {
    const stats = getStats(data, day);
    const seen = new Set([...stats.acquired, ...Object.keys(stats.lessonsDone).map((id) => LESSONS.get(id)!.chapterId)]);
    const questionIds = pickDailyQuestions(user.key, day, seen, dueMistakes(data, day)).map((q) => q.id);
    const id = await ctx.db.insert('dailyQuiz', { user: user.key, day, questionIds, answers: [] });
    row = (await ctx.db.get(id))!;
  }
  const questions = row.questionIds.map((id) => QUIZ_POOL.find((q) => q.id === id)!).filter(Boolean);
  return { row, questions, review: reviewIds(data, day) };
}

export const daily = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const { row, questions, review } = await todayQuiz(ctx, await userByKey(ctx, key));
    return {
      questions: questions.map((q, i) => ({
        id: q.id,
        review: review.has(q.id),
        question: q.question,
        ...(q.code !== undefined && { code: q.code }),
        choices: q.choices,
        // La correction n'est envoyée qu'une fois la question répondue.
        ...(i < row.answers.length && { chosen: row.answers[i], answer: q.answer, explain: q.explain }),
      })),
    };
  },
});

export const answer = mutation({
  args: { key: v.string(), choice: v.number() },
  handler: async (ctx, { key, choice }) => {
    const user = await userByKey(ctx, key);
    const { row, questions } = await todayQuiz(ctx, user);
    const q = questions[row.answers.length];
    if (!q) throw fail(409, 'quiz terminé');
    if (!Number.isInteger(choice) || choice < 0 || choice >= q.choices.length) throw fail(400, 'choix invalide');
    const correct = choice === q.answer;
    const result = await reward(ctx, user, 'daily-quiz', async () => {
      await ctx.db.patch(row._id, { answers: [...row.answers, choice] });
      if (correct) await fixMistake(ctx, user.key, q.id);
      else await recordMistake(ctx, user.key, q.id, 3);
      return correct ? 10 : 0;
    });
    return { correct, answer: q.answer, explain: q.explain, ...result };
  },
});
