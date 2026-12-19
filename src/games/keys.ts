export type Todo = { id: string; titre: string };
export type KeyKind = 'i' | 't.id' | 'Math.random()' | 't.titre';
export type Level = { intro: string; todos: Todo[]; checked: string; keys: KeyKind[]; action: string; apply: (l: Todo[]) => Todo[]; tip: string };

const T = (id: string, titre: string): Todo => ({ id, titre });
const BASE = [T('a1', 'Relire la PR'), T('b2', 'Écrire les tests'), T('c3', 'Préparer la démo')];

export const LEVELS: Level[] = [
  {
    intro: '« Relire la PR » est cochée. Ajoute une tâche **en haut** : la coche doit **rester sur la bonne tâche**.',
    todos: BASE,
    checked: 'a1',
    keys: ['i', 't.id', 'Math.random()'],
    action: '+ Ajouter « Café » en haut',
    apply: (l) => [T('d4', 'Café'), ...l],
    tip: 'Choisis une key, puis ajoute la tâche.',
  },
  {
    intro: '« Écrire les tests » est cochée. **Supprime la première tâche** sans déplacer la coche.',
    todos: BASE,
    checked: 'b2',
    keys: ['Math.random()', 'i', 't.id'],
    action: '− Supprimer la première tâche',
    apply: (l) => l.slice(1),
    tip: 'Quand on retire un élément, tous les index suivants changent.',
  },
  {
    intro: 'Trie la liste **du plus récent au plus ancien** (on l’inverse). « Préparer la démo » est cochée.',
    todos: BASE,
    checked: 'c3',
    keys: ['t.id', 'i', 'Math.random()'],
    action: '⇅ Inverser la liste',
    apply: (l) => [...l].reverse(),
    tip: 'La key doit suivre la **donnée**, pas sa position.',
  },
  {
    intro: 'Cette fois on ajoute **à la fin**. « Relire la PR » est cochée. Toutes les keys passent-elles ?',
    todos: BASE,
    checked: 'a1',
    keys: ['Math.random()', 'i', 't.id'],
    action: '+ Ajouter « Café » à la fin',
    apply: (l) => [...l, T('d4', 'Café')],
    tip: 'Ajouter à la fin ne décale aucun index… mais une key aléatoire change à chaque rendu.',
  },
  {
    intro: 'Range la liste **par ordre alphabétique**. « Relire la PR » est cochée.',
    todos: [T('a1', 'Relire la PR'), T('b2', 'Écrire les tests'), T('c3', 'Acheter du café')],
    checked: 'a1',
    keys: ['i', 'Math.random()', 't.id'],
    action: 'A→Z Trier',
    apply: (l) => [...l].sort((a, b) => a.titre.localeCompare(b.titre)),
    tip: 'Après un tri, chaque tâche peut changer de place.',
  },
  {
    intro: 'Boss : deux tâches s’appellent « Café ». Ajoute-en une troisième en haut, la **2e « Café »** est cochée.',
    todos: [T('a1', 'Café'), T('b2', 'Café'), T('c3', 'Relire la PR')],
    checked: 'b2',
    keys: ['t.titre', 'i', 't.id'],
    action: '+ Ajouter un « Café » en haut',
    apply: (l) => [T('d4', 'Café'), ...l],
    tip: 'Une key doit être **unique** parmi ses frères.',
  },
];

/** Reproduit React : l'état coché suit la key, pas la tâche. */
export function rerender(before: Todo[], after: Todo[], checked: Set<string>, key: KeyKind) {
  const k = (t: Todo, i: number) => (key === 'i' ? String(i) : key === 't.id' ? t.id : key === 't.titre' ? t.titre : String(Math.random()));
  const byKey = new Map(before.map((t, i) => [k(t, i), checked.has(t.id)]));
  return new Set(after.filter((t, i) => byKey.get(k(t, i))).map((t) => t.id));
}

/** Verdict après l'action : la coche doit être restée sur la tâche `target`, et seulement elle. */
export function verdict(kind: KeyKind, checked: Set<string>, target: string): true | string {
  if (kind === 't.titre') return 'Deux tâches ont la même key « Café » : React ne sait plus qui est qui (et le signale en console).';
  if (checked.size === 1 && checked.has(target)) return true;
  if (!checked.size) return 'La coche a disparu : avec `Math.random()`, chaque rendu crée de **nouveaux** composants et perd leur état.';
  return 'La coche a glissé sur une autre tâche : avec l’index, l’état reste **à la même position**, pas sur la même tâche.';
}
