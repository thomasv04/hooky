/** Jeu du jour : deviner un mot de React / JavaScript en 6 essais, le même pour tout le monde. */

export const MAX_TRIES = 6;

// Ordre mélangé à la main : deux jours de suite ne tombent pas sur la même famille.
const WORDS: { word: string; family: string; clue: string }[] = [
  { word: 'useState', family: 'Hook', clue: 'Garde une valeur entre deux rendus et en déclenche un nouveau quand elle change.' },
  { word: 'flexbox', family: 'CSS', clue: 'Mise en page sur un axe : justify-content, align-items…' },
  { word: 'promise', family: 'JavaScript', clue: 'Une valeur qui arrivera plus tard : then, catch, finally.' },
  { word: 'children', family: 'Prop', clue: 'Ce qu’on place entre la balise ouvrante et la balise fermante d’un composant.' },
  { word: 'useEffect', family: 'Hook', clue: 'Synchronise le composant avec l’extérieur après le rendu.' },
  { word: 'filter', family: 'Méthode de tableau', clue: 'Garde les éléments pour lesquels la fonction renvoie true.' },
  { word: 'Suspense', family: 'Composant React', clue: 'Affiche un fallback pendant qu’un enfant attend ses données.' },
  { word: 'closure', family: 'Concept JavaScript', clue: 'Une fonction qui se souvient des variables de l’endroit où elle est née.' },
  { word: 'useRef', family: 'Hook', clue: 'Une boîte `.current` qui survit aux rendus sans en déclencher.' },
  { word: 'selector', family: 'CSS', clue: 'Ce qui cible les éléments : .classe, #id, li > a…' },
  { word: 'reducer', family: 'Concept React', clue: 'Fonction (état, action) → nouvel état.' },
  { word: 'fragment', family: 'Composant React', clue: 'Regroupe des enfants sans ajouter de balise au DOM : <>…</>.' },
  { word: 'useMemo', family: 'Hook', clue: 'Garde en cache le résultat d’un calcul tant que ses dépendances ne changent pas.' },
  { word: 'async', family: 'Mot-clé JavaScript', clue: 'Placé devant une fonction, il lui fait renvoyer une promesse.' },
  { word: 'context', family: 'Concept React', clue: 'Partage une valeur à tout un sous-arbre sans la passer de prop en prop.' },
  { word: 'reduce', family: 'Méthode de tableau', clue: 'Replie un tableau en une seule valeur.' },
  { word: 'useId', family: 'Hook', clue: 'Génère un identifiant unique et stable, pratique pour relier label et input.' },
  { word: 'portal', family: 'Concept React', clue: 'Rend un enfant ailleurs dans le DOM, par exemple une modale dans body.' },
  { word: 'router', family: 'Bibliothèque', clue: 'Fait correspondre l’URL à l’écran affiché.' },
  { word: 'useTransition', family: 'Hook', clue: 'Marque une mise à jour comme non urgente pour garder l’interface fluide.' },
  { word: 'grid', family: 'CSS', clue: 'Mise en page sur deux axes : colonnes et lignes.' },
  { word: 'callback', family: 'Concept JavaScript', clue: 'Une fonction passée à une autre, qui l’appellera plus tard.' },
  { word: 'useContext', family: 'Hook', clue: 'Lit la valeur fournie par le Provider le plus proche.' },
  { word: 'memo', family: 'Fonction React', clue: 'Évite de re-rendre un composant si ses props n’ont pas changé.' },
  { word: 'fetch', family: 'API du navigateur', clue: 'Lance une requête HTTP et renvoie une promesse de Response.' },
  { word: 'component', family: 'Concept React', clue: 'Une fonction qui renvoie du JSX.' },
  { word: 'useOptimistic', family: 'Hook React 19', clue: 'Affiche tout de suite le résultat attendu pendant que le serveur répond.' },
  { word: 'spread', family: 'Syntaxe JavaScript', clue: 'Les trois points qui étalent un tableau ou un objet : {...props}.' },
  { word: 'hydration', family: 'Concept React', clue: 'Quand React rattache ses écouteurs à du HTML déjà rendu par le serveur.' },
  { word: 'useReducer', family: 'Hook', clue: 'Comme useState, mais l’état change via des actions envoyées à une fonction.' },
  { word: 'keyframes', family: 'CSS', clue: 'Les étapes d’une animation : from, 50 %, to.' },
  { word: 'lazy', family: 'Fonction React', clue: 'Charge le code d’un composant seulement quand on l’affiche.' },
  { word: 'typescript', family: 'Langage', clue: 'Du JavaScript avec des types vérifiés avant l’exécution.' },
  { word: 'useActionState', family: 'Hook React 19', clue: 'Gère le résultat et l’état « en cours » d’une action de formulaire.' },
  { word: 'map', family: 'Méthode de tableau', clue: 'Transforme chaque élément et renvoie un nouveau tableau de même taille.' },
  { word: 'effect', family: 'Concept React', clue: 'Du code lancé après le rendu, pour parler au monde extérieur.' },
];

const dayNumber = (day: string) => Math.round(Date.parse(`${day}T12:00:00Z`) / 86_400_000);

export function wordOf(day: string) {
  return WORDS[((dayNumber(day) % WORDS.length) + WORDS.length) % WORDS.length];
}

export type Mark = 'ok' | 'near' | 'no';

/** Couleurs à la Wordle (sans tenir compte de la casse) : bonnes places d'abord, puis lettres mal placées dans la limite de leur nombre. */
export function marks(guess: string, word: string): Mark[] {
  const g = guess.toLowerCase();
  const w = word.toLowerCase();
  const out: Mark[] = Array(g.length).fill('no');
  const left = new Map<string, number>();
  for (let i = 0; i < w.length; i++) if (g[i] === w[i]) out[i] = 'ok';
  for (let i = 0; i < w.length; i++) if (out[i] !== 'ok') left.set(w[i], (left.get(w[i]) ?? 0) + 1);
  for (let i = 0; i < g.length; i++) {
    if (out[i] === 'ok') continue;
    const n = left.get(g[i]) ?? 0;
    if (n > 0) {
      out[i] = 'near';
      left.set(g[i], n - 1);
    }
  }
  return out;
}

/** Ce qu'on peut montrer : le mot n'est révélé qu'une fois la partie finie, les indices arrivent au fil des essais. */
export function puzzleView(day: string, guesses: string[], won: boolean) {
  const { word, family, clue } = wordOf(day);
  const over = won || guesses.length >= MAX_TRIES;
  return {
    day,
    length: word.length,
    rows: guesses.map((g) => ({ guess: g, marks: marks(g, word) })),
    won,
    over,
    triesLeft: MAX_TRIES - guesses.length,
    family: over || guesses.length >= 2 ? family : null,
    clue: over || guesses.length >= 4 ? clue : null,
    word: over ? word : null,
  };
}

export type PuzzleView = ReturnType<typeof puzzleView>;

/** XP d'une victoire : plus on trouve vite, plus ça rapporte (40 au 1er essai, 15 au 6e). */
export const puzzleXp = (tries: number) => 10 + 5 * (MAX_TRIES + 1 - tries);

/** Normalise un essai ; `null` si ce n'est pas un mot de la bonne longueur. */
export function cleanGuess(raw: string, length: number): string | null {
  const g = raw.trim().toLowerCase();
  return /^[a-z]+$/.test(g) && g.length === length ? g : null;
}

export const PUZZLE_WORDS = WORDS;
