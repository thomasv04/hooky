import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

// `key` = identifiant interne (uuid) auquel les autres tables se rattachent par `user`. `email` = adresse invitée, qui sert d'identifiant de connexion.
export default defineSchema({
  // Comptes de connexion (Convex Auth) ; reliés à `users` par l'adresse e-mail.
  accounts: defineTable({}),
  users: defineTable({
    key: v.string(),
    email: v.optional(v.string()),
    name: v.string(),
    profile: v.union(v.null(), v.object({ stack: v.array(v.string()), levels: v.record(v.string(), v.number()) })),
    chatCount: v.number(),
  })
    .index('by_key', ['key'])
    .index('by_email', ['email']),
  xpEvents: defineTable({ user: v.string(), day: v.string(), amount: v.number(), source: v.string() }).index('by_user', ['user']),
  lessonsDone: defineTable({ user: v.string(), lessonId: v.string(), score: v.number() }).index('by_user', ['user', 'lessonId']),
  dailyQuiz: defineTable({ user: v.string(), day: v.string(), questionIds: v.array(v.string()), answers: v.array(v.number()) }).index('by_user', ['user', 'day']),
  games: defineTable({ user: v.string(), gameId: v.string(), level: v.number() }).index('by_user', ['user', 'gameId']),
  adaptedLessons: defineTable({ user: v.string(), lessonId: v.string(), steps: v.any() }).index('by_user', ['user', 'lessonId']),
  // Questions ratées, reposées dans le quiz du jour à partir de `due`.
  mistakes: defineTable({ user: v.string(), questionId: v.string(), since: v.string(), due: v.string(), fixed: v.boolean() }).index('by_user', ['user', 'questionId']),
  badgeDates: defineTable({ user: v.string(), badgeId: v.string(), day: v.string() }).index('by_user', ['user']),
  questClaims: defineTable({ user: v.string(), week: v.string(), questId: v.string() }).index('by_user', ['user']),
  // Jeu du jour : essais du mot à deviner (un document par jour joué).
  puzzles: defineTable({ user: v.string(), day: v.string(), guesses: v.array(v.string()), won: v.boolean() }).index('by_user', ['user', 'day']),
});
