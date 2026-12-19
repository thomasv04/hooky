/**
 * Comportement simulé d'un corps d'effet :
 * - cleanup `ok` : le nettoyage retire bien l'abonnement ;
 * - `none` / `wrong` : rien n'est retiré (pas de cleanup, ou mauvaise fonction) ;
 * - `immediate` : l'abonnement est retiré tout de suite, la carte n'écoute plus rien.
 * deps `none` : l'effet repasse à chaque rendu ; `[]` : seulement au montage.
 */
export type Option = { code: string; cleanup: 'ok' | 'none' | 'wrong' | 'immediate'; deps: 'none' | '[]' };
export type Level = { intro: string; what: string; options: Option[]; rerenders?: number; tip: string };

export const LEVELS: Level[] = [
  {
    intro: 'Monte et démonte la `<Carte>` **3 fois** sans laisser un seul listener fantôme.',
    what: 'scroll',
    options: [
      { code: "addEventListener('scroll', onScroll);", cleanup: 'none', deps: '[]' },
      { code: "addEventListener('scroll', onScroll);\nreturn () => removeEventListener('scroll', onScroll);", cleanup: 'ok', deps: '[]' },
      { code: "addEventListener('scroll', onScroll);\nreturn removeEventListener('scroll', onScroll);", cleanup: 'immediate', deps: '[]' },
    ],
    tip: 'Choisis le corps de l’effet, puis démonte la carte et regarde ce qui reste sur `window`.',
  },
  {
    intro: 'Un chrono tourne dans la carte. Rien ne doit **continuer à tourner** après le démontage.',
    what: 'interval',
    options: [
      { code: 'const id = setInterval(tick, 1000);\nclearInterval(id);', cleanup: 'immediate', deps: '[]' },
      { code: 'const id = setInterval(tick, 1000);\nreturn () => clearInterval(id);', cleanup: 'ok', deps: '[]' },
      { code: 'setInterval(tick, 1000);\nreturn () => clearInterval(tick);', cleanup: 'wrong', deps: '[]' },
    ],
    tip: '`clearInterval` attend l’identifiant renvoyé par `setInterval`.',
  },
  {
    intro: 'La carte suit la taille de la fenêtre. Attention au **piège de la fonction fléchée**.',
    what: 'resize',
    options: [
      { code: "addEventListener('resize', () => setW(innerWidth));\nreturn () =>\n  removeEventListener('resize', () => setW(innerWidth));", cleanup: 'wrong', deps: '[]' },
      { code: "const onResize = () => setW(innerWidth);\naddEventListener('resize', onResize);\nreturn () => removeEventListener('resize', onResize);", cleanup: 'ok', deps: '[]' },
      { code: "addEventListener('resize', () => setW(innerWidth));", cleanup: 'none', deps: '[]' },
    ],
    tip: 'Deux fonctions fléchées identiques ne sont **pas la même fonction**.',
  },
  {
    intro: 'Pas de tableau de dépendances : l’effet repasse **à chaque rendu**. Re-rends 2 fois, puis fais tes 3 cycles.',
    what: 'socket',
    rerenders: 2,
    options: [
      { code: "socket.on('msg', onMsg);\n}); // pas de deps", cleanup: 'none', deps: 'none' },
      { code: "socket.on('msg', onMsg);\n}, []);", cleanup: 'none', deps: '[]' },
      { code: "socket.on('msg', onMsg);\nreturn () => socket.off('msg', onMsg);\n}); // pas de deps", cleanup: 'ok', deps: 'none' },
    ],
    tip: 'Avant de repasser, React lance le **nettoyage** de l’effet précédent.',
  },
  {
    intro: 'La carte observe sa propre taille. Débranche bien l’observateur.',
    what: 'observer',
    options: [
      { code: 'observer.observe(el);\nreturn () => observer.observe(el);', cleanup: 'wrong', deps: '[]' },
      { code: 'observer.observe(el);', cleanup: 'none', deps: '[]' },
      { code: 'observer.observe(el);\nreturn () => observer.disconnect();', cleanup: 'ok', deps: '[]' },
    ],
    tip: 'Un `ResizeObserver` se coupe avec `disconnect()`.',
  },
  {
    intro: 'La carte sauvegarde 2 s après chaque frappe. Un démontage doit **annuler** la sauvegarde en attente.',
    what: 'timeout',
    options: [
      { code: 'const t = setTimeout(save, 2000);\nreturn () => clearTimeout(t);', cleanup: 'ok', deps: '[]' },
      { code: 'setTimeout(save, 2000);\nreturn () => clearTimeout(save);', cleanup: 'wrong', deps: '[]' },
      { code: 'const t = setTimeout(save, 2000);', cleanup: 'none', deps: '[]' },
    ],
    tip: 'Comme pour l’intervalle : on garde l’identifiant.',
  },
  {
    intro: 'La carte charge un profil. Si elle disparaît avant la réponse, la requête doit être **abandonnée**.',
    what: 'fetch',
    options: [
      { code: 'fetch(url).then(r => r.json()).then(setUser);', cleanup: 'none', deps: '[]' },
      { code: 'const ctrl = new AbortController();\nfetch(url, { signal: ctrl.signal })\n  .then(r => r.json()).then(setUser);\nreturn () => ctrl.abort();', cleanup: 'ok', deps: '[]' },
      { code: 'const ctrl = new AbortController();\nfetch(url, { signal: ctrl.signal })\n  .then(r => r.json()).then(setUser);\nctrl.abort();', cleanup: 'immediate', deps: '[]' },
    ],
    tip: '`AbortController` est le « cleanup » d’un `fetch`.',
  },
  {
    intro: 'Boss : raccourci clavier, effet sans deps. Re-rends 2 fois et fais 3 cycles, **zéro fantôme**.',
    what: 'keydown',
    rerenders: 2,
    options: [
      { code: "const onKey = e => e.key === 'k' && ouvrir();\naddEventListener('keydown', onKey);\nreturn () => removeEventListener('keydown', onKey);\n});", cleanup: 'ok', deps: 'none' },
      { code: "addEventListener('keydown', e => e.key === 'k' && ouvrir());\nreturn () => removeEventListener('keydown', ouvrir);\n});", cleanup: 'wrong', deps: 'none' },
      { code: "const onKey = e => e.key === 'k' && ouvrir();\naddEventListener('keydown', onKey);\n});", cleanup: 'none', deps: 'none' },
    ],
    tip: 'Chaque rendu crée un **nouveau** `onKey` : le cleanup doit retirer celui de son propre rendu.',
  },
];

export const CYCLES = 3;

/** L'effet s'exécute : un abonnement de plus, sauf s'il est retiré aussitôt. */
export const effectRun = (o: Option, a: number) => (o.cleanup === 'immediate' ? a : a + 1);
/** Le nettoyage ne retire l'abonnement que s'il est correct. */
export const effectClean = (o: Option, a: number) => (o.cleanup === 'ok' ? a - 1 : a);
