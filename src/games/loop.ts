/** Event Loop : remettre les console.log dans l'ordre où ils s'affichent. `code` est exécutable tel quel (vérifié par les tests). */
export type Level = { intro: string; code: string; answer: string[]; tip: string; why: string };

export const LEVELS: Level[] = [
  {
    intro: 'Échauffement : du code **synchrone**, ligne après ligne. Dans quel ordre s’affichent les logs ?',
    code: `console.log('A');
const x = 2 + 2;
console.log('B');
console.log('C');`,
    answer: ['A', 'B', 'C'],
    tip: 'Clique les logs dans l’ordre où la console les affiche.',
    why: 'Sans rien d’asynchrone, le code s’exécute de haut en bas.',
  },
  {
    intro: 'Un `setTimeout` de **0 ms** s’invite. Il passe en premier ?',
    code: `console.log('A');
setTimeout(() => console.log('B'), 0);
console.log('C');`,
    answer: ['A', 'C', 'B'],
    tip: 'Un timer, même de 0 ms, attend que la pile d’appels soit vide.',
    why: 'Le callback du timer part dans la file des **tâches** : il ne passe qu’une fois tout le code synchrone fini.',
  },
  {
    intro: 'Une **promesse résolue** contre un timer. Qui gagne ?',
    code: `setTimeout(() => console.log('timer'), 0);
Promise.resolve().then(() => console.log('promesse'));
console.log('sync');`,
    answer: ['sync', 'promesse', 'timer'],
    tip: 'Les `.then` sont des **microtâches** : prioritaires sur les timers.',
    why: 'Après le synchrone, le moteur vide **toutes** les microtâches avant la prochaine tâche (le timer).',
  },
  {
    intro: 'Le corps d’un `new Promise` : synchrone ou pas ?',
    code: `console.log('1');
new Promise((resolve) => {
  console.log('2');
  resolve();
}).then(() => console.log('3'));
console.log('4');`,
    answer: ['1', '2', '4', '3'],
    tip: 'La fonction passée à `new Promise` s’exécute **tout de suite**.',
    why: 'L’exécuteur est synchrone ; seul le `.then` attend la file des microtâches.',
  },
  {
    intro: '`async` / `await` : où reprend la fonction ?',
    code: `async function charger() {
  console.log('début');
  await null;
  console.log('après await');
}
charger();
console.log('fin');`,
    answer: ['début', 'fin', 'après await'],
    tip: 'Tout ce qui suit un `await` repart en **microtâche**.',
    why: 'Une fonction async tourne en synchrone jusqu’au premier `await`, puis rend la main.',
  },
  {
    intro: 'Deux timers et une promesse, avec des délais différents.',
    code: `setTimeout(() => console.log('lent'), 20);
setTimeout(() => console.log('rapide'), 0);
Promise.resolve().then(() => console.log('micro'));
console.log('go');`,
    answer: ['go', 'micro', 'rapide', 'lent'],
    tip: 'Les timers sortent par ordre d’échéance.',
    why: 'Synchrone, puis microtâches, puis les timers dans l’ordre de leur délai.',
  },
  {
    intro: 'Une microtâche qui en crée une autre, face à un timer.',
    code: `setTimeout(() => console.log('timer'), 0);
Promise.resolve()
  .then(() => console.log('then 1'))
  .then(() => console.log('then 2'));
console.log('sync');`,
    answer: ['sync', 'then 1', 'then 2', 'timer'],
    tip: 'La file des microtâches est vidée **entièrement**, même si elle se remplit en route.',
    why: '`then 2` est ajoutée pendant qu’on vide les microtâches : elle passe encore avant le timer.',
  },
  {
    intro: 'Boss : un `await` dans un timer, et un `queueMicrotask`.',
    code: `setTimeout(async () => {
  console.log('T1');
  await null;
  console.log('T2');
}, 0);
setTimeout(() => console.log('T3'), 0);
queueMicrotask(() => console.log('M'));
console.log('S');`,
    answer: ['S', 'M', 'T1', 'T2', 'T3'],
    tip: 'Entre deux tâches (timers), le moteur vide les microtâches.',
    why: 'Après `T1`, la suite de l’await est une microtâche : elle passe avant le timer suivant (`T3`).',
  },
];

/** Logs mélangés de façon stable (jamais dans le bon ordre). */
export function shuffled(level: Level): string[] {
  const out = [...level.answer].sort((a, b) => (a < b ? 1 : -1));
  return out.join() === level.answer.join() ? [...out.slice(1), out[0]] : out;
}

export function verdict(level: Level, order: string[]): true | string {
  if (order.join('\u0000') === level.answer.join('\u0000')) return true;
  const i = order.findIndex((l, k) => l !== level.answer[k]);
  return `Raté à partir de « ${order[i]} ». ${level.why}`;
}
