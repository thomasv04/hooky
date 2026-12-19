// Contenu du parcours « React moderne », écrit pour une dev front qui vient de Twig / jQuery.
// Texte riche minimal : **gras** et `code` sont rendus par le front.

export type Code = { label: string; file: string; lang: 'jsx' | 'js' | 'twig' | 'php'; code: string; tone?: 'legacy' | 'react' };
export type Step =
  | { type: 'text'; title?: string; body: string }
  | { type: 'compare'; title?: string; body?: string; before: Code; after: Code; caption?: string }
  | { type: 'code'; title?: string; body?: string; code: Code; caption?: string }
  | { type: 'points'; title?: string; items: string[] }
  | { type: 'quiz'; question: string; code?: string; choices: string[]; answer: number; explain: string }
  /** Code à trous : chaque `___` du code se remplit avec un choix de `blanks[i]`. */
  | { type: 'fill'; title?: string; body?: string; code: string; blanks: string[][]; answers: number[]; explain: string };
export type Lesson = { id: string; title: string; minutes: number; steps: Step[] };
export type Chapter = { id: string; title: string; subtitle: string; color: 'mint' | 'blue' | 'peach' | 'lilac' | 'yellow' | 'teal'; lessons: Lesson[] };
export type QuizQuestion = { id: string; chapter: string | null; question: string; code?: string; choices: string[]; answer: number; explain: string };

