/** Array Chef : enchaîner des méthodes de tableau pour obtenir le plat demandé. */
export type Block = { code: string; run: (a: unknown[]) => unknown };
export type Level = { intro: string; input: unknown[]; target: unknown; blocks: Block[]; solution: number[]; tip: string };

const B = (code: string, run: (a: any[]) => unknown): Block => ({ code, run });

export const LEVELS: Level[] = [
  {
    intro: 'Double chaque prix. En jQuery tu faisais `$.map`, ici c’est `.map`.',
    input: [2, 5, 8],
    target: [4, 10, 16],
    blocks: [B('.filter(n => n > 2)', (a) => a.filter((n) => n > 2)), B('.map(n => n * 2)', (a) => a.map((n) => n * 2)), B('.reverse()', (a) => [...a].reverse())],
    solution: [1],
    tip: '`.map` transforme chaque élément et renvoie un **nouveau** tableau.',
  },
  {
    intro: 'Ne garde que les tâches **non terminées**.',
    input: [
      { t: 'café', done: true },
      { t: 'PR', done: false },
      { t: 'démo', done: false },
    ],
    target: [
      { t: 'PR', done: false },
      { t: 'démo', done: false },
    ],
    blocks: [B('.filter(x => x.done)', (a) => a.filter((x) => x.done)), B('.filter(x => !x.done)', (a) => a.filter((x) => !x.done)), B('.map(x => x.t)', (a) => a.map((x) => x.t))],
    solution: [1],
    tip: '`.filter` garde les éléments pour lesquels la fonction renvoie `true`.',
  },
  {
    intro: 'Donne la **liste des titres** des tâches à faire.',
    input: [
      { t: 'café', done: true },
      { t: 'PR', done: false },
      { t: 'démo', done: false },
    ],
    target: ['PR', 'démo'],
    blocks: [B('.map(x => x.t)', (a) => a.map((x) => x.t)), B('.filter(x => !x.done)', (a) => a.filter((x) => !x.done)), B('.sort()', (a) => [...a].sort())],
    solution: [1, 0],
    tip: 'L’ordre compte : filtre **avant** de perdre l’info `done`.',
  },
  {
    intro: 'Calcule le **total** du panier.',
    input: [12, 30, 8],
    target: 50,
    blocks: [B('.map(n => n + 1)', (a) => a.map((n) => n + 1)), B('.reduce((s, n) => s + n, 0)', (a) => a.reduce((s, n) => s + n, 0)), B('.filter(n => n > 10)', (a) => a.filter((n) => n > 10))],
    solution: [1],
    tip: '`.reduce` replie le tableau en une seule valeur.',
  },
  {
    intro: 'Les **3 meilleurs scores**, du plus grand au plus petit.',
    input: [40, 95, 100, 12, 70],
    target: [100, 95, 70],
    blocks: [B('.slice(0, 3)', (a) => a.slice(0, 3)), B('.toSorted((a, b) => b - a)', (a) => [...a].sort((x, y) => y - x)), B('.toSorted()', (a) => [...a].sort()), B('.reverse()', (a) => [...a].reverse())],
    solution: [1, 0],
    tip: 'Sans fonction de comparaison, `sort` trie **comme du texte** (« 12 » avant « 40 »).',
  },
  {
    intro: 'Des tags en double : garde chaque tag **une seule fois**, en minuscules.',
    input: ['React', 'css', 'react', 'CSS', 'Vite'],
    target: ['react', 'css', 'vite'],
    blocks: [B('.map(t => t.toLowerCase())', (a) => a.map((t) => t.toLowerCase())), B('.filter((t, i, a) => a.indexOf(t) === i)', (a) => a.filter((t, i, arr) => arr.indexOf(t) === i)), B('.toSorted()', (a) => [...a].sort())],
    solution: [0, 1],
    tip: 'Normalise d’abord, dédoublonne ensuite.',
  },
  {
    intro: 'Range les tâches **par statut** : `{ faites: [...], aFaire: [...] }`.',
    input: [
      { t: 'café', done: true },
      { t: 'PR', done: false },
      { t: 'démo', done: true },
    ],
    target: { faites: ['café', 'démo'], aFaire: ['PR'] },
    blocks: [
      B('.map(x => x.t)', (a) => a.map((x) => x.t)),
      B('.reduce((acc, x) => { acc[x.done ? "faites" : "aFaire"].push(x.t); return acc; }, { faites: [], aFaire: [] })', (a) =>
        a.reduce(
          (acc, x) => {
            acc[x.done ? 'faites' : 'aFaire'].push(x.t);
            return acc;
          },
          { faites: [] as string[], aFaire: [] as string[] },
        ),
      ),
      B('.filter(x => x.done)', (a) => a.filter((x) => x.done)),
    ],
    solution: [1],
    tip: 'Un `reduce` peut construire **un objet**, pas seulement un nombre.',
  },
  {
    intro: 'Boss : le **total TTC** (×1.2) des articles à plus de 10 €.',
    input: [5, 20, 15, 8],
    target: 42,
    blocks: [
      B('.map(n => n * 1.2)', (a) => a.map((n) => Math.round(n * 1.2 * 100) / 100)),
      B('.filter(n => n > 10)', (a) => a.filter((n) => n > 10)),
      B('.reduce((s, n) => s + n, 0)', (a) => a.reduce((s, n) => s + n, 0)),
      B('.slice(1)', (a) => a.slice(1)),
    ],
    solution: [1, 0, 2],
    tip: 'Filtre sur le prix **hors taxe**, puis transforme, puis additionne.',
  },
];

/** Applique la chaîne ; `null` si un bloc reçoit autre chose qu'un tableau (ex. après un reduce). */
export function cook(level: Level, chain: number[]): unknown {
  let v: unknown = level.input;
  for (const i of chain) {
    if (!Array.isArray(v)) return null;
    v = level.blocks[i].run(v);
  }
  return v;
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function verdict(level: Level, chain: number[]): true | string {
  const out = cook(level, chain);
  if (same(out, level.target)) return true;
  if (out === null) return 'Après un `.reduce`, on n’a plus de tableau : impossible d’enchaîner une autre méthode de tableau.';
  return `Tu obtiens \`${JSON.stringify(out)}\`, pas le plat demandé. ${level.tip}`;
}
