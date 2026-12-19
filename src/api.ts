import { ConvexHttpClient } from 'convex/browser';
import { ConvexError } from 'convex/values';
import { api as fns } from '../convex/_generated/api';
import type { GameId, Stats } from '../server/game.ts';
import type { Chapter, Lesson, Step } from '../server/content.ts';

export type { GameId, Stats, Step, Lesson };
export type Badge = Stats['badges'][number];
export type Reward = { xpGained: number; bonuses: { label: string; xp: number }[]; stats: Stats; newBadges: Badge[] };
export type CourseChapter = Omit<Chapter, 'lessons'> & { lessons: { id: string; title: string; minutes: number }[] };
export type DailyQuestion = { id: string; review?: boolean; question: string; code?: string; choices: string[]; chosen?: number; answer?: number; explain?: string };
export type ChatMessage = { role: 'user' | 'model'; text: string };

const USER_KEY = 'hooky:user';
export const getUserId = () => localStorage.getItem(USER_KEY);
export const setUserId = (id: string | null) => (id ? localStorage.setItem(USER_KEY, id) : localStorage.removeItem(USER_KEY));

// Lien de transfert https://…/#cle=<uuid> : rattache cet appareil à un compte existant (le fragment n'est jamais envoyé au serveur).
const transfer = location.hash.match(/^#cle=([0-9a-f-]{36})$/i);
if (transfer) {
  setUserId(transfer[1]);
  history.replaceState(null, '', location.pathname + location.search);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const convexUrl = import.meta.env.VITE_CONVEX_URL as string;
const client = new ConvexHttpClient(convexUrl);
// Actions HTTP (chat en streaming) : même déploiement, domaine .site.
const siteUrl = (import.meta.env.VITE_CONVEX_SITE_URL as string | undefined) ?? convexUrl.replace(/\.cloud$/, '.site');

/** Erreurs Convex → ApiError, avec le code HTTP posé par le backend (convex/lib.ts). */
async function call<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof ConvexError) throw new ApiError(e.data?.status ?? 500, e.data?.message ?? 'erreur');
    throw e;
  }
}
const key = () => getUserId() ?? '';

// Le plan du cours ne change pas : chargé une fois, puis servi sans attente (pas de squelette entre deux pages).
let course: CourseChapter[] | undefined;
let coursePending: Promise<CourseChapter[]> | undefined;

export const api = {
  config: () => call(() => client.query(fns.users.config, {})),
  createUser: (name: string) => call(() => client.mutation(fns.users.create, { name })),
  me: () => call(() => client.query(fns.users.me, { key: key() })),
  onboarding: (levels: Record<string, number>, stack: string[]) => call(() => client.mutation(fns.users.onboarding, { key: key(), levels, stack })),
  course: () =>
    (coursePending ??= call(() => client.query(fns.lessons.course, {})).then(
      (c) => (course = c),
      (e) => {
        coursePending = undefined;
        throw e;
      },
    )),
  courseNow: () => course ?? null,
  lesson: (id: string) => call(() => client.query(fns.lessons.get, { key: key(), id })) as Promise<{ lesson: Lesson & { chapterId: string }; adapted: Step[] | null }>,
  completeLesson: (id: string, score: number, wrong: number[]) => call(() => client.mutation(fns.lessons.complete, { key: key(), id, score, wrong })),
  adapt: (id: string) => call(() => client.action(fns.lessons.adapt, { key: key(), id })) as Promise<{ adapted: Step[] }>,
  unadapt: (id: string) => call(() => client.mutation(fns.lessons.unadapt, { key: key(), id })),
  dailyQuiz: () => call(() => client.mutation(fns.quiz.daily, { key: key() })) as Promise<{ questions: DailyQuestion[] }>,
  answerQuiz: (choice: number) => call(() => client.mutation(fns.quiz.answer, { key: key(), choice })),
  gameLevel: (id: GameId, level: number) => call(() => client.mutation(fns.games.level, { key: key(), id, level })),

  /** Réponse de Hooky en streaming (SSE sur POST). */
  async *chat(messages: ChatMessage[], mode: string, lessonId?: string, signal?: AbortSignal) {
    const res = await fetch(`${siteUrl}/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-user-id': getUserId() ?? '' },
      body: JSON.stringify({ messages, mode, lessonId }),
      signal,
    });
    if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => null))?.error ?? res.statusText);
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      buffer += value;
      const events = buffer.split('\n\n');
      buffer = events.pop()!;
      for (const e of events) {
        const data = e.replace(/^data: /, '');
        if (data === '[DONE]') return;
        const msg = JSON.parse(data) as { t?: string; error?: string };
        if (msg.error) throw new ApiError(502, msg.error);
        if (msg.t) yield msg.t;
      }
    }
  },
};