export const CHAPTERS: Chapter[] = [
  {
    id: 'jsx',
    title: 'JSX sans peur',
    subtitle: 'Du template Twig au composant',
    color: 'mint',
    lessons: [
      {
        id: 'jsx-1',
        title: 'Du template Twig au JSX',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'Le même métier, à l’envers',
            body: "En Twig, tu écris du HTML et tu y glisses des `{{ variables }}`. En JSX, c'est l'inverse : tu écris du **JavaScript** qui ressemble à du HTML.\n\nUn composant, c'est juste une **fonction** qui reçoit des données et renvoie ce JSX.",
          },
          {
            type: 'compare',
            title: 'Une carte profil',
            before: {
              label: 'Avant · Twig', file: 'profil.html.twig', lang: 'twig', tone: 'legacy',
              code: `<div class="card">
  <h1>{{ user.name|upper }}</h1>
  {% if user.isAdmin %}
    <span class="badge">Admin</span>
  {% endif %}
</div>`,
            },
            after: {
              label: 'Après · React 19', file: 'Profil.jsx', lang: 'jsx', tone: 'react',
              code: `function Profil({ user }) {
  return (
    <div className="card">
      <h1>{user.name.toUpperCase()}</h1>
      {user.isAdmin && <span className="badge">Admin</span>}
    </div>
  );
}`,
            },
            caption: 'Les filtres Twig deviennent du JS normal, et le `{% if %}` devient une expression.',
          },
          {
            type: 'points',
            title: 'Les 3 règles à retenir',
            items: [
              '`class` devient `className` (et `for` devient `htmlFor`).',
              'Entre `{ }`, tu mets une **expression** JS. Pas d’instruction comme `if` ou `for`.',
              'Un composant renvoie **une seule** racine. Sinon, enveloppe tout dans `<>…</>` (un Fragment).',
            ],
          },
          {
            type: 'quiz',
            question: 'Lequel de ces JSX est valide ?',
            choices: [
              '<label for="email">Email</label>',
              'return <div className="a" /><div className="b" />;',
              '<>{items.length > 0 && <List />}</>',
              '{if (ok) { <p>OK</p> }}',
            ],
            answer: 2,
            explain: 'Un Fragment comme racine, une expression `&&` dedans : tout bon. `for` doit devenir `htmlFor`, deux racines sans parent sont refusées, et `if` n’est pas une expression.',
          },
        ],
      },
      {
        id: 'jsx-2',
        title: 'Listes et conditions',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Fini la concaténation',
            body: "Avec jQuery, tu construisais des chaînes HTML puis tu les injectais avec `.append()`. En React, tu transformes un **tableau de données** en tableau d'éléments avec `.map()`, et React s'occupe du DOM.",
          },
          {
            type: 'compare',
            title: 'Une liste de tâches',
            before: {
              label: 'Avant · jQuery', file: 'todos.js', lang: 'js', tone: 'legacy',
              code: `var $ul = $('#todos').empty();
todos.forEach(function (t) {
  $ul.append(
    '<li class="' + (t.done ? 'done' : '') + '">'
      + t.label + '</li>'
  );
});`,
            },
            after: {
              label: 'Après · React 19', file: 'Todos.jsx', lang: 'jsx', tone: 'react',
              code: `function Todos({ todos }) {
  return (
    <ul>
      {todos.map((t) => (
        <li key={t.id} className={t.done ? 'done' : ''}>
          {t.label}
        </li>
      ))}
    </ul>
  );
}`,
            },
            caption: 'Bonus : React échappe le texte pour toi, donc plus de faille XSS par concaténation.',
          },
          {
            type: 'points',
            items: [
              'La `key` doit être **stable et unique** entre frères : un id, pas l’index si la liste bouge.',
              'Une branche : `cond && <A />`. Deux branches : `cond ? <A /> : <B />`.',
              'Piège : `{count && <Badge />}` affiche `0` quand `count` vaut 0. Écris `count > 0 &&`.',
            ],
          },
          {
            type: 'quiz',
            question: 'Qu’affiche ce paragraphe quand `messages` est vide ?',
            code: '<p>{messages.length && <Badge n={messages.length} />}</p>',
            choices: ['Rien', '0', 'false', 'Une erreur'],
            answer: 1,
            explain: '`0 && …` vaut `0`, et React affiche les nombres. Écris `messages.length > 0 && …`.',
          },
          {
            type: 'quiz',
            question: 'Pourquoi éviter `key={index}` sur une liste qu’on peut réordonner ?',
            choices: [
              'C’est plus lent à calculer',
              'React risque d’associer l’état d’un élément à un autre',
              'Les index ne sont pas des strings',
              'React l’interdit',
            ],
            answer: 1,
            explain: 'La key permet à React de suivre chaque élément entre deux rendus. Si l’ordre change, l’index désigne un autre élément, et l’état (un input, une animation) suit le mauvais.',
          },
        ],
      },
      {
        id: 'jsx-3',
        title: 'Événements et useState',
        minutes: 8,
        steps: [
          {
            type: 'text',
            title: 'Tu ne touches plus au DOM',
            body: "Fini `$('.btn').on('click')` qui va chercher le DOM. En React, tu déclares le handler **sur l'élément**, et tu modifies un **état**. React re-rend l'interface à partir de cet état.",
          },
          {
            type: 'compare',
            title: 'Un compteur plafonné',
            before: {
              label: 'Avant · jQuery', file: 'compteur.js', lang: 'js', tone: 'legacy',
              code: `var count = 0;
$('#plus').on('click', function () {
  count++;
  $('#count').text(count);
  $('#plus').prop('disabled', count >= 10);
});`,
            },
            after: {
              label: 'Après · React 19', file: 'Compteur.jsx', lang: 'jsx', tone: 'react',
              code: `function Compteur() {
  const [count, setCount] = useState(0);

  return (
    <button
      onClick={() => setCount((c) => c + 1)}
      disabled={count >= 10}
    >
      Clics : {count}
    </button>
  );
}`,
            },
            caption: 'Tu décris à quoi l’UI ressemble pour un état donné. React fait les mises à jour.',
          },
          {
            type: 'points',
            items: [
              '`setCount` ne change pas `count` tout de suite : il **planifie** un nouveau rendu.',
              'Si le nouvel état dépend de l’ancien, passe une fonction : `setCount(c => c + 1)`.',
              'Ne mute jamais un objet ou un tableau d’état : crées-en un nouveau (`[...todos, t]`, `{ ...user, name }`).',
            ],
          },
          {
            type: 'quiz',
            question: 'Combien vaut `count` après un clic ?',
            code: `const [count, setCount] = useState(0);
function handleClick() {
  setCount(count + 1);
  setCount(count + 1);
}`,
            choices: ['0', '1', '2', 'Ça dépend'],
            answer: 1,
            explain: 'Les deux appels lisent le même `count` (0) du rendu en cours : 0 + 1, deux fois. Avec `setCount(c => c + 1)` deux fois, tu obtiendrais 2.',
          },
        ],
      },
    ],
  },
  {
    id: 'props',
    title: 'Props et composition',
    subtitle: 'Tes include et blocks, en mieux',
    color: 'blue',
    lessons: [
      {
        id: 'props-1',
        title: 'Props : tes include Twig, en mieux',
        minutes: 6,
        steps: [
          {
            type: 'text',
            body: "Un `{% include 'card.html.twig' with { … } %}`, c'est déjà presque un composant avec des props. La différence : en React, une prop peut être **n'importe quelle valeur JS**, y compris une fonction.",
          },
          {
            type: 'compare',
            title: 'Une carte réutilisable',
            before: {
              label: 'Avant · Twig', file: 'page.html.twig', lang: 'twig', tone: 'legacy',
              code: `{% include 'card.html.twig' with {
  title: 'Mon solde',
  amount: balance,
  highlight: true
} %}`,
            },
            after: {
              label: 'Après · React 19', file: 'Page.jsx', lang: 'jsx', tone: 'react',
              code: `<Card
  title="Mon solde"
  amount={balance}
  highlight
  onOpen={() => navigate('/solde')}
/>

function Card({ title, amount, highlight = false, onOpen }) {
  return (
    <article className={highlight ? 'card hl' : 'card'} onClick={onOpen}>
      <h2>{title}</h2>
      <p>{amount} €</p>
    </article>
  );
}`,
            },
          },
          {
            type: 'points',
            items: [
              'Les props sont **en lecture seule** : un composant ne modifie jamais ses props.',
              '`highlight` seul vaut `true`. Les valeurs par défaut vont dans la déstructuration.',
              'Une fonction en prop (`onOpen`) permet à l’enfant de **prévenir** le parent, comme un événement custom jQuery.',
            ],
          },
          {
            type: 'quiz',
            question: 'Un enfant veut changer une valeur qui vient de ses props. Que fait-il ?',
            choices: [
              'Il modifie `props.value` directement',
              'Il appelle une fonction reçue en prop, et le parent met à jour son état',
              'Il passe par `document.querySelector`',
              'Il copie la prop dans un useState et oublie le parent',
            ],
            answer: 1,
            explain: 'Les données descendent, les événements remontent. Le parent possède l’état et donne à l’enfant un callback pour le changer.',
          },
        ],
      },
      {
        id: 'props-2',
        title: 'children : adieu les blocks',
        minutes: 6,
        steps: [
          {
            type: 'text',
            body: "En Twig, pour une mise en page réutilisable, tu utilises `{% embed %}` et des `{% block %}`. En React, un composant reçoit ce que tu mets entre ses balises dans la prop **`children`**. Pour plusieurs zones, tu passes des éléments JSX en props.",
          },
          {
            type: 'compare',
            title: 'Une modale',
            before: {
              label: 'Avant · Twig', file: 'modal.html.twig', lang: 'twig', tone: 'legacy',
              code: `<div class="modal">
  <header>{% block title %}{% endblock %}</header>
  <div class="body">{% block body %}{% endblock %}</div>
</div>

{% embed 'modal.html.twig' %}
  {% block title %}Confirmer{% endblock %}
  {% block body %}Supprimer ce bénéficiaire ?{% endblock %}
{% endembed %}`,
            },
            after: {
              label: 'Après · React 19', file: 'Modal.jsx', lang: 'jsx', tone: 'react',
              code: `function Modal({ title, children }) {
  return (
    <div className="modal">
      <header>{title}</header>
      <div className="body">{children}</div>
    </div>
  );
}

<Modal title={<strong>Confirmer</strong>}>
  Supprimer ce bénéficiaire ?
</Modal>`,
            },
          },
          {
            type: 'points',
            items: [
              '`children` peut contenir du texte, des éléments ou d’autres composants.',
              'Pour plusieurs « slots », passe du JSX en props (`title`, `footer`…).',
              'La **composition** remplace l’héritage : on assemble de petits composants au lieu d’étendre un gros template.',
            ],
          },
          {
            type: 'quiz',
            question: 'Que reçoit `Modal` dans `children` ici ?',
            code: '<Modal title="A"><p>B</p><p>C</p></Modal>',
            choices: ['Seulement le premier <p>', 'Les deux <p>', 'La chaîne "A"', 'undefined'],
            answer: 1,
            explain: 'Tout ce qui est entre les balises arrive dans `children` : ici les deux paragraphes. `"A"` arrive dans `title`.',
          },
        ],
      },
      {
        id: 'props-3',
        title: 'Remonter l’état',
        minutes: 7,
        steps: [
          {
            type: 'text',
            body: "Deux composants frères doivent partager une donnée ? Avec jQuery, tu les synchronisais à la main. En React, tu **remontes l'état** dans leur parent commun, qui le redistribue en props.",
          },
          {
            type: 'code',
            title: 'Une recherche dans un catalogue',
            code: {
              label: 'React 19', file: 'Catalogue.jsx', lang: 'jsx', tone: 'react',
              code: `function Catalogue({ produits }) {
  const [query, setQuery] = useState('');
  const visibles = produits.filter((p) =>
    p.nom.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <SearchBar value={query} onChange={setQuery} />
      <ResultCount n={visibles.length} />
      <ProductList items={visibles} />
    </>
  );
}`,
            },
            caption: 'Une seule source de vérité : `query`. `visibles` est calculé à chaque rendu, pas stocké.',
          },
          {
            type: 'points',
            items: [
              'Place l’état dans le plus proche parent commun des composants qui en ont besoin.',
              'Ce qui se calcule à partir de l’état ou des props ne va **pas** dans un useState.',
              'Si une prop traverse 4 niveaux, pense à la composition (`children`) ou à un Context.',
            ],
          },
          {
            type: 'quiz',
            question: 'Où ranger `visibles`, la liste filtrée ?',
            choices: [
              'Dans un second useState, mis à jour par un useEffect',
              'Dans une variable calculée pendant le rendu',
              'Dans une variable globale',
              'Dans le localStorage',
            ],
            answer: 1,
            explain: 'C’est une donnée dérivée. La calculer au rendu évite les états désynchronisés. Si le calcul coûte cher, `useMemo` (ou le React Compiler) s’en charge.',
          },
        ],
      },
    ],
  },
  {
    id: 'effects',
    title: 'useEffect sans douleur',
    subtitle: 'Synchroniser, pas réagir',
    color: 'teal',
    lessons: [
      {
        id: 'effects-1',
        title: 'Un effet, c’est quoi ?',
        minutes: 6,
        steps: [
          {
            type: 'text',
            body: "Le rendu d'un composant doit rester **pur** : à props et état égaux, même JSX, sans toucher au monde extérieur.\n\nUn effet, c'est la porte de sortie pour se **synchroniser** avec un système externe : une API du navigateur, un plugin jQuery, un WebSocket, un abonnement.",
          },
          {
            type: 'code',
            title: 'Le plus petit effet du monde',
            code: {
              label: 'React 19', file: 'PageTitle.jsx', lang: 'jsx', tone: 'react',
              code: `function PageTitle({ title }) {
  useEffect(() => {
    document.title = title;
  }, [title]);

  return <h1>{title}</h1>;
}`,
            },
            caption: 'Le tableau `[title]` : l’effet se relance seulement quand `title` change.',
          },
          {
            type: 'points',
            items: [
              'Le corps du composant s’exécute à **chaque** rendu : pas d’appel réseau ni d’abonnement à cet endroit.',
              '`useEffect` s’exécute **après** l’affichage, une fois le DOM à jour.',
              'Pense « synchronisation », pas « cycle de vie » : l’effet démarre, puis s’arrête quand ses dépendances changent ou que le composant disparaît.',
            ],
          },
          {
            type: 'quiz',
            question: 'Quand s’exécute un effet sans tableau de dépendances ?',
            code: 'useEffect(() => { … });',
            choices: ['Une seule fois, au montage', 'Après chaque rendu', 'Jamais', 'Uniquement au démontage'],
            answer: 1,
            explain: 'Sans tableau, React relance l’effet après chaque rendu. `[]` = au montage seulement. `[a, b]` = quand `a` ou `b` change.',
          },
        ],
      },
      {
        id: 'effects-2',
        title: 'Du $(fn) à useEffect',
        minutes: 8,
        steps: [
          {
            type: 'text',
            body: 'Avant, tu branchais tout au chargement de la page et tu ne débranchais jamais. En React, chaque composant déclare ses effets, React les lance après le rendu et les **nettoie** quand le composant disparaît.',
          },
          {
            type: 'compare',
            title: 'Charger un profil',
            before: {
              label: 'Avant · Legacy', file: 'profil.twig + profil.js', lang: 'js', tone: 'legacy',
              code: `// profil.html.twig
<h1 id="name">{{ user.name }}</h1>

// profil.js
$(function () {
  $.get('/api/user', function (u) {
    $('#name').text(u.name);
  });
  $(window).on('resize', resize);
});`,
            },
            after: {
              label: 'Après · React 19', file: 'Profil.jsx', lang: 'jsx', tone: 'react',
              code: `function Profil() {
  const [user, setUser] = useState();

  useEffect(() => {
    fetchUser().then(setUser);
    addEventListener('resize', resize);
    return () =>
      removeEventListener('resize', resize);
  }, []);

  return <h1>{user?.name}</h1>;
}`,
            },
            caption: 'L’effet vit avec le composant : il démarre au montage et se nettoie au démontage.',
          },
          {
            type: 'points',
            items: [
              'Le tableau `[]` : l’effet ne tourne qu’au montage.',
              'Ce que l’effet lit (props, état) doit être dans les dépendances.',
              'Le **return** fait le ménage : fini les listeners fantômes.',
            ],
          },
          {
            type: 'quiz',
            question: 'Quand l’effet ci-dessous s’exécute-t-il ?',
            code: 'useEffect(() => save(draft), [draft]);',
            choices: ['Une seule fois, au montage', 'À chaque rendu', 'Au montage, puis quand draft change', 'Uniquement au démontage'],
            answer: 2,
            explain: 'React lance l’effet au montage, puis à chaque rendu où `draft` a changé (comparaison avec `Object.is`).',
          },
          {
            type: 'quiz',
            question: 'En développement, avec StrictMode, ton effet s’exécute deux fois au montage. Pourquoi ?',
            choices: [
              'C’est un bug de React',
              'React monte, démonte et remonte pour vérifier ton cleanup',
              'Le navigateur charge la page deux fois',
              'Parce que le tableau de dépendances est vide',
            ],
            answer: 1,
            explain: 'C’est voulu, et seulement en dev. Si l’effet se nettoie bien, l’utilisateur ne voit aucune différence.',
          },
        ],
      },
      {
        id: 'effects-3',
        title: 'Tu n’as (souvent) pas besoin d’effet',
        minutes: 7,
        steps: [
          {
            type: 'text',
            body: "Piège classique quand on vient de jQuery : utiliser useEffect pour « réagir » à tout changement. La plupart du temps, ce n'est pas une synchronisation externe : c'est un **calcul**, ou la réaction à un **événement**.",
          },
          {
            type: 'compare',
            before: {
              label: 'À éviter', file: 'Panier.jsx', lang: 'jsx', tone: 'legacy',
              code: `const [items, setItems] = useState([]);
const [total, setTotal] = useState(0);

useEffect(() => {
  setTotal(items.reduce((s, i) => s + i.prix, 0));
}, [items]);

useEffect(() => {
  if (submitted) toast('Envoyé !');
}, [submitted]);`,
            },
            after: {
              label: 'Mieux', file: 'Panier.jsx', lang: 'jsx', tone: 'react',
              code: `const [items, setItems] = useState([]);
const total = items.reduce((s, i) => s + i.prix, 0);

function handleSubmit() {
  send(items);
  toast('Envoyé !');
}`,
            },
            caption: 'Moins d’états, moins de rendus, zéro désynchronisation.',
          },
          {
            type: 'points',
            items: [
              'Donnée dérivée : calcule-la pendant le rendu.',
              'Réaction à une action de l’utilisateur : mets-la dans le handler de l’événement.',
              'Réinitialiser un composant quand une prop change : donne-lui une `key` différente.',
            ],
          },
          {
            type: 'quiz',
            question: 'Lequel de ces cas justifie vraiment un useEffect ?',
            choices: [
              'Calculer un prix TTC à partir du HT',
              'Envoyer un formulaire au clic',
              'S’abonner à un WebSocket tant que le chat est affiché',
              'Mettre un nom en majuscules',
            ],
            answer: 2,
            explain: 'Le WebSocket est un système externe à ouvrir et fermer avec le composant. Les autres cas sont des calculs ou des événements.',
          },
        ],
      },
    ],
  },
  {
    id: 'hooks',
    title: 'Hooks utiles',
    subtitle: 'useRef, custom hooks et mémo',
    color: 'lilac',
    lessons: [
      {
        id: 'hooks-1',
        title: 'useRef : ton $(\'#id\') apprivoisé',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'Quand il faut vraiment toucher au DOM',
            body: 'En jQuery, tu attrapes un élément avec `$(\'#email\')` puis tu agis dessus. En React, le DOM appartient à React… sauf pour quelques besoins précis : donner le focus, mesurer une taille, brancher une lib externe (un graphique, une carte). Pour ça, il y a **`useRef`**.',
          },
          {
            type: 'compare',
            title: 'Focus sur le champ en erreur',
            before: {
              label: 'Avant · Legacy',
              file: 'form.js',
              lang: 'js',
              tone: 'legacy',
              code: `$('#form').on('submit', function (e) {
  if (!$('#email').val()) {
    e.preventDefault();
    $('#email').addClass('error').focus();
  }
});`,
            },
            after: {
              label: 'Après · React 19',
              file: 'Form.jsx',
              lang: 'jsx',
              tone: 'react',
              code: `function Form() {
  const email = useRef(null);
  const [error, setError] = useState(false);

  function submit(e) {
    if (!email.current.value) {
      e.preventDefault();
      setError(true);
      email.current.focus();
    }
  }

  return (
    <form onSubmit={submit}>
      <input ref={email} className={error ? 'error' : ''} />
    </form>
  );
}`,
            },
            caption: 'La classe passe par l’état ; seul le focus, impératif, passe par la ref.',
          },
          {
            type: 'code',
            title: 'Passer une ref à ton propre composant',
            body: 'Avant React 19, il fallait envelopper le composant dans `forwardRef`. Maintenant, `ref` arrive dans les props comme les autres.',
            code: {
              label: 'React 19',
              file: 'TextField.jsx',
              lang: 'jsx',
              tone: 'react',
              code: `function TextField({ label, ref }) {
  return (
    <label>
      {label}
      <input ref={ref} />
    </label>
  );
}

// Ailleurs
const field = useRef(null);
<TextField label="Email" ref={field} />;`,
            },
          },
          {
            type: 'points',
            title: 'À retenir',
            items: [
              '`ref.current` pointe vers le nœud DOM une fois le composant affiché.',
              'Modifier `ref.current` ne déclenche **aucun** rendu : parfait pour un timer ou une instance de plugin.',
              'React 19 : `ref` est une prop comme les autres, plus besoin de `forwardRef`.',
            ],
          },
          {
            type: 'quiz',
            question: 'Tu stockes l’id d’un `setInterval` pour pouvoir l’arrêter plus tard. Que choisis-tu ?',
            choices: ['useState', 'useRef', 'une variable `let` dans le composant', 'un Context'],
            answer: 1,
            explain: 'Une variable locale est recréée à chaque rendu, et un état provoquerait un rendu inutile. `useRef` garde la valeur entre les rendus sans re-rendre.',
          },
          {
            type: 'fill',
            title: 'Un champ recherche qui prend le focus',
            code: `function Search() {
  const input = ___(null);

  useEffect(() => {
    input.___.focus();
  }, []);

  return <input ___={input} />;
}`,
            blanks: [
              ['useState', 'useRef', 'useMemo'],
              ['current', 'value', 'node'],
              ['id', 'key', 'ref'],
            ],
            answers: [1, 0, 2],
            explain: '`useRef(null)` crée la boîte, `ref={input}` la remplit avec le nœud DOM, et `input.current` y donne accès une fois le composant affiché.',
          },
        ],
      },
      {
        id: 'hooks-2',
        title: 'Custom hooks : tes plugins jQuery',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Ranger la logique, pas le HTML',
            body: 'Tu avais sûrement des plugins jQuery maison ou un `utils.js` copié d’une page à l’autre. En React, la logique réutilisable **avec état** se range dans un **custom hook** : une fonction dont le nom commence par `use` et qui appelle d’autres hooks.',
          },
          {
            type: 'compare',
            title: 'Savoir si on est sur mobile',
            before: {
              label: 'Avant · Legacy',
              file: 'header.js',
              lang: 'js',
              tone: 'legacy',
              code: `var isMobile = $(window).width() < 768;
$(window).on('resize', function () {
  isMobile = $(window).width() < 768;
  $('#menu').toggle(!isMobile);
});

// sidebar.js : le même code, copié-collé`,
            },
            after: {
              label: 'Après · React 19',
              file: 'useIsMobile.js',
              lang: 'jsx',
              tone: 'react',
              code: `function useIsMobile() {
  const [mobile, setMobile] = useState(() => innerWidth < 768);

  useEffect(() => {
    const onResize = () => setMobile(innerWidth < 768);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);

  return mobile;
}

function Header() {
  const mobile = useIsMobile();
  return mobile ? <BurgerMenu /> : <Menu />;
}`,
            },
            caption: 'Chaque composant qui appelle `useIsMobile()` a son propre état : on partage la logique, pas la valeur.',
          },
          {
            type: 'points',
            title: 'À retenir',
            items: [
              'Un custom hook commence **toujours** par `use` : c’est ainsi que React et le linter vérifient les règles des hooks.',
              'Il peut utiliser `useState`, `useEffect`, d’autres custom hooks… et renvoyer ce qu’il veut.',
              'Deux composants qui l’appellent ne partagent **pas** l’état. Pour partager une valeur, c’est un Context.',
            ],
          },
          {
            type: 'quiz',
            question: 'Deux composants appellent `useIsMobile()`. Ils…',
            choices: ['partagent le même état', 'ont chacun leur propre état', 'provoquent une erreur', 'doivent être dans le même fichier'],
            answer: 1,
            explain: 'Un custom hook partage la logique, pas les données : chaque appel a ses propres `useState` et `useEffect`.',
          },
          {
            type: 'fill',
            title: 'Un état qui survit au rechargement',
            code: `function ___(key, initial) {
  const [value, setValue] = useState(
    () => JSON.parse(localStorage.getItem(key)) ?? initial
  );

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [___]);

  return [value, ___];
}`,
            blanks: [
              ['useLocalStorage', 'localStorageHook', 'getStorage'],
              ['value', 'key, value', 'initial'],
              ['value', 'initial', 'setValue'],
            ],
            answers: [0, 1, 2],
            explain: 'Le nom commence par `use`, l’effet resynchronise quand `key` ou `value` change, et on renvoie la paire `[valeur, setter]` comme `useState`.',
          },
        ],
      },
      {
        id: 'hooks-3',
        title: 'Mémo et React Compiler',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'Éviter le travail en double',
            body: 'Un rendu, c’est un appel à ta fonction composant : le plus souvent, c’est très rapide. Quand un calcul est lourd, ou qu’un enfant coûteux se re-rend pour rien, on **mémoïse** : `useMemo` pour une valeur, `useCallback` pour une fonction, `memo` pour un composant. Bonne nouvelle : le **React Compiler** le fait pour toi.',
          },
          {
            type: 'code',
            title: 'Les trois outils',
            code: {
              label: 'React 19',
              file: 'Catalogue.jsx',
              lang: 'jsx',
              tone: 'react',
              code: `function Catalogue({ products, query }) {
  // Recalculé seulement si products ou query change.
  const visible = useMemo(
    () => products.filter((p) => p.name.includes(query)),
    [products, query]
  );

  // Même fonction d'un rendu à l'autre.
  const onPick = useCallback((id) => track('pick', id), []);

  return <ProductList items={visible} onPick={onPick} />;
}

// Ne se re-rend que si ses props changent.
const ProductList = memo(function ProductList({ items, onPick }) {
  /* ... */
});`,
            },
            caption: 'Avec le React Compiler activé, tu écris la version simple : il ajoute ces mémos là où ils servent.',
          },
          {
            type: 'points',
            title: 'À retenir',
            items: [
              'Mesure avant d’optimiser : le Profiler des React DevTools montre ce qui se re-rend.',
              '`useMemo` et `useCallback` prennent un tableau de dépendances, comme `useEffect`.',
              'Avec le React Compiler, garde ces outils pour les cas qu’il ne peut pas deviner (lib externe, identité exigée).',
            ],
          },
          {
            type: 'quiz',
            question: 'Le React Compiler est activé. Que fais-tu d’un `useMemo` autour d’un petit `filter` ?',
            choices: ['Rien, il est obligatoire', 'Tu peux l’enlever : le compilateur mémoïse déjà', 'Tu le remplaces par useEffect', 'Tu le mets dans un Context'],
            answer: 1,
            explain: 'Le compilateur analyse ton composant et mémoïse automatiquement. Les mémos manuels deviennent l’exception.',
          },
          {
            type: 'fill',
            title: 'Un total qui ne se recalcule pas pour rien',
            code: `const total = ___(
  () => cart.reduce((sum, item) => sum + item.price, 0),
  [___]
);`,
            blanks: [
              ['useCallback', 'useMemo', 'useEffect'],
              ['cart', 'total', 'sum'],
            ],
            answers: [1, 0],
            explain: '`useMemo` garde la valeur calculée tant que `cart` ne change pas. `useCallback` mémoïse une fonction, pas son résultat.',
          },
        ],
      },
    ],
  },
  {
    id: 'context',
    title: 'Context et état partagé',
    subtitle: 'Fini les variables globales',
    color: 'mint',
    lessons: [
      {
        id: 'context-1',
        title: 'Partager une valeur sans la faire descendre',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Ton app.user de Twig',
            body: 'Dans Twig, `app.user` est disponible dans tous les templates. En jQuery, tu avais peut-être un `window.APP` ou des `data-*` sur le `<body>`. En React, passer une prop sur cinq niveaux devient vite pénible (le *prop drilling*). Le **Context** rend une valeur lisible par tout un sous-arbre.',
          },
          {
            type: 'compare',
            title: 'Un thème clair ou sombre',
            before: {
              label: 'Avant · Legacy',
              file: 'base.html.twig',
              lang: 'twig',
              tone: 'legacy',
              code: `<body data-theme="{{ app.user.theme }}">

{# n'importe quel include #}
{% if app.user.theme == 'dark' %}…{% endif %}

<script>
  var theme = $('body').data('theme');
</script>`,
            },
            after: {
              label: 'Après · React 19',
              file: 'App.jsx',
              lang: 'jsx',
              tone: 'react',
              code: `const ThemeContext = createContext('light');

function App() {
  const [theme, setTheme] = useState('dark');
  return (
    <ThemeContext value={theme}>
      <Page />
    </ThemeContext>
  );
}

// N'importe où dans <Page />, sans prop intermédiaire
function Button() {
  const theme = use(ThemeContext);
  return <button className={'btn-' + theme}>OK</button>;
}`,
            },
            caption: 'React 19 : `<ThemeContext value>` suffit, plus besoin de `.Provider`. Et `use()` peut même être appelé dans un `if`.',
          },
          {
            type: 'points',
            title: 'À retenir',
            items: [
              '`createContext(valeurParDéfaut)` crée le canal.',
              '`<MonContext value={…}>` fournit la valeur à tout ce qu’il contient.',
              '`use(MonContext)` (ou `useContext`) la lit. Quand la valeur change, les lecteurs se re-rendent.',
              'Réserve-le aux valeurs vraiment globales : thème, utilisateur connecté, langue.',
            ],
          },
          {
            type: 'quiz',
            question: 'Un composant lit `use(ThemeContext)` mais aucun `<ThemeContext>` n’est au-dessus de lui. Il reçoit…',
            choices: ['undefined', 'une erreur', 'la valeur par défaut passée à `createContext`', 'null'],
            answer: 2,
            explain: 'Sans fournisseur au-dessus, React utilise la valeur par défaut de `createContext(...)`.',
          },
          {
            type: 'fill',
            title: 'L’utilisateur connecté partout',
            code: `const UserContext = ___(null);

function App({ user }) {
  return (
    <UserContext ___={user}>
      <Header />
    </UserContext>
  );
}

function Header() {
  const user = ___(UserContext);
  return <p>Bonjour {user.name}</p>;
}`,
            blanks: [
              ['useState', 'createContext', 'useContext'],
              ['user', 'data', 'value'],
              ['useRef', 'use', 'createContext'],
            ],
            answers: [1, 2, 1],
            explain: '`createContext` crée le canal, la prop `value` du fournisseur le remplit, et `use(UserContext)` le lit n’importe où en dessous.',
          },
        ],
      },
      {
        id: 'context-2',
        title: 'useReducer : un mini-store',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Quand l’état devient une histoire',
            body: 'Un panier, un formulaire en plusieurs étapes : quand plusieurs `useState` bougent ensemble, la logique s’éparpille. `useReducer` la centralise : tu **décris l’action** (`dispatch({ type: \'add\' })`) et une fonction pure calcule le nouvel état. Comme tes `$(document).trigger(\'cart:add\')`, mais en ordre.',
          },
          {
            type: 'compare',
            title: 'Un panier',
            before: {
              label: 'Avant · Legacy',
              file: 'cart.js',
              lang: 'js',
              tone: 'legacy',
              code: `$(document).on('cart:add', function (e, item) {
  cart.push(item);
  $('#count').text(cart.length);
});
$(document).on('cart:clear', function () {
  cart = [];
  $('#count').text(0);
});

$(document).trigger('cart:add', [product]);`,
            },
            after: {
              label: 'Après · React 19',
              file: 'Shop.jsx',
              lang: 'jsx',
              tone: 'react',
              code: `function cartReducer(cart, action) {
  switch (action.type) {
    case 'add':
      return [...cart, action.item];
    case 'clear':
      return [];
  }
}

function Shop({ product }) {
  const [cart, dispatch] = useReducer(cartReducer, []);
  return (
    <>
      <span>{cart.length}</span>
      <button onClick={() => dispatch({ type: 'add', item: product })}>Ajouter</button>
      <button onClick={() => dispatch({ type: 'clear' })}>Vider</button>
    </>
  );
}`,
            },
            caption: 'Le reducer renvoie toujours un **nouvel** état sans modifier l’ancien : `[...cart, item]`, jamais `cart.push`.',
          },
          {
            type: 'points',
            title: 'À retenir',
            items: [
              '`useReducer(reducer, étatInitial)` renvoie `[état, dispatch]`.',
              'Le reducer est une fonction pure : même état + même action = même résultat. Facile à tester.',
              'Combine-le avec un Context pour partager `état` et `dispatch` dans toute l’app : c’est un mini Redux.',
            ],
          },
          {
            type: 'quiz',
            question: 'Dans un reducer, pourquoi éviter `cart.push(item); return cart;` ?',
            choices: ['push est trop lent', 'React compare les références : même tableau = pas de rendu', 'C’est interdit en JavaScript', 'Ça vide le panier'],
            answer: 1,
            explain: 'Le tableau renvoyé est le même qu’avant, donc React considère que rien n’a changé. Renvoie toujours une copie.',
          },
          {
            type: 'fill',
            title: 'Un compteur avec reducer',
            code: `function counter(state, ___) {
  switch (action.type) {
    case 'inc':
      return state ___ 1;
    case 'reset':
      return 0;
  }
}

const [count, ___] = useReducer(counter, 0);`,
            blanks: [
              ['props', 'action', 'event'],
              ['+', '+=', '++'],
              ['setCount', 'dispatch', 'reducer'],
            ],
            answers: [1, 0, 1],
            explain: 'Le reducer reçoit `(state, action)` et renvoie une nouvelle valeur (`state + 1`, sans modifier `state`). `useReducer` renvoie `[état, dispatch]`.',
          },
        ],
      },
    ],
  },
  {
    id: 'forms',
    title: 'Formulaires contrôlés',
    subtitle: 'De .val() aux Actions React 19',
    color: 'peach',
    lessons: [
      {
        id: 'forms-1',
        title: 'Inputs contrôlés vs .val()',
        minutes: 6,
        steps: [
          {
            type: 'text',
            body: "Avec jQuery, la valeur vit dans le DOM et tu la lis avec `.val()` quand tu en as besoin. Un input **contrôlé** garde sa valeur dans l'état React : l'input affiche l'état, et chaque frappe le met à jour.",
          },
          {
            type: 'compare',
            title: 'Valider un email',
            before: {
              label: 'Avant · jQuery', file: 'newsletter.js', lang: 'js', tone: 'legacy',
              code: `$('#email').on('input', function () {
  var ok = /@/.test($(this).val());
  $('#submit').prop('disabled', !ok);
  $('.error').toggle(!ok);
});`,
            },
            after: {
              label: 'Après · React 19', file: 'Newsletter.jsx', lang: 'jsx', tone: 'react',
              code: `function Newsletter() {
  const [email, setEmail] = useState('');
  const ok = email.includes('@');

  return (
    <form>
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {!ok && <p className="error">Email invalide</p>}
      <button disabled={!ok}>S'inscrire</button>
    </form>
  );
}`,
            },
          },
          {
            type: 'points',
            items: [
              '`value` + `onChange` = contrôlé. `defaultValue` seul = non contrôlé : le DOM garde la valeur.',
              'Bouton désactivé, message d’erreur : tout se **déduit** de l’état.',
              'Pour les gros formulaires, une lib comme React Hook Form évite un rendu par frappe.',
            ],
          },
          {
            type: 'quiz',
            question: 'Tu écris `<input value={name} />` sans `onChange`. Que se passe-t-il ?',
            choices: [
              'L’input fonctionne normalement',
              'L’input reste figé et React affiche un warning',
              'React plante',
              'La valeur est ignorée',
            ],
            answer: 1,
            explain: 'React impose la valeur de l’état à chaque rendu. Sans `onChange`, rien ne la change : l’input est figé, et React te conseille `readOnly` ou `defaultValue`.',
          },
        ],
      },
      {
        id: 'forms-2',
        title: 'React 19 : les Actions de formulaire',
        minutes: 8,
        steps: [
          {
            type: 'text',
            body: "React 19 ramène une idée très Symfony : un formulaire déclenche une **action**. Tu passes une fonction (même async) à `action`, React gère l'état d'envoi, et `useActionState` te donne le résultat.",
          },
          {
            type: 'code',
            code: {
              label: 'React 19', file: 'Inscription.jsx', lang: 'jsx', tone: 'react',
              code: `async function inscrire(prevState, formData) {
  const email = formData.get('email');
  const res = await api.subscribe(email);
  return res.ok ? { ok: true } : { error: res.message };
}

function Inscription() {
  const [state, formAction, isPending] =
    useActionState(inscrire, null);

  return (
    <form action={formAction}>
      <input name="email" type="email" required />
      <button disabled={isPending}>
        {isPending ? 'Envoi…' : "S'inscrire"}
      </button>
      {state?.error && <p className="error">{state.error}</p>}
    </form>
  );
}`,
            },
            caption: 'Pas de `preventDefault`, pas d’état `loading` à gérer : React s’en occupe.',
          },
          {
            type: 'points',
            items: [
              'L’action reçoit un `FormData`, comme un contrôleur Symfony reçoit sa Request.',
              '`isPending` vaut `true` pendant l’envoi : parfait pour désactiver le bouton.',
              '`useFormStatus` permet à un bouton enfant de connaître l’état du formulaire parent.',
            ],
          },
          {
            type: 'quiz',
            question: 'Que renvoie `useActionState` ?',
            choices: ['[state, setState]', '[state, formAction, isPending]', 'Une Promise', '{ data, error }'],
            answer: 1,
            explain: 'L’état renvoyé par la dernière action, l’action à brancher sur `<form action>`, et un booléen d’envoi en cours.',
          },
        ],
      },
    ],
  },
  {
    id: 'fetching',
    title: 'Data fetching moderne',
    subtitle: 'Cache, Suspense et use()',
    color: 'yellow',
    lessons: [
      {
        id: 'fetching-1',
        title: 'Fetch dans un effet : les pièges',
        minutes: 7,
        steps: [
          {
            type: 'text',
            body: "Premier réflexe : `fetch` dans un `useEffect`. Ça marche, mais attention aux **race conditions** : si l'utilisateur change vite de profil, une vieille réponse peut arriver après la nouvelle et l'écraser.",
          },
          {
            type: 'code',
            code: {
              label: 'React 19', file: 'Profil.jsx', lang: 'jsx', tone: 'react',
              code: `function Profil({ userId }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    let ignore = false;
    fetch(\`/api/users/\${userId}\`)
      .then((r) => r.json())
      .then((data) => {
        if (!ignore) setUser(data);
      });
    return () => {
      ignore = true;
    };
  }, [userId]);

  if (!user) return <Spinner />;
  return <h1>{user.name}</h1>;
}`,
            },
            caption: 'Le cleanup marque la requête précédente comme obsolète.',
          },
          {
            type: 'points',
            items: [
              'Sans le flag `ignore`, c’est la dernière réponse **arrivée** qui gagne, pas la dernière demandée.',
              'Il manque encore le cache, les retries, la revalidation, la déduplication…',
              'C’est pour ça qu’en vrai projet on prend une lib (TanStack Query) ou le framework (Next.js).',
            ],
          },
          {
            type: 'quiz',
            question: '`userId` passe de 1 à 2, puis la réponse de 1 arrive en dernier. Sans le flag `ignore`, qu’affiche le composant ?',
            choices: ['L’utilisateur 2', 'L’utilisateur 1', 'Un spinner', 'Une erreur'],
            answer: 1,
            explain: 'La réponse de 1 appelle `setUser` en dernier et écrase celle de 2. Le flag `ignore` passé à `true` par le cleanup l’en empêche.',
          },
        ],
      },
      {
        id: 'fetching-2',
        title: 'TanStack Query et use()',
        minutes: 8,
        steps: [
          {
            type: 'text',
            body: "TanStack Query gère cache, chargement, erreurs et revalidation : tu décris **quoi** charger avec une clé, il s'occupe du **comment**. React 19 apporte aussi `use()`, qui lit une Promise directement pendant le rendu, avec Suspense pour le chargement.",
          },
          {
            type: 'compare',
            before: {
              label: 'TanStack Query', file: 'Profil.jsx', lang: 'jsx', tone: 'react',
              code: `function Profil({ userId }) {
  const { data, isPending, error } = useQuery({
    queryKey: ['user', userId],
    queryFn: () =>
      fetch(\`/api/users/\${userId}\`).then((r) => r.json()),
  });

  if (isPending) return <Spinner />;
  if (error) return <Erreur />;
  return <h1>{data.name}</h1>;
}`,
            },
            after: {
              label: 'React 19 · use()', file: 'Profil.jsx', lang: 'jsx', tone: 'react',
              code: `function Profil({ userPromise }) {
  const user = use(userPromise);
  return <h1>{user.name}</h1>;
}

<Suspense fallback={<Spinner />}>
  <Profil userPromise={userPromise} />
</Suspense>`,
            },
          },
          {
            type: 'points',
            items: [
              'La `queryKey` identifie la donnée en cache : même clé = même donnée partagée.',
              '`use()` suspend le composant tant que la Promise n’est pas résolue ; le `<Suspense>` parent affiche le fallback.',
              'Ne crée pas la Promise dans le composant qui appelle `use()` : elle serait recréée à chaque rendu.',
            ],
          },
          {
            type: 'quiz',
            question: 'Avec `use(promise)`, qui affiche le loader ?',
            choices: ['Le composant lui-même, avec un if', 'Le `<Suspense>` parent le plus proche', 'Le navigateur', 'Un useEffect'],
            answer: 1,
            explain: 'Le composant « suspend » et React remonte jusqu’au `<Suspense>` le plus proche, qui affiche son `fallback`.',
          },
        ],
      },
    ],
  },
  {
    id: 'rsc',
    title: 'Server Components',
    subtitle: 'Le rendu serveur, version React',
    color: 'lilac',
    lessons: [
      {
        id: 'rsc-1',
        title: 'Le retour du rendu serveur',
        minutes: 7,
        steps: [
          {
            type: 'text',
            body: "Bonne nouvelle : tu connais déjà le principe. Un **Server Component** s'exécute sur le serveur, lit la base ou une API directement, et envoie le résultat au navigateur **sans son code JS**. Exactement comme un template Twig rendu par Symfony.",
          },
          {
            type: 'compare',
            title: 'Une fiche produit',
            before: {
              label: 'Avant · Symfony', file: 'ProduitController.php', lang: 'php', tone: 'legacy',
              code: `public function show(int $id): Response
{
    $produit = $this->repo->find($id);

    return $this->render('produit.html.twig', [
        'produit' => $produit,
    ]);
}`,
            },
            after: {
              label: 'Après · Next.js', file: 'app/produit/[id]/page.jsx', lang: 'jsx', tone: 'react',
              code: `export default async function Page({ params }) {
  const { id } = await params;
  const produit = await db.produit.find(id);

  return (
    <article>
      <h1>{produit.nom}</h1>
      <AddToCart id={produit.id} />
    </article>
  );
}`,
            },
            caption: 'Un composant async qui lit la base : impossible côté client, naturel côté serveur.',
          },
          {
            type: 'points',
            items: [
              'Dans le Next.js App Router, un composant est un Server Component par défaut.',
              'Pas de `useState`, pas de `useEffect`, pas d’événements dans un Server Component.',
              'Son code ne part pas dans le bundle : le navigateur télécharge moins de JS.',
            ],
          },
          {
            type: 'quiz',
            question: 'Lequel de ces éléments est interdit dans un Server Component ?',
            choices: ['`await db.query()`', '`onClick={…}`', 'Lire une variable d’environnement secrète', 'Rendre un Client Component'],
            answer: 1,
            explain: 'Un Server Component ne tourne pas dans le navigateur, il ne peut donc pas écouter un clic. On délègue l’interactivité à un Client Component.',
          },
        ],
      },
      {
        id: 'rsc-2',
        title: '\'use client\' et Server Actions',
        minutes: 8,
        steps: [
          {
            type: 'text',
            body: "Pour l'interactivité, tu marques un fichier avec `'use client'` : ce composant et ses imports partent dans le bundle navigateur. Dans l'autre sens, une **Server Action** (`'use server'`) est une fonction serveur que le client peut appeler, souvent depuis un formulaire.",
          },
          {
            type: 'compare',
            before: {
              label: 'Client Component', file: 'AddToCart.jsx', lang: 'jsx', tone: 'react',
              code: `'use client';
import { useState } from 'react';
import { ajouterAuPanier } from './actions';

export function AddToCart({ id }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={async () => {
      await ajouterAuPanier(id);
      setOk(true);
    }}>
      {ok ? 'Ajouté ✓' : 'Ajouter'}
    </button>
  );
}`,
            },
            after: {
              label: 'Server Action', file: 'actions.js', lang: 'js', tone: 'react',
              code: `'use server';

export async function ajouterAuPanier(id) {
  const session = await getSession();
  await db.panier.add(session.userId, id);
  revalidatePath('/panier');
}`,
            },
          },
          {
            type: 'points',
            items: [
              '`\'use client\'` marque une **frontière** : tout ce qui est importé en dessous devient client.',
              'Garde les Client Components petits et le plus bas possible dans l’arbre.',
              'Une Server Action est un endpoint POST public : valide ses arguments et les droits de l’utilisateur.',
            ],
          },
          {
            type: 'quiz',
            question: 'Une Server Action reçoit un `id` depuis le client. Que dois-tu faire ?',
            choices: [
              'Lui faire confiance, il vient de ton code',
              'Le valider et vérifier les droits de l’utilisateur côté serveur',
              'Le chiffrer côté client',
              'Rien, Next.js le valide pour toi',
            ],
            answer: 1,
            explain: 'N’importe qui peut appeler l’endpoint avec n’importe quel argument. Valide, et vérifie que l’utilisateur a le droit.',
          },
        ],
      },
    ],
  },
  {
    id: 'typescript',
    title: 'TypeScript pour React',
    subtitle: 'Des props qui ne mentent plus',
    color: 'yellow',
    lessons: [
      {
        id: 'typescript-1',
        title: 'Typer ses props',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'Du JavaScript avec une notice',
            body: 'TypeScript, c’est du JavaScript **plus des types**. Ils sont vérifiés par l’éditeur et au build, puis effacés : le navigateur reçoit du JS normal.\n\nEn React, le premier gain est énorme : tu sais **exactement** quelles props un composant attend, et l’éditeur te prévient si tu en oublies une.',
          },
          {
            type: 'compare',
            title: 'Le même badge, typé',
            before: {
              label: 'Avant · JS', file: 'Badge.jsx', lang: 'jsx', tone: 'legacy',
              code: `// Qu'est-ce que size accepte ? Mystère.
function Badge({ label, count, size }) {
  return <span className={size}>{label} {count}</span>;
}`,
            },
            after: {
              label: 'Après · TS', file: 'Badge.tsx', lang: 'jsx', tone: 'react',
              code: `type BadgeProps = {
  label: string;
  count?: number;          // optionnelle
  size: 'sm' | 'lg';       // seulement ces deux valeurs
};

function Badge({ label, count = 0, size }: BadgeProps) {
  return <span className={size}>{label} {count}</span>;
}`,
            },
            caption: 'Le `?` rend une prop optionnelle. `\'sm\' | \'lg\'` est une **union** : toute autre valeur est refusée.',
          },
          {
            type: 'points',
            title: 'Les types que tu croiseras partout',
            items: [
              '`string`, `number`, `boolean` : les bases.',
              '`string[]` ou `Array<string>` : un tableau.',
              '`React.ReactNode` : tout ce qu’on peut afficher, parfait pour `children`.',
              '`() => void` : une fonction (un callback `onClose`, par exemple).',
            ],
          },
          {
            type: 'quiz',
            question: 'Avec ce type, quel appel est refusé par TypeScript ?',
            code: `type Props = { title: string; size: 'sm' | 'lg'; onClose?: () => void };`,
            choices: [
              '<Modal title="Hey" size="sm" />',
              '<Modal title="Hey" size="md" />',
              '<Modal title="Hey" size="lg" onClose={() => {}} />',
              '<Modal size="lg" title="Hey" />',
            ],
            answer: 1,
            explain: '`"md"` ne fait pas partie de l’union `\'sm\' | \'lg\'`. `onClose` est optionnelle et l’ordre des props n’a aucune importance.',
          },
        ],
      },
      {
        id: 'typescript-2',
        title: 'useState et événements typés',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'L’inférence fait la moitié du travail',
            body: 'Avec `useState(0)`, TypeScript **devine** que l’état est un `number`. Pas besoin de l’écrire.\n\nTu ne précises le type que quand la valeur de départ ne suffit pas : un `null` qui deviendra un objet, un tableau vide…',
          },
          {
            type: 'code',
            title: 'Quand préciser le type',
            code: {
              label: 'React 19 · TS', file: 'Profil.tsx', lang: 'jsx', tone: 'react',
              code: `type User = { id: number; name: string };

const [count, setCount] = useState(0);              // number, deviné
const [user, setUser] = useState<User | null>(null); // précisé
const [tags, setTags] = useState<string[]>([]);      // sinon never[]

// Plus tard : TypeScript t'oblige à gérer le null
return <h1>{user ? user.name : 'Invitée'}</h1>;`,
            },
            caption: 'Le `<User | null>` entre chevrons s’appelle un **générique** : tu dis à `useState` ce qu’il va contenir.',
          },
          {
            type: 'fill',
            title: 'Typer un handler',
            body: 'Complète le type de l’événement d’un champ texte.',
            code: `function Search() {
  const [q, setQ] = useState('');
  function onChange(e: React.___<HTMLInputElement>) {
    setQ(e.target.value);
  }
  return <input value={q} onChange={onChange} />;
}`,
            blanks: [['ChangeEvent', 'ClickEvent', 'InputValue', 'FormData']],
            answers: [0],
            explain: '`React.ChangeEvent<HTMLInputElement>` : un changement sur un `<input>`. Pour un clic, ce serait `React.MouseEvent<HTMLButtonElement>`.',
          },
          {
            type: 'quiz',
            question: 'Pourquoi écrire `useState<string[]>([])` plutôt que `useState([])` ?',
            choices: [
              'C’est plus rapide à l’exécution',
              'Sinon TypeScript ne sait pas ce que contiendra le tableau vide',
              'React refuse les tableaux non typés',
              'Ça empêche les re-rendus',
            ],
            answer: 1,
            explain: 'Un `[]` vide ne dit rien de son contenu : TypeScript en fait un `never[]` et refusera d’y ajouter des chaînes. Les types n’existent plus à l’exécution, ils ne changent pas la vitesse.',
          },
        ],
      },
      {
        id: 'typescript-3',
        title: 'Unions et narrowing',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Un état, plusieurs formes',
            body: 'Un chargement a trois états : en cours, réussi, en erreur. Plutôt que trois `useState` qui peuvent se contredire, décris **une seule** valeur qui prend une forme à la fois.\n\nC’est une **union discriminée** : un champ commun (`status`) dit quelle forme on a.',
          },
          {
            type: 'code',
            title: 'Le compilateur suit ton if',
            code: {
              label: 'React 19 · TS', file: 'Commandes.tsx', lang: 'jsx', tone: 'react',
              code: `type State =
  | { status: 'loading' }
  | { status: 'ok'; orders: Order[] }
  | { status: 'error'; message: string };

function Commandes({ state }: { state: State }) {
  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') return <p>{state.message}</p>;
  // Ici, TypeScript sait que state.orders existe
  return <List items={state.orders} />;
}`,
            },
            caption: 'Chaque `if` **rétrécit** le type (narrowing). Impossible de lire `orders` pendant le chargement.',
          },
          {
            type: 'points',
            title: 'Les gestes de narrowing',
            items: [
              '`if (user)` : écarte `null` et `undefined`.',
              '`typeof x === \'string\'` : pour les types de base.',
              '`\'orders\' in state` : vérifie qu’une clé existe.',
              '`x!` force le non-null. À éviter : tu fais taire le compilateur au lieu de le convaincre.',
            ],
          },
          {
            type: 'quiz',
            question: 'Dans la branche `status === \'error\'`, que peut-on lire sans erreur ?',
            choices: ['state.orders', 'state.message', 'state.orders et state.message', 'Rien, il faut un cast'],
            answer: 1,
            explain: 'TypeScript a rétréci `state` à `{ status: \'error\'; message: string }` : seul `message` existe dans cette forme.',
          },
        ],
      },
    ],
  },
  {
    id: 'router',
    title: 'Naviguer avec React Router',
    subtitle: 'Des pages sans rechargement',
    color: 'peach',
    lessons: [
      {
        id: 'router-1',
        title: 'Des routes dans le JSX',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'Fini le rechargement complet',
            body: 'Avec Symfony, chaque clic sur un lien recharge toute la page : le serveur renvoie un nouveau HTML.\n\nDans une appli React, la page reste chargée. **React Router** lit l’URL, affiche le bon composant et met l’historique à jour. Le bouton retour marche, et c’est instantané.',
          },
          {
            type: 'compare',
            title: 'Déclarer ses pages',
            before: {
              label: 'Avant · Symfony', file: 'ProduitController.php', lang: 'php', tone: 'legacy',
              code: `#[Route('/produits/{id}', name: 'produit')]
public function show(int $id): Response
{
    return $this->render('produit.html.twig', [...]);
}`,
            },
            after: {
              label: 'Après · React Router', file: 'App.tsx', lang: 'jsx', tone: 'react',
              code: `import { Routes, Route, Link } from 'react-router';

function App() {
  return (
    <>
      <Link to="/produits/42">Voir le produit</Link>
      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/produits/:id" element={<Produit />} />
      </Routes>
    </>
  );
}`,
            },
            caption: 'Le `{id}` de Symfony devient `:id`. `<Link>` remplace `<a href>` pour naviguer sans recharger.',
          },
          {
            type: 'quiz',
            question: 'Pourquoi utiliser `<Link to="/panier">` plutôt que `<a href="/panier">` ?',
            choices: [
              '`<a>` est interdit en JSX',
              '`<Link>` change de page sans recharger l’appli ni perdre l’état',
              '`<Link>` est plus accessible',
              'Aucune différence',
            ],
            answer: 1,
            explain: 'Un `<a href>` relance tout le chargement : l’état en mémoire est perdu. `<Link>` rend quand même un vrai `<a>`, donc l’accessibilité est la même.',
          },
        ],
      },
      {
        id: 'router-2',
        title: 'Paramètres et navigation',
        minutes: 6,
        steps: [
          {
            type: 'code',
            title: 'Lire l’URL dans un composant',
            code: {
              label: 'React Router', file: 'Produit.tsx', lang: 'jsx', tone: 'react',
              code: `import { useParams, useNavigate, useSearchParams } from 'react-router';

function Produit() {
  const { id } = useParams();          // /produits/42 → "42"
  const [params] = useSearchParams();  // ?couleur=bleu
  const navigate = useNavigate();

  return (
    <>
      <h1>Produit {id} · {params.get('couleur')}</h1>
      <button onClick={() => navigate('/panier')}>Ajouter</button>
    </>
  );
}`,
            },
            caption: 'Les paramètres arrivent toujours en **chaîne** : `Number(id)` si tu as besoin d’un nombre.',
          },
          {
            type: 'fill',
            title: 'Rediriger après un envoi',
            body: 'Après la création, on veut aller sur la fiche du nouvel article.',
            code: `function NouvelArticle() {
  const ___ = useNavigate();
  async function save(data) {
    const article = await api.create(data);
    navigate(\`/articles/\${article.___}\`);
  }
  // …
}`,
            blanks: [['navigate', 'router', 'history', 'redirect'], ['id', 'params', 'path', 'url']],
            answers: [0, 0],
            explain: '`useNavigate()` renvoie une fonction : on l’appelle avec le chemin à ouvrir. C’est l’équivalent du `redirectToRoute` de Symfony, mais côté navigateur.',
          },
          {
            type: 'quiz',
            question: 'Sur `/produits/7?tri=prix`, que vaut `useParams().id` ?',
            choices: ['7 (un nombre)', '"7" (une chaîne)', '"7?tri=prix"', 'undefined'],
            answer: 1,
            explain: 'Les paramètres d’URL sont des chaînes. La query string (`?tri=prix`) se lit à part, avec `useSearchParams`.',
          },
        ],
      },
      {
        id: 'router-3',
        title: 'Layouts imbriqués',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Le block Twig de React Router',
            body: 'En Twig, `base.html.twig` définit un `{% block body %}` que chaque page remplit.\n\nReact Router fait pareil avec des **routes imbriquées** : le layout parent affiche un `<Outlet />`, et la route enfant vient s’y loger.',
          },
          {
            type: 'code',
            title: 'Un layout partagé',
            code: {
              label: 'React Router', file: 'App.tsx', lang: 'jsx', tone: 'react',
              code: `function Layout() {
  return (
    <>
      <Header />
      <main><Outlet /></main>   {/* la page enfant s'affiche ici */}
    </>
  );
}

<Routes>
  <Route element={<Layout />}>
    <Route index element={<Accueil />} />        {/* « / » */}
    <Route path="compte" element={<Compte />} />
    <Route path="*" element={<Introuvable />} /> {/* 404 */}
  </Route>
</Routes>`,
            },
            caption: '`index` = la page par défaut du parent. `path="*"` attrape toutes les URL inconnues.',
          },
          {
            type: 'points',
            title: 'À retenir',
            items: [
              'Le layout ne se re-monte pas en changeant de page : le header garde son état.',
              'On peut imbriquer plusieurs niveaux (`/compte/factures`).',
              '`<NavLink>` ajoute une classe `active` au lien de la page courante.',
            ],
          },
          {
            type: 'quiz',
            question: 'Que doit afficher un layout pour que ses routes enfants apparaissent ?',
            choices: ['{children}', '<Outlet />', '<Routes />', '<Slot />'],
            answer: 1,
            explain: '`<Outlet />` est l’emplacement réservé aux routes enfants, comme un `{% block %}` Twig.',
          },
        ],
      },
    ],
  },
  {
    id: 'testing',
    title: 'Tester ses composants',
    subtitle: 'Vitest et Testing Library',
    color: 'teal',
    lessons: [
      {
        id: 'testing-1',
        title: 'Ton premier test',
        minutes: 6,
        steps: [
          {
            type: 'text',
            title: 'Comme PHPUnit, en plus rapide',
            body: '**Vitest** lance tes tests JavaScript : il s’intègre à Vite et relance les tests en une fraction de seconde à chaque sauvegarde.\n\nLa structure ressemble à PHPUnit : un bloc par sujet, un test par comportement, et des **assertions** pour vérifier le résultat.',
          },
          {
            type: 'compare',
            title: 'La même assertion',
            before: {
              label: 'Avant · PHPUnit', file: 'PriceTest.php', lang: 'php', tone: 'legacy',
              code: `public function testAppliesDiscount(): void
{
    $this->assertSame(90, applyDiscount(100, 10));
}`,
            },
            after: {
              label: 'Après · Vitest', file: 'price.test.ts', lang: 'js', tone: 'react',
              code: `import { describe, it, expect } from 'vitest';

describe('applyDiscount', () => {
  it('retire le pourcentage', () => {
    expect(applyDiscount(100, 10)).toBe(90);
  });
});`,
            },
            caption: '`describe` regroupe, `it` décrit un comportement en une phrase, `expect(…).toBe(…)` vérifie.',
          },
          {
            type: 'points',
            title: 'Les assertions les plus courantes',
            items: [
              '`toBe(x)` : égalité stricte (nombres, chaînes, booléens).',
              '`toEqual({...})` : compare le **contenu** d’objets ou de tableaux.',
              '`toContain(x)` : un tableau ou une chaîne contient x.',
              '`toThrow()` : la fonction lève une erreur.',
            ],
          },
          {
            type: 'quiz',
            question: 'Quel test passe ?',
            choices: [
              'expect({ a: 1 }).toBe({ a: 1 })',
              'expect({ a: 1 }).toEqual({ a: 1 })',
              'expect([1, 2]).toBe([1, 2])',
              'expect("abc").toEqual(["a", "b", "c"])',
            ],
            answer: 1,
            explain: '`toBe` compare les **références** : deux objets identiques en contenu restent deux objets différents. `toEqual` compare le contenu.',
          },
        ],
      },
      {
        id: 'testing-2',
        title: 'Tester comme une utilisatrice',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Ce qu’on voit, pas comment c’est codé',
            body: '**Testing Library** affiche le composant dans un faux DOM, puis tu le manipules **comme une vraie personne** : trouver un bouton par son texte, cliquer, lire ce qui s’affiche.\n\nTu peux refactorer tout l’intérieur du composant : tant que l’écran se comporte pareil, le test reste vert.',
          },
          {
            type: 'code',
            title: 'Un compteur testé',
            code: {
              label: 'Testing Library', file: 'Counter.test.tsx', lang: 'jsx', tone: 'react',
              code: `import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

it('incrémente au clic', async () => {
  render(<Counter />);
  const bouton = screen.getByRole('button', { name: /ajouter/i });

  await userEvent.click(bouton);

  expect(screen.getByText('Total : 1')).toBeInTheDocument();
});`,
            },
            caption: '`getByRole` cherche comme un lecteur d’écran : un test qui passe prouve aussi que le bouton est accessible.',
          },
          {
            type: 'fill',
            title: 'Trouver un champ',
            body: 'On veut taper dans le champ dont le label est « E-mail ».',
            code: `render(<Inscription />);
const champ = screen.___('E-mail');
await userEvent.___(champ, 'ada@exemple.fr');`,
            blanks: [['getByLabelText', 'querySelector', 'getById', 'findInput'], ['type', 'fill', 'write', 'input']],
            answers: [0, 0],
            explain: '`getByLabelText` trouve le champ relié à son `<label>`, comme une utilisatrice. `userEvent.type` tape lettre par lettre, avec les vrais événements clavier.',
          },
          {
            type: 'quiz',
            question: 'Quelle requête Testing Library recommande en priorité ?',
            choices: ['getByTestId', 'container.querySelector(".btn")', 'getByRole', 'getByClassName'],
            answer: 2,
            explain: '`getByRole` reflète ce que perçoit l’utilisatrice et les technologies d’assistance. `getByTestId` est le dernier recours, et `getByClassName` n’existe pas.',
          },
        ],
      },
      {
        id: 'testing-3',
        title: 'Attendre l’asynchrone',
        minutes: 7,
        steps: [
          {
            type: 'text',
            title: 'Les données arrivent plus tard',
            body: 'Un composant qui charge des données affiche d’abord un spinner, puis le résultat. Le test doit **attendre** ce résultat au lieu de le chercher tout de suite.\n\nEt on ne veut pas appeler la vraie API : on la remplace par une fausse fonction (un **mock**).',
          },
          {
            type: 'code',
            title: 'Mock et findBy',
            code: {
              label: 'Vitest', file: 'Commandes.test.tsx', lang: 'jsx', tone: 'react',
              code: `import { vi } from 'vitest';
import * as api from './api';

it('affiche les commandes', async () => {
  vi.spyOn(api, 'getOrders').mockResolvedValue([{ id: 1, total: 42 }]);

  render(<Commandes />);

  // findBy attend que l'élément apparaisse (1 s par défaut)
  expect(await screen.findByText('42 €')).toBeInTheDocument();
  expect(api.getOrders).toHaveBeenCalledOnce();
});`,
            },
            caption: '`mockResolvedValue` simule une promesse réussie. `findBy…` renvoie une promesse : n’oublie pas le `await`.',
          },
          {
            type: 'points',
            title: 'getBy, queryBy, findBy',
            items: [
              '`getBy…` : l’élément doit être là **maintenant**, sinon le test échoue.',
              '`queryBy…` : renvoie `null` s’il manque. Idéal pour vérifier une **absence**.',
              '`findBy…` : **attend** que l’élément apparaisse.',
            ],
          },
          {
            type: 'quiz',
            question: 'Pour vérifier que le message d’erreur n’est PAS affiché, on écrit…',
            choices: [
              'expect(screen.getByText("Erreur")).toBeNull()',
              'expect(screen.queryByText("Erreur")).not.toBeInTheDocument()',
              'expect(await screen.findByText("Erreur")).toBeFalsy()',
              'expect(screen.getByText("Erreur")).toThrow()',
            ],
            answer: 1,
            explain: '`getBy` lèverait une erreur avant même l’assertion, et `findBy` attendrait en vain. `queryBy` renvoie `null` sans planter : parfait pour une absence.',
          },
        ],
      },
    ],
  },
];

