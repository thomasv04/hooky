import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

// Mêmes tables que l'ancienne base SQLite. `key` = identifiant gardé dans le navigateur (uuid) ; les autres tables s'y rattachent par `user`.
export default defineSchema({
  users: defineTable({
    key: v.string(),
    name: v.string(),
    profile: v.union(v.null(), v.object({ stack: v.array(v.string()), levels: v.record(v.string(), v.number()) })),
    chatCount: v.number(),
  }).index('by_key', ['key']),
  xpEvents: defineTable({ user: v.string(), day: v.string(), amount: v.number(), source: v.string() }).index('by_user', ['user']),
  lessonsDone: defineTable({ user: v.string(), lessonId: v.string(), score: v.number() }).index('by_user', ['user', 'lessonId']),
  dailyQuiz: defineTable({ user: v.string(), day: v.string(), questionIds: v.array(v.string()), answers: v.array(v.number()) }).index('by_user', ['user', 'day']),
  games: defineTable({ user: v.string(), gameId: v.string(), level: v.number() }).index('by_user', ['user', 'gameId']),
  adaptedLessons: defineTable({ user: v.string(), lessonId: v.string(), steps: v.any() }).index('by_user', ['user', 'lessonId']),
  // Questions ratées, reposées dans le quiz du jour à partir de `due`.
  mistakes: defineTable({ user: v.string(), questionId: v.string(), since: v.string(), due: v.string(), fixed: v.boolean() }).index('by_user', ['user', 'questionId']),
  badgeDates: defineTable({ user: v.string(), badgeId: v.string(), day: v.string() }).index('by_user', ['user']),
  questClaims: defineTable({ user: v.string(), week: v.string(), questId: v.string() }).index('by_user', ['user']),
});
