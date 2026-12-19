import { CHAPTERS } from './content.ts';
import type { Profile } from './game.ts';

/** Portrait de l'apprenante, glissé dans les consignes données à Gemini. */
export const describeProfile = (user: { name: string; profile: Profile | null }) => {
  const levelNames = ['débutante', 'en cours', 'à l’aise', 'experte'];
  const levels = CHAPTERS.map((c) => `${c.title} : ${levelNames[user.profile?.levels[c.id] ?? 0]}`).join(' ; ');
  return `Prénom : ${user.name}. Dev front depuis 5-6 ans, aujourd'hui sur un projet legacy Twig / CSS / jQuery, avec un passé React 17-18. Stack déclarée : ${user.profile?.stack.join(', ') || 'non précisée'}. Niveau par chapitre : ${levels}.`;
};
