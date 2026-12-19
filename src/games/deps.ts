/** Deps Detective : cocher exactement les dépendances d'un effet (ou d'un useMemo / useCallback). */
export type Candidate = { name: string; need: boolean; why: string };
export type Level = { intro: string; code: string; hook: string; candidates: Candidate[]; tip: string };

const need = (name: string, why: string): Candidate => ({ name, need: true, why });
const skip = (name: string, why: string): Candidate => ({ name, need: false, why });

export const LEVELS: Level[] = [
  {
    intro: 'Le titre de l’onglet suit le compteur. Que met-on dans le tableau ?',
    hook: 'useEffect',
    code: `function Compteur() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    document.title = \`\${count} clics\`;
  }, [ ___ ]);
}`,
    candidates: [need('count', '`count` est lu dans l’effet : sans lui, le titre reste figé.'), skip('setCount', 'L’effet n’utilise pas `setCount`.'), skip('document', '`document` vient de l’extérieur du composant : ce n’est pas une valeur réactive.')],
    tip: 'Une dépendance = une valeur **du composant** lue dans l’effet.',
  },
  {
    intro: 'On recharge le profil quand l’utilisatrice change.',
    hook: 'useEffect',
    code: `function Profil({ userId }) {
  const [user, setUser] = useState(null);
  useEffect(() => {
    fetch(\`/api/users/\${userId}\`)
      .then((r) => r.json())
      .then(setUser);
  }, [ ___ ]);
}`,
    candidates: [need('userId', 'C’est une prop lue dans l’effet.'), skip('setUser', 'Un setter de `useState` est **stable** : React garantit qu’il ne change jamais.'), skip('user', '`user` n’est pas lu dans l’effet (seulement écrit via `setUser`).')],
    tip: 'Les setters de `useState` sont stables : inutile de les lister.',
  },
  {
    intro: 'Un intervalle qui incrémente toutes les secondes.',
    hook: 'useEffect',
    code: `function Chrono() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setS((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, [ ___ ]);
}`,
    candidates: [skip('s', 'Grâce à `setS((v) => v + 1)`, l’effet ne lit jamais `s` : il peut tourner une seule fois.'), skip('setS', 'Setter stable.'), skip('id', '`id` est déclaré **dans** l’effet : ce n’est pas une dépendance.')],
    tip: 'La forme fonctionnelle `setX(v => …)` évite de dépendre de `x`. Ici, le tableau reste **vide**.',
  },
  {
    intro: 'Un écouteur clavier qui lit une prop et une ref.',
    hook: 'useEffect',
    code: `function Raccourci({ onSave }) {
  const compteur = useRef(0);
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 's') { compteur.current++; onSave(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [ ___ ]);
}`,
    candidates: [need('onSave', 'Prop appelée dans l’effet : si le parent en passe une nouvelle, il faut réabonner.'), skip('compteur', 'Une ref garde la même identité : ce n’est pas une valeur réactive.'), skip('handler', 'Déclaré dans l’effet.'), skip('window', 'Global, hors du composant.')],
    tip: 'Les refs (`useRef`) ne vont pas dans les dépendances.',
  },
  {
    intro: 'Une liste filtrée mémorisée avec `useMemo`.',
    hook: 'useMemo',
    code: `const MAX = 50;
function Liste({ items, query }) {
  const [tri, setTri] = useState('az');
  const visibles = useMemo(
    () => items.filter((i) => i.nom.includes(query)).slice(0, MAX),
    [ ___ ]
  );
}`,
    candidates: [need('items', 'Lu dans le calcul.'), need('query', 'Lu dans le calcul.'), skip('MAX', 'Constante **hors** du composant : elle ne change jamais.'), skip('tri', 'Pas utilisé dans ce calcul.')],
    tip: 'Une constante déclarée hors du composant n’est pas réactive.',
  },
  {
    intro: 'Un `useCallback` passé à un enfant mémoïsé.',
    hook: 'useCallback',
    code: `function Panier({ remise }) {
  const [articles, setArticles] = useState([]);
  const total = useCallback(
    () => articles.reduce((s, a) => s + a.prix, 0) * (1 - remise),
    [ ___ ]
  );
}`,
    candidates: [need('articles', 'Lu dans la fonction.'), need('remise', 'Prop lue dans la fonction.'), skip('setArticles', 'Setter stable, et pas utilisé ici.')],
    tip: 'Mêmes règles que `useEffect` : tout ce qui est lu et réactif.',
  },
  {
    intro: 'Un objet d’options créé à chaque rendu… dans les dépendances ?',
    hook: 'useEffect',
    code: `function Chat({ roomId, serveur }) {
  useEffect(() => {
    const options = { serveur, roomId };
    const c = connecter(options);
    return () => c.couper();
  }, [ ___ ]);
}`,
    candidates: [need('roomId', 'Lu (via `options`).'), need('serveur', 'Lu (via `options`).'), skip('options', 'Créé **dans** l’effet : on liste les primitives qu’il utilise, pas l’objet.'), skip('connecter', 'Fonction importée hors du composant.')],
    tip: 'Crée les objets **dans** l’effet et dépends de leurs valeurs primitives : sinon l’effet relance à chaque rendu.',
  },
  {
    intro: 'Boss : une fonction déclarée dans le composant et utilisée par l’effet.',
    hook: 'useEffect',
    code: `function Recherche({ query, lang }) {
  const [res, setRes] = useState([]);
  function url() {
    return \`/api?q=\${query}&lang=\${lang}\`;
  }
  useEffect(() => {
    fetch(url()).then((r) => r.json()).then(setRes);
  }, [ ___ ]);
}`,
    candidates: [need('url', '`url` est recréée à chaque rendu et lue dans l’effet : c’est une dépendance (mieux : déplace-la **dans** l’effet).'), skip('query', 'Pas lue directement dans l’effet : elle passe par `url`.'), skip('lang', 'Idem, via `url`.'), skip('setRes', 'Setter stable.')],
    tip: 'Le linter exige ce qui est **lu directement** dans l’effet. Une fonction du composant en fait partie.',
  },
];

export function verdict(level: Level, picked: Set<string>): true | string {
  const missing = level.candidates.find((c) => c.need && !picked.has(c.name));
  if (missing) return `Il manque \`${missing.name}\` : ${missing.why}`;
  const extra = level.candidates.find((c) => !c.need && picked.has(c.name));
  if (extra) return `\`${extra.name}\` n’a rien à faire là : ${extra.why}`;
  return true;
}
