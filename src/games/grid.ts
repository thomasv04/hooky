export type Prop = 'gridColumn' | 'gridRow' | 'gridArea';
/** Cible : lignes de début et de fin (exclues), comme en CSS. */
export type Area = { col: [number, number]; row: [number, number] };
export type Level = { intro: string; cols: number; rows: number; areas?: string[]; target: Area; props: Partial<Record<Prop, string[]>>; tip: string };

export const LEVELS: Level[] = [
  { intro: 'Range Hooky dans **la case orange** : colonne 3. `gridColumn` choisit la colonne.', cols: 3, rows: 3, target: { col: [3, 4], row: [1, 2] }, props: { gridColumn: ['1', '2', '3'] }, tip: 'Les colonnes se comptent de gauche à droite, à partir de 1.' },
  { intro: 'Case orange : **colonne 3, ligne 2**.', cols: 3, rows: 3, target: { col: [3, 4], row: [2, 3] }, props: { gridColumn: ['1', '2', '3', '1 / 3'], gridRow: ['1', '2', '3'] }, tip: '`gridRow` fait pareil, de haut en bas.' },
  { intro: 'Tout en bas, **au milieu**.', cols: 3, rows: 3, target: { col: [2, 3], row: [3, 4] }, props: { gridColumn: ['1', '2', '3'], gridRow: ['1', '2', '3'] }, tip: 'Colonne du milieu, dernière ligne.' },
  { intro: 'Hooky s’étire sur **les deux premières colonnes** de la ligne 1.', cols: 3, rows: 3, target: { col: [1, 3], row: [1, 2] }, props: { gridColumn: ['1 / 2', '1 / 3', '2 / 3', '1 / 4'], gridRow: ['1', '2'] }, tip: '`début / fin` : la fin est la **ligne** où l’on s’arrête, pas la dernière case.' },
  { intro: 'Toute la largeur, sur la **ligne 2**.', cols: 3, rows: 3, target: { col: [1, 4], row: [2, 3] }, props: { gridColumn: ['1 / 3', '1 / -1', '2 / -1', '1'], gridRow: ['1', '2', '3'] }, tip: '`-1` désigne la dernière ligne de la grille, quelle que soit sa taille.' },
  { intro: 'Un carré de **2 × 2** en bas à droite.', cols: 3, rows: 3, target: { col: [2, 4], row: [2, 4] }, props: { gridColumn: ['2 / span 2', 'span 2', '2 / 3'], gridRow: ['2 / span 2', '2', '1 / span 2'] }, tip: '`span 2` : « occupe 2 cases » à partir du début.' },
  { intro: 'Grille de 4 colonnes : Hooky va dans **la dernière**, ligne 1.', cols: 4, rows: 3, target: { col: [4, 5], row: [1, 2] }, props: { gridColumn: ['-1', '-2', '3'], gridRow: ['1', '-1'] }, tip: 'Avec 4 colonnes il y a 5 lignes : `-1` est le bord droit, `-2` la ligne d’avant.' },
  { intro: 'Le raccourci `gridArea` : **ligne-début / colonne-début / ligne-fin / colonne-fin**. Cible : 2 lignes, 2 colonnes en haut à gauche.', cols: 3, rows: 3, target: { col: [1, 3], row: [1, 3] }, props: { gridArea: ['1 / 1 / 3 / 3', '1 / 3 / 1 / 3', '1 / 1 / 2 / 2', '2 / 2 / 4 / 4'] }, tip: 'Ordre : rangée, colonne, rangée, colonne. L’inverse de x, y !' },
  { intro: 'Le labo a des **zones nommées**. Hooky travaille dans `main`.', cols: 3, rows: 3, areas: ['head head head', 'side main main', 'side main main'], target: { col: [2, 4], row: [2, 4] }, props: { gridArea: ['head', 'side', 'main'] }, tip: '`grid-template-areas` dessine la grille avec des mots, `gridArea` y place l’élément.' },
  { intro: 'Grille 4 × 4 : Hooky occupe **le carré central**.', cols: 4, rows: 4, target: { col: [2, 4], row: [2, 4] }, props: { gridColumn: ['2 / 4', '2 / 3', '1 / -1', '2 / span 3'], gridRow: ['2 / 4', '2 / span 3', '3 / 4'] }, tip: 'Le centre d’une 4 × 4 : lignes 2 à 4 dans les deux sens.' },
  { intro: 'Toute la **dernière ligne**, sans compter les rangées.', cols: 4, rows: 4, target: { col: [1, 5], row: [4, 5] }, props: { gridColumn: ['1 / -1', '1 / 4', 'span 4'], gridRow: ['4', '-1', '-2', '3'] }, tip: 'Les lignes négatives comptent depuis la fin : `-2` est le début de la dernière rangée.' },
  { intro: 'Boss : zones nommées. Hooky prend la **barre de droite**, sur toute la hauteur.', cols: 4, rows: 3, areas: ['head head head aside', 'nav main main aside', 'foot foot foot aside'], target: { col: [4, 5], row: [1, 4] }, props: { gridArea: ['main', 'aside', 'nav', 'foot'] }, tip: 'Cherche le nom qui occupe la dernière colonne sur les 3 rangées.' },
];

/** Traduit une valeur `gridColumn`/`gridRow` en lignes [début, fin) comme le ferait le navigateur. */
export function span(value: string, count: number): [number, number] {
  const line = (s: string) => {
    const n = parseInt(s, 10);
    return n < 0 ? count + 2 + n : n;
  };
  const [a, b] = value.split('/').map((s) => s.trim());
  if (a.startsWith('span')) return [1, 1 + parseInt(a.slice(4), 10)];
  const start = line(a);
  if (!b) return [start, start + 1];
  return b.startsWith('span') ? [start, start + parseInt(b.slice(4), 10)] : [start, line(b)];
}

export function areaOf(level: Level, v: Partial<Record<Prop, string>>): Area {
  if (v.gridArea) {
    if (level.areas) {
      const rows = level.areas.map((r) => r.split(' '));
      const cells = rows.flatMap((r, y) => r.map((name, x) => ({ name, x: x + 1, y: y + 1 }))).filter((c) => c.name === v.gridArea);
      const xs = cells.map((c) => c.x);
      const ys = cells.map((c) => c.y);
      return { col: [Math.min(...xs), Math.max(...xs) + 1], row: [Math.min(...ys), Math.max(...ys) + 1] };
    }
    const [r1, c1, r2, c2] = v.gridArea.split('/').map((s) => s.trim());
    return { col: span(`${c1} / ${c2}`, level.cols), row: span(`${r1} / ${r2}`, level.rows) };
  }
  return { col: span(v.gridColumn ?? '1', level.cols), row: span(v.gridRow ?? '1', level.rows) };
}

export const same = (a: Area, b: Area) => a.col[0] === b.col[0] && a.col[1] === b.col[1] && a.row[0] === b.row[0] && a.row[1] === b.row[1];
