/** Un relais : un trou dans `tpl` (___) à remplir avec un des `choices`. */
export type Hop = { label: string; tpl: string; choices: string[] };
export type Level = { intro: string; source: string; hops: Hop[]; valid: number[][]; result: string; tip: string };

export const LEVELS: Level[] = [
  {
    intro: 'Fais passer le prénom de **App** jusqu’à **Avatar**, de parent en enfant.',
    source: "<App>  user = { name: 'Léa' }",
    hops: [
      { label: 'Profil reçoit', tpl: '<Profil ___ />', choices: ['user={user}', 'name="user"', '{...user}'] },
      { label: 'Avatar reçoit', tpl: '<Avatar ___ />', choices: ['name={user.name}', 'name={name}', 'name={props.user}'] },
    ],
    valid: [[0, 0], [2, 1]],
    result: 'Avatar affiche « Léa »',
    tip: 'Chaque composant ne voit que ce que son parent lui passe.',
  },
  {
    intro: '`Badge` attend une prop qui s’appelle **label**. Donne-lui le prénom.',
    source: "<App>  const prenom = 'Léa'",
    hops: [{ label: 'Badge reçoit', tpl: '<Badge ___ />', choices: ['prenom={prenom}', 'label={prenom}', 'label="prenom"'] }],
    valid: [[1]],
    result: 'Badge affiche « Léa »',
    tip: 'Le nom de la prop, c’est l’enfant qui le décide. Les guillemets donnent du texte brut.',
  },
  {
    intro: 'App passe `titre="Hooks"`. Récupère-le **directement** dans la signature de `Carte`.',
    source: '<App>  <Carte titre="Hooks" />',
    hops: [{ label: 'Signature de Carte', tpl: 'function Carte(___) {\n  return <h2>{titre}</h2>;\n}', choices: ['{ titre }', 'titre', 'props.titre'] }],
    valid: [[0]],
    result: 'Carte affiche « Hooks »',
    tip: 'Les props arrivent dans **un seul objet** : on le déstructure.',
  },
  {
    intro: 'Le `Cadre` doit afficher la photo qu’on met **entre ses balises**.',
    source: '<App>  <Photo /> à encadrer',
    hops: [
      { label: 'App écrit', tpl: '<Cadre>___</Cadre>', choices: ['<Photo />', 'Photo', '{Photo}'] },
      { label: 'Cadre affiche', tpl: 'function Cadre({ children }) {\n  return <div className="cadre">{___}</div>;\n}', choices: ['children', 'props.Photo', '<children />'] },
    ],
    valid: [[0, 0]],
    result: 'La photo apparaît dans le cadre',
    tip: 'Ce qu’on met entre les balises arrive dans la prop `children`. Le `{% block %}` de Twig, en mieux.',
  },
  {
    intro: 'Le `Bouton` doit **prévenir App** quand on clique : la donnée remonte par une fonction.',
    source: '<App>  function like() { … }',
    hops: [
      { label: 'Bouton reçoit', tpl: '<Bouton ___ />', choices: ['onLike={like}', 'onLike={like()}', 'onLike="like"'] },
      { label: 'Dans Bouton', tpl: '<button onClick={___}>♥</button>', choices: ['onLike', 'onLike()', '() => onLike'] },
    ],
    valid: [[0, 0]],
    result: 'Clic ! App reçoit le like',
    tip: 'On passe la **fonction**, on ne l’appelle pas pendant le rendu.',
  },
  {
    intro: 'Parfois App ne donne pas de `size`. Avatar doit alors valoir **48** par défaut.',
    source: '<App>  <Avatar name="Léa" />',
    hops: [{ label: 'Signature d’Avatar', tpl: 'function Avatar({ name, ___ })', choices: ['size = 48', 'size: 48', 'size || 48'] }],
    valid: [[0]],
    result: 'Avatar fait 48 px',
    tip: 'Une valeur par défaut se donne dans la déstructuration.',
  },
  {
    intro: '`user` contient `name` et `photo`. Passe **tout d’un coup**, et récupère les deux.',
    source: "<App>  user = { name: 'Léa', photo: 'lea.png' }",
    hops: [
      { label: 'Avatar reçoit', tpl: '<Avatar ___ />', choices: ['{...user}', 'user', '...user'] },
      { label: 'Signature d’Avatar', tpl: 'function Avatar(___)', choices: ['{ name, photo }', '{ user }', 'name, photo'] },
    ],
    valid: [[0, 0]],
    result: 'Avatar affiche la photo et le prénom',
    tip: 'La décomposition `{...objet}` passe chaque clé comme une prop.',
  },
  {
    intro: 'Le thème descend de App à Page, puis au **Bouton**. Page l’a renommé en chemin.',
    source: "<App>  const theme = 'sombre'",
    hops: [
      { label: 'Page reçoit', tpl: '<Page ___ />', choices: ['mode={theme}', 'theme', 'mode="theme"'] },
      { label: 'Dans Page, Bouton reçoit', tpl: 'function Page({ mode }) {\n  return <Bouton ___ />;\n}', choices: ['couleur={mode}', 'couleur={theme}', 'couleur="mode"'] },
    ],
    valid: [[0, 0]],
    result: 'Le bouton est sombre',
    tip: 'Dans Page, `theme` n’existe pas : seule la prop `mode` est connue.',
  },
  {
    intro: 'Quatre étages ! Le nom doit traverser **Layout** et **Sidebar** pour arriver à Avatar.',
    source: "<App>  user = { name: 'Léa' }",
    hops: [
      { label: 'Layout reçoit', tpl: '<Layout ___ />', choices: ['user={user}', '{user}', 'user'] },
      { label: 'Sidebar reçoit', tpl: '<Sidebar ___ />', choices: ['user={props.user.name}', 'user={user}', 'name={layout.user}'] },
      { label: 'Avatar reçoit', tpl: '<Avatar ___ />', choices: ['name={user}', 'name={user.name}', 'name={Layout.user}'] },
    ],
    valid: [[0, 1, 1]],
    result: 'Avatar affiche « Léa », mais quel parcours…',
    tip: 'Ça marche… mais Layout et Sidebar n’utilisent même pas `user`. C’est du **prop drilling**.',
  },
  {
    intro: 'Boss : plus de prop drilling. Fais passer `user` par un **Context** jusqu’à Avatar.',
    source: "<App>  const UserContext = createContext(null)",
    hops: [
      { label: 'App enveloppe', tpl: '___\n  <Layout />\n</UserContext>', choices: ['<UserContext value={user}>', '<UserContext user={user}>', '<UserContext.Consumer>'] },
      { label: 'Avatar lit', tpl: 'function Avatar() {\n  ___\n  return <p>{user.name}</p>;\n}', choices: ['const user = use(UserContext);', 'const user = UserContext.value;', 'const { user } = props;'] },
    ],
    valid: [[0, 0]],
    result: 'Avatar lit « Léa » sans passer par Layout',
    tip: 'React 19 : `<Ctx value>` sans `.Provider`, et `use(Ctx)` pour lire.',
  },
];

/** Premier relais où la donnée se perd (-1 : elle arrive au bout). */
export const lostAt = (level: Level, picks: (number | null)[]) => level.hops.findIndex((_, i) => !level.valid.some((v) => v.slice(0, i + 1).every((x, j) => x === picks[j])));
