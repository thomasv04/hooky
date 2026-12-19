// Appels REST à Gemini, sans SDK. La clé reste côté serveur.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export type ChatMessage = { role: 'user' | 'model'; text: string };

export const geminiEnabled = () => !!process.env.GEMINI_API_KEY;
const model = () => process.env.GEMINI_MODEL || 'gemini-flash-latest';

function body(system: string, messages: ChatMessage[], json = false) {
  return JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: json ? 0.4 : 0.7, ...(json && { responseMimeType: 'application/json' }) },
  });
}

async function call(path: string, payload: string, signal?: AbortSignal) {
  const res = await fetch(`${BASE}/${model()}:${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
    body: payload,
    signal,
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res;
}

type Part = { text?: string; thought?: boolean };
const textOf = (data: { candidates?: { content?: { parts?: Part[] } }[] }) =>
  (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought && p.text).map((p) => p.text).join('');

export async function generateJson<T>(system: string, prompt: string): Promise<T> {
  const res = await call('generateContent', body(system, [{ role: 'user', text: prompt }], true));
  return JSON.parse(textOf(await res.json()));
}

export async function* streamChat(system: string, messages: ChatMessage[], signal?: AbortSignal) {
  const res = await call('streamGenerateContent?alt=sse', body(system, messages), signal);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const text = textOf(JSON.parse(line.slice(5)));
      if (text) yield text;
    }
  }
}
