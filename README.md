# Hooky · React moderne

Appli d'apprentissage de React 19 pour une dev front qui vient de Twig / jQuery.
Web et mobile (PWA installable), progression sauvegardée, quiz du jour, jeux, assistant Gemini.

## Lancer

Back-end : [Convex](https://convex.dev) (base, fonctions, HTTP). Front : Vite.

```bash
npm install
npm run dev     # 1re fois : connexion au compte Convex et création du projet ; front sur :5173 (réseau local)
npx convex env set GEMINI_API_KEY ta-cle    # chat et adaptation des leçons
```

`npx convex dev` écrit l'URL du déploiement dans `.env.local` (`VITE_CONVEX_URL`).
Variables Convex facultatives : `GEMINI_MODEL` (défaut `gemini-flash-latest`), `APP_TZ` (défaut `Europe/Paris`).

### Reprendre les données de l'ancienne version (SQLite)

```bash
npm run import-data            # data/hooky.db → déploiement de dev (remplace les tables)
npm run import-data -- --prod  # → déploiement de production
```

### Mise en ligne (gratuit)

1. Back-end : `npx convex deploy` (déploiement de production Convex).
2. Front : importer le dépôt sur Vercel (`vercel.json` fourni) ou Netlify, avec la variable
   `CONVEX_DEPLOY_KEY` (clé de production, tableau de bord Convex → Settings) et la commande de build
   `npx convex deploy --cmd 'npm run build'` : elle publie les fonctions et passe `VITE_CONVEX_URL` au build.
3. `npx convex env set GEMINI_API_KEY ta-cle --prod`, puis `npm run import-data -- --prod` une fois.

### Comptes

Connexion par adresse e-mail et mot de passe (Convex Auth). Seules les adresses invitées ont accès :
à sa première connexion, la personne choisit son mot de passe.

```bash
# Inviter (ou donner une adresse à un compte existant, retrouvé par son prénom)
npx convex run users:invite '{"name":"Adeline","email":"adeline@exemple.fr"}' --prod
# Mot de passe oublié : l'effacer ; à sa prochaine visite elle en choisit un nouveau, ses données restent
npx convex run users:resetPassword '{"email":"adeline@exemple.fr"}' --prod
# Repartir de zéro (XP, leçons, jeux, badges, test de niveau) : définitif
npx convex run users:resetProgress '{"email":"adeline@exemple.fr"}' --prod
```

Sans `--prod`, les commandes visent le déploiement de dev. Si la variable `CONVEX_DEPLOY_KEY` est définie, elles visent le déploiement de cette clé.

Aperçu de la version buildée sur le réseau local : `npm run build` puis `npm start` (port 4173).

## Structure

- `convex/` : schéma (`schema.ts`) et fonctions : `users`, `lessons`, `quiz`, `games` ; `http.ts` = chat Gemini en streaming ; `auth.ts` = connexion (Convex Auth).
- `server/` : logique partagée, sans base de données (testée avec `node --test`).
  - `content.ts` : chapitres, leçons, quiz. C'est ici qu'on ajoute du contenu.
  - `game.ts` : XP, niveaux, série de jours, badges, quêtes, quiz du jour (calcul pur à partir des données).
  - `gemini.ts` : appels REST à Gemini (chat en streaming, adaptation des leçons).
- `src/` : React 19 + Vite. `api.ts` appelle Convex ; `three/` contient la mascotte 3D (react-three-fiber), `pages/` les écrans.

## Mascotte 3D

Hooky vient du kit `Hooky-mascotte/` : `public/models/hooky.glb` (11 clips), joué dans le Canvas global
(`src/three/View3D.tsx`, chargé à la demande) par `src/three/Hooky.tsx` : un clone et un AnimationMixer par instance.
Sans WebGL, `public/models/hooky.png` s'affiche à la place.

`<MascotView clip="Wink" replay={n} />` : `clip` parmi Idle, Wave, Joy, Wink, Think, Surprise, Sad, Talk, Present,
Celebrate, Sleep ; `loop` seulement pour les états continus ; incrémenter `replay` rejoue le même clip.
La page `/lab` (dev uniquement) joue chaque clip.

## Tests

```bash
npm test          # tests serveur (série, adaptation Gemini, quiz)
npm run typecheck
```
