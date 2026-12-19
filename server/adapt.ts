import type { Step } from './content.ts';

/** Ne garde de la réponse Gemini que les champs texte autorisés : le code et les réponses du quiz restent intacts. */
export function mergeAdapted(steps: Step[], proposal: unknown): Step[] {
  const out = (proposal as { steps?: Record<string, unknown>[] })?.steps;
  if (!Array.isArray(out) || out.length !== steps.length) throw new Error('structure invalide');
  const str = (v: unknown, fallback: string | undefined) => (typeof v === 'string' && v.trim() ? v : fallback);
  return steps.map((s, i) => {
    const p = out[i] ?? {};
    switch (s.type) {
      case 'text':
        return { ...s, title: str(p.title, s.title), body: str(p.body, s.body)! };
      case 'compare':
      case 'code':
        return { ...s, title: str(p.title, s.title), body: str(p.body, s.body), caption: str(p.caption, s.caption) };
      case 'points': {
        const items = Array.isArray(p.items) && p.items.every((x) => typeof x === 'string') && p.items.length ? (p.items as string[]) : s.items;
        return { ...s, title: str(p.title, s.title), items };
      }
      case 'quiz':
        return { ...s, explain: str(p.explain, s.explain)! };
      case 'fill':
        return { ...s, title: str(p.title, s.title), body: str(p.body, s.body), explain: str(p.explain, s.explain)! };
    }
  });
}
