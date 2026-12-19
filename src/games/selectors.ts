/**
 * Sélecteur : écrire le sélecteur CSS qui attrape exactement les éléments qui sautillent.
 * La cible est calculée en appliquant `solution` sur `html` (querySelectorAll dans le navigateur).
 */
export type Level = { intro: string; html: string; solution: string; tip: string };

export const LEVELS: Level[] = [
  {
    intro: 'Attrape **toutes les tâches** (`li`).',
    html: `<ul><li>café</li><li>PR</li><li>démo</li></ul><p>note</p>`,
    solution: 'li',
    tip: 'Un nom de balise seul sélectionne toutes les balises de ce type.',
  },
  {
    intro: 'Seulement les tâches **terminées**.',
    html: `<ul><li class="done">café</li><li>PR</li><li class="done">démo</li></ul>`,
    solution: '.done',
    tip: 'Le point `.` cible une classe.',
  },
  {
    intro: 'Le bouton qui a l’id `save`.',
    html: `<form><button id="save">Enregistrer</button><button>Annuler</button></form>`,
    solution: '#save',
    tip: 'Le dièse `#` cible un id (comme `$(\'#save\')`).',
  },
  {
    intro: 'Les `li` de la liste **à puces** seulement, pas ceux de la liste numérotée.',
    html: `<ul><li>pomme</li><li>poire</li></ul><ol><li>étape 1</li><li>étape 2</li></ol>`,
    solution: 'ul li',
    tip: 'Deux sélecteurs séparés par une espace : « descendant de ».',
  },
  {
    intro: 'Les **enfants directs** du menu, pas les sous-menus.',
    html: `<ul class="menu"><li>Accueil</li><li>Jeux<ul><li>Flex</li><li>Grid</li></ul></li><li>Profil</li></ul>`,
    solution: '.menu > li',
    tip: '`>` ne regarde qu’un niveau plus bas.',
  },
  {
    intro: 'La **première** tâche de la liste.',
    html: `<ul><li>café</li><li>PR</li><li>démo</li></ul>`,
    solution: 'li:first-child',
    tip: 'Les pseudo-classes commencent par `:`.',
  },
  {
    intro: 'Une ligne sur deux (les **paires**) du tableau.',
    html: `<table><tbody><tr><td>1</td></tr><tr><td>2</td></tr><tr><td>3</td></tr><tr><td>4</td></tr></tbody></table>`,
    solution: 'tr:nth-child(even)',
    tip: '`:nth-child(even)` ou `:nth-child(2n)`.',
  },
  {
    intro: 'Les champs de type **case à cocher** uniquement.',
    html: `<form><input type="text"><input type="checkbox"><input type="email"><input type="checkbox"></form>`,
    solution: 'input[type="checkbox"]',
    tip: 'Les crochets filtrent sur un attribut : `[type="…"]`.',
  },
  {
    intro: 'Les tâches **pas encore** terminées.',
    html: `<ul><li class="done">café</li><li>PR</li><li class="done">démo</li><li>tests</li></ul>`,
    solution: 'li:not(.done)',
    tip: '`:not(…)` exclut ce qui correspond.',
  },
  {
    intro: 'Le paragraphe placé **juste après** un titre `h2`.',
    html: `<article><h2>Titre</h2><p>chapô</p><p>texte</p><h2>Suite</h2><p>chapô 2</p></article>`,
    solution: 'h2 + p',
    tip: '`+` cible le frère **immédiatement** suivant.',
  },
  {
    intro: 'Les **boutons et les liens** d’un coup.',
    html: `<nav><a>Docs</a><button>Menu</button><span>v19</span><a>Blog</a></nav>`,
    solution: 'a, button',
    tip: 'La virgule réunit plusieurs sélecteurs.',
  },
  {
    intro: 'Boss : les tâches qui **contiennent** une case cochée.',
    html: `<ul><li><input type="checkbox" checked> café</li><li><input type="checkbox"> PR</li><li><input type="checkbox" checked> démo</li></ul>`,
    solution: 'li:has(input:checked)',
    tip: '`:has(…)` sélectionne un parent selon ce qu’il contient.',
  },
];
