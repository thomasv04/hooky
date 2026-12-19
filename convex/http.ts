import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { internal } from './_generated/api';
import { LESSONS } from '../server/content.ts';
import { geminiEnabled, streamChat, type ChatMessage } from '../server/gemini.ts';
import { describeProfile } from '../server/profile.ts';

// Chat avec Hooky : réponse en streaming SSE, comme l'ancienne route POST /api/chat.
const MODES = {
  normal: 'Explique clairement, avec un exemple court.',
  simple: 'Explique très simplement, avec une analogie du quotidien ou de Twig/jQuery, sans jargon.',
  expert: 'Va dans le détail : fonctionnement interne, cas limites, nouveautés React 19, liens avec la doc officielle react.dev.',
} as const;

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, x-user-id', 'access-control-allow-methods': 'POST, OPTIONS' };
const error = (status: number, message: string) => Response.json({ error: message }, { status, headers: CORS });

const chat = httpAction(async (ctx, req) => {
  const key = req.headers.get('x-user-id') ?? '';
  const user = await ctx.runQuery(internal.users.byKey, { key }).catch(() => null);
  if (!user) return error(401, 'unknown user');
  if (!geminiEnabled()) return error(503, 'GEMINI_API_KEY manquante dans Convex (npx convex env set GEMINI_API_KEY …)');
  const body = await req.json().catch(() => null);
  const raw = Array.isArray(body?.messages) ? body.messages.slice(-20) : [];
  const messages: ChatMessage[] = raw
    .filter((m: ChatMessage) => (m?.role === 'user' || m?.role === 'model') && typeof m.text === 'string' && m.text.trim())
    .map((m: ChatMessage) => ({ role: m.role, text: m.text.slice(0, 4000) }));
  if (messages.at(-1)?.role !== 'user') return error(400, 'message manquant');
  const mode = MODES[body?.mode as keyof typeof MODES] ?? MODES.normal;
  const lesson = body?.lessonId ? LESSONS.get(String(body.lessonId)) : undefined;

  const system = `Tu es Hooky, un petit robot mentor, drôle et bienveillant, qui aide à (ré)apprendre React moderne (React 19).
${describeProfile(user)}
Réponds en français, en tutoyant, de façon concise (8 à 15 lignes max sauf demande). Compare avec Twig/jQuery quand ça aide.
Markdown autorisé : **gras**, \`code\`, listes, et blocs \`\`\`jsx. ${mode}
${lesson ? `Leçon en cours : « ${lesson.title} ». Contenu : ${JSON.stringify(lesson.steps).slice(0, 6000)}` : ''}`;

  await ctx.runMutation(internal.users.countChat, { key });
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  const send = (data: unknown) => writer.write(enc.encode(`data: ${typeof data === 'string' ? data : JSON.stringify(data)}\n\n`));
  void (async () => {
    try {
      for await (const t of streamChat(system, messages)) await send({ t });
    } catch (e) {
      console.error(e);
      await send({ error: 'Hooky a perdu le signal. Réessaie dans un instant.' }).catch(() => {});
    }
    await send('[DONE]').catch(() => {});
    await writer.close().catch(() => {});
  })();
  return new Response(readable, { headers: { ...CORS, 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } });
});

const http = httpRouter();
http.route({ path: '/chat', method: 'POST', handler: chat });
http.route({ path: '/chat', method: 'OPTIONS', handler: httpAction(async () => new Response(null, { headers: CORS })) });
export default http;