// Questions en plus de celles des leçons, pour varier le quiz du jour.
const EXTRA_QUESTIONS: QuizQuestion[] = [
  { id: 'x-usememo', chapter: null, question: 'Quel hook mémorise une valeur calculée entre deux rendus ?', choices: ['useRef', 'useMemo', 'useEffect', 'useId'], answer: 1, explain: '`useMemo(fn, deps)` recalcule seulement quand les deps changent. Avec le React Compiler, c’est souvent automatique.' },
  { id: 'x-useref', chapter: null, question: 'Que fait `useRef` ?', choices: ['Déclenche un rendu quand il change', 'Garde une valeur mutable sans provoquer de rendu', 'Remplace useState', 'Crée un Context'], answer: 1, explain: '`ref.current` survit aux rendus et se modifie sans re-rendre. Idéal pour un nœud DOM, un timer, une instance de plugin.' },
  { id: 'x-context', chapter: null, question: 'À quoi sert un Context ?', choices: ['Partager une valeur avec des composants profonds sans la passer à chaque niveau', 'Stocker dans le localStorage', 'Faire des requêtes', 'Remplacer obligatoirement Redux'], answer: 0, explain: 'Thème, utilisateur connecté, langue : une valeur lue loin dans l’arbre. `createContext`, un Provider, puis `use(MonContext)`.' },
  { id: 'x-rules', chapter: null, question: 'Que se passe-t-il si tu appelles un hook dans un `if` ?', choices: ['Rien de spécial', 'React perd l’ordre des hooks entre deux rendus', 'Le hook est ignoré', 'Il s’exécute deux fois'], answer: 1, explain: 'React associe les hooks à leur ordre d’appel. Toujours au premier niveau du composant, jamais dans une condition ou une boucle.' },
  { id: 'x-compiler', chapter: null, question: 'Le React Compiler sert à…', choices: ['Compiler TypeScript en JavaScript', 'Mémoïser automatiquement composants et valeurs', 'Remplacer Vite', 'Faire du rendu serveur'], answer: 1, explain: 'Il ajoute pour toi l’équivalent de `useMemo`, `useCallback` et `memo` là où c’est utile.' },
  { id: 'x-uncontrolled', chapter: 'forms', question: '`<input defaultValue="a" />` est…', choices: ['contrôlé', 'non contrôlé', 'invalide', 'en lecture seule'], answer: 1, explain: '`defaultValue` donne la valeur initiale, puis le DOM garde la main. Tu la lis avec une ref ou via `FormData`.' },
  { id: 'x-delegation', chapter: 'jsx', question: 'Quel équivalent React de `$(document).on(\'click\', \'.item\', fn)` ?', choices: ['Un listener global dans un useEffect', '`onClick` sur chaque `.item` rendu par `map`', 'C’est impossible', '`ref.current.click()`'], answer: 1, explain: 'React délègue déjà les événements à la racine. Un `onClick` par élément ne coûte rien de plus.' },
  { id: 'x-optimistic', chapter: 'forms', question: 'Que fait `useOptimistic` ?', choices: ['Affiche un état provisoire pendant une action async', 'Optimise le bundle', 'Précharge les images', 'Accélère le rendu'], answer: 0, explain: 'Tu affiches tout de suite le résultat attendu (un like, un message), et React revient à l’état réel quand l’action se termine.' },
  { id: 'x-object-deps', chapter: 'effects', question: 'Dans `useEffect(fn, [options])`, `options` est un objet recréé à chaque rendu du parent. Conséquence ?', choices: ['L’effet tourne une fois', 'L’effet tourne à chaque rendu du parent', 'L’effet ne tourne jamais', 'Une erreur'], answer: 1, explain: 'React compare les dépendances avec `Object.is` : un nouvel objet est toujours « différent ». Dépends plutôt de valeurs primitives.' },
  { id: 'x-innerhtml', chapter: 'jsx', question: 'Quelle prop React remplace `innerHTML` ?', choices: ['html', 'dangerouslySetInnerHTML', 'innerHtml', 'setHTML'], answer: 1, explain: 'Le nom fait peur exprès : n’y mets jamais de HTML venu de l’utilisateur sans le nettoyer.' },
  { id: 'x-ts-optional', chapter: 'typescript', question: 'Dans `type P = { name?: string }`, que signifie le `?` ?', choices: ['name peut être null uniquement', 'name est optionnelle', 'name est privée', 'name est en lecture seule'], answer: 1, explain: 'Le `?` rend la propriété optionnelle : son type devient `string | undefined`.' },
  { id: 'x-ts-children', chapter: 'typescript', question: 'Quel type donner à `children` pour accepter du texte comme des composants ?', choices: ['string', 'JSX.Element', 'React.ReactNode', 'object'], answer: 2, explain: '`React.ReactNode` couvre texte, nombres, éléments, tableaux, `null`… tout ce que React sait afficher.' },
  { id: 'x-router-star', chapter: 'router', question: 'Quelle route attrape les URL inconnues (page 404) ?', choices: ['path="/404"', 'path="*"', 'path="?"', 'index'], answer: 1, explain: '`path="*"` correspond à toute URL qu’aucune autre route n’a prise.' },
  { id: 'x-router-navlink', chapter: 'router', question: 'Quel composant sait si son lien correspond à la page actuelle ?', choices: ['<Link>', '<NavLink>', '<Outlet>', '<Route>'], answer: 1, explain: '`<NavLink>` ajoute la classe `active` (et `aria-current`) quand son URL est la page en cours.' },
  { id: 'x-test-mock', chapter: 'testing', question: 'Que fait `vi.fn()` ?', choices: ['Lance les tests en parallèle', 'Crée une fausse fonction qui enregistre ses appels', 'Importe un module', 'Attend une promesse'], answer: 1, explain: 'Un mock enregistre chaque appel : on peut ensuite vérifier `toHaveBeenCalledWith(...)`.' },
  { id: 'x-test-findby', chapter: 'testing', question: 'Pourquoi `await screen.findByText(...)` et pas `getByText` après un fetch ?', choices: ['findBy est plus rapide', 'findBy attend que le texte apparaisse', 'getBy ne marche pas avec du texte', 'Pour éviter un warning'], answer: 1, explain: '`findBy` réessaie jusqu’à ce que l’élément apparaisse ; `getBy` échoue tout de suite s’il n’est pas encore là.' },
];

