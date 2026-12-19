/** État simulé de la plante. `taille` sert au niveau sur l'état dérivé. */
export type Plant = { eau: number; engrais: number; feuilles: string[]; taille: number; pot: { couleur: string; taille: string } };
/** Effet d'un clic : nouvel état affiché et nombre de rendus déclenchés (0 = React n'a rien vu). */
export type Tap = (s: Plant) => { s: Plant; renders: number };
export type Option = { code: string; tap: Tap };
export type Level = { intro: string; code: string; action: string; start?: Partial<Plant>; options: Option[]; goal: (s: Plant, taps: number, renders: number) => boolean; tip: string; why: string };

export const BASE: Plant = { eau: 0, engrais: 0, feuilles: [], taille: 0, pot: { couleur: 'orange', taille: 'M' } };
const none: Tap = (s) => ({ s, renders: 0 });
const set = (f: (s: Plant) => Partial<Plant>): Tap => (s) => ({ s: { ...s, ...f(s) }, renders: 1 });

export const LEVELS: Level[] = [
  {
    intro: 'Fais pousser la plante **d’un cran** : un seul arrosage, et React doit le voir passer.',
    code: 'const [eau, setEau] = useState(0);\n\nfunction arroser() {\n  ___\n}',
    action: 'Arroser',
    options: [
      { code: 'setEau(eau + 1)', tap: set((s) => ({ eau: s.eau + 1 })) },
      { code: 'eau = eau + 1', tap: none },
      { code: 'setEau(0)', tap: none },
    ],
    goal: (s) => s.eau === 1,
    tip: 'Choisis comment arroser, puis appuie sur l’arrosoir.',
    why: 'La pousse n’a pas la bonne taille. React ne voit que ce qui passe par le **setter**.',
  },
  {
    intro: 'Elle doit recevoir **exactement 3 arrosages**, ni plus ni moins.',
    code: 'const [eau, setEau] = useState(0);\n\nfunction arroser() {\n  ___\n}',
    action: 'Arroser',
    options: [
      { code: 'eau = eau + 1', tap: none },
      { code: 'setEau(eau + 1)', tap: set((s) => ({ eau: s.eau + 1 })) },
      // Même valeur : Object.is, donc pas de rendu après le premier clic.
      { code: 'setEau(3)', tap: (s) => ({ s: { ...s, eau: 3 }, renders: s.eau === 3 ? 0 : 1 }) },
    ],
    goal: (s, _taps, renders) => s.eau === 3 && renders === 3,
    tip: 'Trois clics, trois arrosages, trois rendus. Compte bien !',
    why: 'Il faut 3 arrosages qui comptent chacun pour un, et que React voie les 3.',
  },
  {
    intro: 'Le bouton appelle `arroser()` **3 fois d’un coup**. Un seul clic doit donner 3 d’eau.',
    code: 'function arroser() {\n  ___\n}\n\n<button onClick={() => {\n  arroser(); arroser(); arroser();\n}} />',
    action: 'Arroser ×3',
    options: [
      { code: 'setEau(eau + 1)', tap: set((s) => ({ eau: s.eau + 1 })) },
      { code: 'setEau(e => e + 1)', tap: set((s) => ({ eau: s.eau + 3 })) },
      { code: 'eau++', tap: none },
    ],
    goal: (s, taps) => s.eau === 3 && taps === 1,
    tip: 'Dans un même clic, `eau` garde la valeur du rendu en cours.',
    why: '`setEau(eau + 1)` lit 3 fois la même valeur : il faut la **fonction de mise à jour** `e => e + 1`.',
  },
  {
    intro: 'La plante a reçu **2 doses d’engrais**. Arrose-la une fois sans perdre l’engrais.',
    code: 'const [plante, setPlante] = useState(\n  { eau: 0, engrais: 2 }\n);\n\nfunction arroser() {\n  ___\n}',
    action: 'Arroser',
    start: { engrais: 2 },
    options: [
      { code: 'plante.eau += 1', tap: none },
      { code: 'setPlante({ eau: plante.eau + 1 })', tap: (s) => ({ s: { ...s, eau: s.eau + 1, engrais: 0 }, renders: 1 }) },
      { code: 'setPlante({ ...plante, eau: plante.eau + 1 })', tap: set((s) => ({ eau: s.eau + 1 })) },
    ],
    goal: (s) => s.eau === 1 && s.engrais === 2,
    tip: 'Un objet d’état se **remplace**, il ne se fusionne pas tout seul.',
    why: 'Sans `...plante`, le nouvel objet n’a plus d’engrais. Et muter l’objet ne déclenche aucun rendu.',
  },
  {
    intro: 'Ajoute **une deuxième feuille** 🍃 à la plante.',
    start: { feuilles: ['🍃'] },
    code: "const [feuilles, setFeuilles] = useState(['🍃']);\n\nfunction pousser() {\n  ___\n}",
    action: 'Faire pousser',
    options: [
      { code: "feuilles.push('🍃'); setFeuilles(feuilles)", tap: none },
      { code: "setFeuilles([...feuilles, '🍃'])", tap: set((s) => ({ feuilles: [...s.feuilles, '🍃'] })) },
      { code: "setFeuilles(['🍃'])", tap: set(() => ({ feuilles: ['🍃'] })) },
    ],
    goal: (s, taps) => s.feuilles.length === 2 && taps === 1,
    tip: 'React compare le tableau avec `Object.is` : même tableau, pas de rendu.',
    why: '`push` modifie le même tableau : React ne voit aucun changement. Crée un **nouveau** tableau.',
  },
  {
    intro: 'Une feuille est fanée 🍂. **Retire-la**, et seulement elle.',
    code: "const [feuilles, setFeuilles] = useState(\n  ['🍃', '🍂', '🍃']\n);\n\nfunction tailler() {\n  ___\n}",
    action: 'Tailler',
    start: { feuilles: ['🍃', '🍂', '🍃'] },
    options: [
      { code: 'feuilles.splice(1, 1)', tap: none },
      { code: 'setFeuilles(feuilles.slice(1))', tap: set((s) => ({ feuilles: s.feuilles.slice(1) })) },
      { code: "setFeuilles(feuilles.filter(f => f !== '🍂'))", tap: set((s) => ({ feuilles: s.feuilles.filter((f) => f !== '🍂') })) },
    ],
    goal: (s) => s.feuilles.length === 2 && !s.feuilles.includes('🍂'),
    tip: '`filter` renvoie un nouveau tableau sans muter l’ancien.',
    why: 'Il faut un nouveau tableau sans la feuille fanée : `filter`, pas `splice` ni `slice(1)`.',
  },
  {
    intro: 'Une tempête a tout inondé (eau : 5). **Remets l’eau à zéro.**',
    code: 'const [eau, setEau] = useState(5);\n\nfunction secher() {\n  ___\n}',
    action: 'Sécher',
    start: { eau: 5 },
    options: [
      { code: 'eau = 0', tap: none },
      { code: 'setEau(eau - 1)', tap: set((s) => ({ eau: Math.max(0, s.eau - 1) })) },
      { code: 'setEau(0)', tap: set(() => ({ eau: 0 })) },
    ],
    goal: (s, taps) => s.eau === 0 && taps === 1,
    tip: 'En un seul clic !',
    why: 'Un seul clic doit tout remettre à zéro : `setEau(0)`.',
  },
  {
    intro: 'La taille vaut toujours **eau × 2**. Arrose 2 fois, sans rendu en trop.',
    code: 'const [eau, setEau] = useState(0);\n___\n\n<Pousse taille={taille} />',
    action: 'Arroser',
    options: [
      { code: 'const [taille] = useState(eau * 2);', tap: (s) => ({ s: { ...s, eau: s.eau + 1 }, renders: 1 }) },
      { code: 'useEffect(() => setTaille(eau * 2), [eau]);', tap: (s) => ({ s: { ...s, eau: s.eau + 1, taille: (s.eau + 1) * 2 }, renders: 2 }) },
      { code: 'const taille = eau * 2;', tap: (s) => ({ s: { ...s, eau: s.eau + 1, taille: (s.eau + 1) * 2 }, renders: 1 }) },
    ],
    goal: (s, taps, renders) => s.eau === 2 && s.taille === 4 && renders === taps,
    tip: 'Surveille le compteur de rendus en haut à droite.',
    why: 'Une valeur qu’on peut calculer **pendant le rendu** n’a pas besoin d’état ni d’effet.',
  },
  {
    intro: 'Repeins le pot en **bleu**, sans changer sa taille M.',
    code: "const [plante, setPlante] = useState({\n  eau: 0,\n  pot: { couleur: 'orange', taille: 'M' },\n});\n\nfunction peindre() {\n  ___\n}",
    action: 'Peindre',
    options: [
      { code: "plante.pot.couleur = 'bleu';\nsetPlante(plante)", tap: none },
      { code: "setPlante({ ...plante,\n  pot: { couleur: 'bleu' } })", tap: (s) => ({ s: { ...s, pot: { couleur: 'bleu', taille: '?' } }, renders: 1 }) },
      { code: "setPlante({ ...plante,\n  pot: { ...plante.pot, couleur: 'bleu' } })", tap: (s) => ({ s: { ...s, pot: { ...s.pot, couleur: 'bleu' } }, renders: 1 }) },
    ],
    goal: (s) => s.pot.couleur === 'bleu' && s.pot.taille === 'M',
    tip: 'Chaque niveau d’objet imbriqué se recopie.',
    why: 'Il faut recopier **chaque niveau** : `...plante` puis `...plante.pot`.',
  },
  {
    intro: 'Boss : **3 graines** 🌱 en un seul clic, et pas une de plus.',
    code: 'function semer() {\n  ___\n}\n\n<button onClick={() => {\n  semer(); semer(); semer();\n}} />',
    action: 'Semer ×3',
    options: [
      { code: "setFeuilles([...feuilles, '🌱'])", tap: set((s) => ({ feuilles: [...s.feuilles, '🌱'] })) },
      { code: "setFeuilles(f => [...f, '🌱'])", tap: set((s) => ({ feuilles: [...s.feuilles, '🌱', '🌱', '🌱'] })) },
      { code: "feuilles.push('🌱')", tap: none },
    ],
    goal: (s, taps) => s.feuilles.length === 3 && taps === 1,
    tip: 'Comme au niveau 3, mais avec un tableau.',
    why: 'Trois appels dans le même clic : seule la **fonction de mise à jour** voit les graines précédentes.',
  },
];
