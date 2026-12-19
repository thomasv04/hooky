/** Render Radar : quels composants se re-rendent quand un état change ? */
export type Node = {
  id: string;
  parent: string | null;
  /** Enveloppé dans React.memo. */
  memo?: boolean;
  /** Reçoit en prop une valeur qui change avec l'état (memo n'y peut rien). */
  gets?: boolean;
  /** Lit le contexte fourni par la source avec useContext. */
  ctx?: boolean;
};
export type Level = { intro: string; nodes: Node[]; source: string; tip: string };

const N = (id: string, parent: string | null, o: Omit<Node, 'id' | 'parent'> = {}): Node => ({ id, parent, ...o });

export const LEVELS: Level[] = [
  {
    intro: '`Panier` fait `setCount(c + 1)`. Clique **tous** les composants qui se re-rendent.',
    source: 'Panier',
    nodes: [N('App', null), N('Header', 'App'), N('Panier', 'App'), N('Ligne', 'Panier'), N('Total', 'Panier')],
    tip: 'Un rendu descend vers **tous** les enfants, qu’ils utilisent l’état ou non.',
  },
  {
    intro: 'L’état est maintenant tout en haut, dans `App`.',
    source: 'App',
    nodes: [N('App', null), N('Header', 'App'), N('Logo', 'Header'), N('Page', 'App'), N('Article', 'Page')],
    tip: 'Plus l’état est haut, plus le rendu touche de monde.',
  },
  {
    intro: '`Header` est enveloppé dans `React.memo` et ne reçoit rien qui change.',
    source: 'App',
    nodes: [N('App', null), N('Header', 'App', { memo: true }), N('Logo', 'Header'), N('Page', 'App'), N('Article', 'Page')],
    tip: '`memo` saute le rendu si les props sont **identiques**… et protège ses enfants au passage.',
  },
  {
    intro: '`Page` est en `memo`, mais reçoit `count` en prop.',
    source: 'App',
    nodes: [N('App', null), N('Header', 'App', { memo: true }), N('Page', 'App', { memo: true, gets: true }), N('Article', 'Page'), N('Pied', 'Page')],
    tip: 'Si une prop change, `memo` laisse passer le rendu.',
  },
  {
    intro: '`Theme` fournit un contexte. `Bouton` le lit avec `useContext`, mais son parent est en `memo`.',
    source: 'Theme',
    nodes: [N('Theme', null), N('Layout', 'Theme', { memo: true }), N('Menu', 'Layout'), N('Bouton', 'Menu', { ctx: true }), N('Texte', 'Menu')],
    tip: 'Un consommateur de contexte se re-rend quand la valeur change, **même** derrière un `memo`.',
  },
  {
    intro: 'Une sœur de la source peut-elle se re-rendre ?',
    source: 'Filtres',
    nodes: [N('App', null), N('Filtres', 'App'), N('Champ', 'Filtres'), N('Resultats', 'App'), N('Carte', 'Resultats')],
    tip: 'Le rendu **descend** depuis la source ; il ne remonte pas et ne touche pas les voisins.',
  },
  {
    intro: '`Liste` (memo) reçoit `items` qui change ; `Barre` (memo) ne reçoit rien de neuf.',
    source: 'App',
    nodes: [N('App', null), N('Barre', 'App', { memo: true }), N('Avatar', 'Barre'), N('Liste', 'App', { memo: true, gets: true }), N('Item', 'Liste', { memo: true }), N('Compteur', 'Liste')],
    tip: 'Chaque `memo` se juge à ses propres props.',
  },
  {
    intro: 'Boss : contexte, `memo` et props mélangés. La source est `Session`.',
    source: 'Session',
    nodes: [
      N('Session', null),
      N('Shell', 'Session', { memo: true }),
      N('Nav', 'Shell'),
      N('Badge', 'Nav', { ctx: true }),
      N('Contenu', 'Shell', { memo: true }),
      N('Profil', 'Contenu', { ctx: true }),
      N('Stats', 'Profil'),
      N('Aide', 'Contenu'),
    ],
    tip: 'Un consommateur de contexte re-rendu entraîne ses propres enfants.',
  },
];

export function rerendered(level: Level): Set<string> {
  const out = new Set<string>();
  const kids = (id: string) => level.nodes.filter((n) => n.parent === id);
  const visit = (n: Node, parentRendered: boolean, underSource: boolean) => {
    const isSource = n.id === level.source;
    const r = isSource || (parentRendered && (!n.memo || !!n.gets)) || (underSource && !!n.ctx);
    if (r) out.add(n.id);
    for (const k of kids(n.id)) visit(k, r, underSource || isSource);
  };
  for (const root of level.nodes.filter((n) => n.parent === null)) visit(root, false, false);
  return out;
}

export function verdict(level: Level, picked: Set<string>): true | string {
  const want = rerendered(level);
  const missing = [...want].find((id) => !picked.has(id));
  if (missing) {
    const n = level.nodes.find((x) => x.id === missing)!;
    return `\`${missing}\` se re-rend aussi : ${n.ctx ? 'il lit le contexte qui vient de changer.' : n.gets ? 'il reçoit une prop qui change.' : 'son parent s’est re-rendu.'}`;
  }
  const extra = [...picked].find((id) => !want.has(id));
  if (extra) {
    const n = level.nodes.find((x) => x.id === extra)!;
    return `\`${extra}\` ne bouge pas : ${n.memo ? '`memo` et des props identiques.' : 'aucun de ses parents ne s’est re-rendu.'}`;
  }
  return true;
}