// Exercice « code à trous » en fin de leçon : on pratique après avoir lu.
// Ajouté en dernière étape pour ne pas décaler les index des quiz (ids `leçon#index`).
const PRACTICE: Record<string, Extract<Step, { type: 'fill' }>> = {
  'jsx-1': {
    type: 'fill',
    title: 'Une carte utilisateur',
    code: `function Card({ user }) {
  return (
    <div ___="card">
      <h2>{user.___}</h2>
      {user.isAdmin ___ <span>Admin</span>}
    </div>
  );
}`,
    blanks: [
      ['class', 'className', 'classList'],
      ['name', '{{ name }}', '$name'],
      ['?', '||', '&&'],
    ],
    answers: [1, 0, 2],
    explain: '`class` devient `className`, les accolades remplacent `{{ }}`, et `&&` remplace un `{% if %}` sans `else`.',
  },
  'jsx-2': {
    type: 'fill',
    title: 'Afficher une liste',
    code: `<ul>
  {todos.___((todo) => (
    <li ___={todo.id}>{todo.label}</li>
  ))}
</ul>`,
    blanks: [
      ['forEach', 'map', 'each'],
      ['id', 'key', 'ref'],
    ],
    answers: [1, 1],
    explain: '`map` renvoie un tableau d’éléments (`forEach` ne renvoie rien), et une `key` stable aide React à suivre chaque ligne.',
  },
  'jsx-3': {
    type: 'fill',
    title: 'Un bouton compteur',
    code: `const [count, setCount] = useState(0);

<button ___={() => ___(count + 1)}>
  Cliqué {count} fois
</button>`,
    blanks: [
      ['onclick', 'onClick', 'on-click'],
      ['setCount', 'count', 'useState'],
    ],
    answers: [1, 0],
    explain: 'Les événements sont en camelCase (`onClick`), et on passe par le setter pour que React refasse le rendu.',
  },
  'props-1': {
    type: 'fill',
    title: 'Un composant à props',
    code: `function Balance({ ___, amount = 0 }) {
  return <p>{label} : {amount} €</p>;
}

<Balance label="Mon solde" amount={___} />`,
    blanks: [
      ['props', 'label', 'this.label'],
      ['"120"', 'amount', '120'],
    ],
    answers: [1, 2],
    explain: 'On déstructure les props dans la signature, et une valeur JavaScript se passe entre accolades : `amount={120}`.',
  },
  'props-2': {
    type: 'fill',
    title: 'Une modale qui accepte du contenu',
    code: `function Modal({ title, ___ }) {
  return (
    <div className="modal">
      <h2>{title}</h2>
      {___}
    </div>
  );
}`,
    blanks: [
      ['children', 'content', 'block'],
      ['props.body', 'children', '{% block %}'],
    ],
    answers: [0, 1],
    explain: 'Tout ce qui est écrit entre `<Modal>` et `</Modal>` arrive dans la prop `children`.',
  },
  'props-3': {
    type: 'fill',
    title: 'Remonter la recherche au parent',
    code: `function SearchBox({ value, onChange }) {
  return <input value={value} onChange={(e) => ___(e.target.value)} />;
}

function Catalogue() {
  const [query, setQuery] = ___('');
  return (
    <>
      <SearchBox value={query} onChange={setQuery} />
      <Results query={query} />
    </>
  );
}`,
    blanks: [
      ['setQuery', 'onChange', 'value'],
      ['useState', 'useRef', 'useEffect'],
    ],
    answers: [1, 0],
    explain: 'L’état vit dans le parent commun ; l’enfant le modifie via le callback `onChange` reçu en prop.',
  },
  'effects-1': {
    type: 'fill',
    title: 'Synchroniser le titre de l’onglet',
    code: `___(() => {
  document.title = count + ' notifications';
}, [___]);`,
    blanks: [
      ['useEffect', 'useMemo', 'useState'],
      ['document', 'count', 'title'],
    ],
    answers: [0, 1],
    explain: 'L’effet synchronise le monde extérieur (le titre) avec `count`, et se relance quand `count` change.',
  },
  'effects-2': {
    type: 'fill',
    title: 'Un listener propre',
    code: `useEffect(() => {
  const onScroll = () => setY(scrollY);
  addEventListener('scroll', onScroll);
  ___ () => removeEventListener('scroll', ___);
}, []);`,
    blanks: [
      ['return', 'await', 'yield'],
      ['setY', 'onScroll', 'scroll'],
    ],
    answers: [0, 1],
    explain: 'La fonction renvoyée par l’effet est le nettoyage : on retire exactement le même listener.',
  },
  'effects-3': {
    type: 'fill',
    title: 'Une valeur dérivée, sans effet',
    code: `function Cart({ items }) {
  const total = items.___((s, i) => s + i.prix, 0);
  const empty = ___ === 0;
  return empty ? <p>Panier vide</p> : <p>Total : {total} €</p>;
}`,
    blanks: [
      ['map', 'reduce', 'forEach'],
      ['items.length', 'total.length', 'setItems'],
    ],
    answers: [1, 0],
    explain: 'Ce qui se calcule à partir des props ou de l’état se calcule pendant le rendu : ni `useState` ni `useEffect`.',
  },
  'forms-1': {
    type: 'fill',
    title: 'Un input contrôlé',
    code: `const [email, setEmail] = useState('');

<input
  value={___}
  onChange={(e) => setEmail(e.target.___)}
/>`,
    blanks: [
      ['email', 'setEmail', '""'],
      ['val()', 'value', 'text'],
    ],
    answers: [0, 1],
    explain: 'L’état est la source de vérité (`value={email}`), et chaque frappe le met à jour via `e.target.value`.',
  },
  'forms-2': {
    type: 'fill',
    title: 'Un formulaire avec Action',
    code: `const [error, submit, ___] = useActionState(async (prev, formData) => {
  const res = await save(formData.get('email'));
  return res.ok ? null : 'Email refusé';
}, null);

<form ___={submit}>
  <input name="email" />
  <button disabled={isPending}>Envoyer</button>
</form>`,
    blanks: [
      ['isPending', 'loading', 'status'],
      ['onSubmit', 'action', 'method'],
    ],
    answers: [0, 1],
    explain: '`useActionState` renvoie `[état, action, isPending]`, et l’action se branche sur la prop `action` du formulaire.',
  },
  'fetching-1': {
    type: 'fill',
    title: 'Ignorer une réponse périmée',
    code: `useEffect(() => {
  let ___ = false;
  fetchUser(id).then((u) => {
    if (!ignore) setUser(u);
  });
  return () => { ignore = true; };
}, [___]);`,
    blanks: [
      ['ignore', 'done', 'cancel'],
      ['user', 'id', 'fetchUser'],
    ],
    answers: [0, 1],
    explain: 'Si `id` change avant la réponse, le nettoyage passe `ignore` à `true` : l’ancienne réponse n’écrase pas la nouvelle.',
  },
  'fetching-2': {
    type: 'fill',
    title: 'Une requête avec TanStack Query',
    code: `const { data, ___ } = useQuery({
  queryKey: ['user', ___],
  queryFn: () => fetchUser(id),
});

if (isPending) return <Spinner />;`,
    blanks: [
      ['loading', 'isPending', 'status'],
      ['id', 'data', 'fetchUser'],
    ],
    answers: [1, 0],
    explain: '`queryKey` identifie la donnée en cache (avec `id` dedans), et `isPending` vaut `true` tant qu’il n’y a pas encore de données.',
  },
  'rsc-1': {
    type: 'fill',
    title: 'Serveur ou client ?',
    code: `// app/page.jsx : composant serveur
export default ___ function Page() {
  const posts = await db.posts.findAll();
  return <PostList posts={posts} />;
}

// LikeButton.jsx : il a besoin d'état
'use ___';
export function LikeButton() {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(!liked)}>♥</button>;
}`,
    blanks: [
      ['await', 'async', 'use'],
      ['server', 'client', 'strict'],
    ],
    answers: [1, 1],
    explain: 'Un composant serveur peut être `async` et lire la base directement. Dès qu’il faut de l’état ou des événements : `\'use client\'`.',
  },
  'rsc-2': {
    type: 'fill',
    title: 'Une Server Action',
    code: `async function addTodo(formData) {
  '___';
  await db.todos.create({ label: formData.get('label') });
}

<form ___={addTodo}>
  <input name="label" />
</form>`,
    blanks: [
      ['use client', 'use server', 'use strict'],
      ['action', 'onSubmit', 'href'],
    ],
    answers: [1, 0],
    explain: '`\'use server\'` fait de la fonction un point d’entrée serveur, appelable directement depuis l’`action` d’un formulaire.',
  },
};
for (const c of CHAPTERS) for (const l of c.lessons) if (PRACTICE[l.id]) l.steps.push(PRACTICE[l.id]);

export const LESSONS = new Map(CHAPTERS.flatMap((c) => c.lessons.map((l) => [l.id, { ...l, chapterId: c.id }] as const)));

export const QUIZ_POOL: QuizQuestion[] = [
  ...CHAPTERS.flatMap((c) =>
    c.lessons.flatMap((l) =>
      l.steps.flatMap((s, i) =>
        s.type === 'quiz'
          ? [{ id: `${l.id}#${i}`, chapter: c.id, question: s.question, code: s.code, choices: s.choices, answer: s.answer, explain: s.explain }]
          : [],
      ),
    ),
  ),
  ...EXTRA_QUESTIONS,
];

export const FLEX_HOOK_LEVELS = 12;
