import type { GameId } from '../api';

/** Fiches des mini-jeux (affichage). Niveaux et déblocage viennent du serveur (stats.gameList). */
export const GAME_META: Record<GameId, { title: string; code: string; tagline: string; desc: string; tint: string; tag: 'CSS' | 'Hooks' | 'JSX' }> = {
  'flex-hook': { title: 'Flex Hook', code: '{ flex }', tagline: 'Place Hooky avec flexbox', desc: 'Amène Hooky jusqu’à sa borne avec `justifyContent` et `alignItems`.', tint: 'mint', tag: 'CSS' },
  'state-sprout': { title: 'State Sprout', code: 'useState()', tagline: 'Fais pousser l’état', desc: 'Arrose la plante avec le bon setter : React ne voit que ce qui passe par lui.', tint: 'blue', tag: 'Hooks' },
  'effect-cleanup': { title: 'Effect Cleanup', code: 'return () =>', tagline: 'Chasse les listeners fantômes', desc: 'Monte et démonte la carte sans laisser traîner un seul abonnement.', tint: 'peach', tag: 'Hooks' },
  'props-relay': { title: 'Props Relay', code: '<Props />', tagline: 'Passe la donnée au bon enfant', desc: 'Fais descendre la donnée de parent en enfant, sans la perdre en route.', tint: 'lilac', tag: 'JSX' },
  'lost-keys': { title: 'Les clés perdues', code: 'key={id}', tagline: 'Retrouve la bonne key', desc: 'Choisis la key qui garde chaque coche sur la bonne tâche.', tint: 'yellow', tag: 'JSX' },
  'grid-hook': { title: 'Grid Hook', code: 'grid-area', tagline: 'Range le labo en CSS Grid', desc: 'Place Hooky dans la bonne case avec `gridColumn` et `gridRow`.', tint: 'mint', tag: 'CSS' },
};

export const GAME_ORDER: GameId[] = ['flex-hook', 'state-sprout', 'effect-cleanup', 'props-relay', 'lost-keys', 'grid-hook'];
export const gamePath = (id: GameId) => `/jeux/${id}`;
