# Hooky · Kit React

[Modèle autonome](public/hooky.glb) · [Planche](apercus/hooky.png) · [Expressions](apercus/expressions.png) · [Film](apercus/hooky.mp4) · [Prompt pour intégrer le modèle](PROMPT.md)

Le modèle glTF 2.0 regarde vers +Z, avec Y vertical. Il utilise 19 952 triangles, 12 maillages et 6 matériaux. Les LED utilisent KHR_materials_unlit. Aucun fichier de texture, décodeur Draco ou squelette humanoïde à charger. Les épaules et l’antenne sont articulées par pivots. Le visage et la courbure des bras utilisent des cibles de morphing.

## Tester la démo autonome

Utiliser Node.js 24 et npm. Depuis le répertoire du kit, exécuter `npm ci`, puis `npm run dev` et ouvrir l’adresse locale affichée. Les boutons de cette démo répètent volontairement chaque geste pour l’inspection. Pour la production, `npm run build` génère dist.

## Dans un site React existant

Copier public/hooky.glb, src/Hooky.jsx et src/scene.js. Installer uniquement `npm install three@0.187.0` si Three est absent. Le fichier demo.jsx est un exemple indépendant. Ne pas remplacer le point d’entrée du site. Pour un déploiement sous un sous-dossier, définir src en fonction de l’URL publique.

```jsx
import React, {useState} from 'react'
import Hooky from './Hooky.jsx'

export default function Assistant() {
  const [replay, setReplay] = useState(0)
  return <div style={{width:'min(100%, 260px)'}}>
    <Hooky clip="Wave" replay={replay} loop={false}
      fallback={<span>Bienvenue !</span>} />
    <button onClick={()=>setReplay(n=>n+1)}>Saluer</button>
  </div>
}
```

Le composant joue Idle par défaut. Un clip ponctuel revient automatiquement au repos. Changer clip pour un nouvel événement ou incrémenter replay pour relancer le même. Les props disponibles sont src, clip, loop, replay, label, className, style et fallback. Utiliser un conteneur carré. Le rendu s’arrête hors écran et en arrière-plan. En mouvement réduit, Hooky garde la pose neutre.

| Clip | Durée en secondes | Action |
|---|---:|---|
| Idle | 5 | Flottement, petits regards et clignements |
| Wave | 2,4 | Salut du bras droit de Hooky |
| Joy | 1,9 | Rebond et yeux joyeux |
| Wink | 1,45 | Clin d’œil et bras levé |
| Think | 3 | Réflexion, regard en hauteur |
| Surprise | 1,8 | Yeux ronds et bras écartés |
| Sad | 2,6 | Tête baissée, sourire inversé |
| Talk | 2 | Mouvement de parole générique |
| Present | 2,6 | Présentation vers la droite de l’image |
| Celebrate | 2,8 | Série de bonds et bras en l’air |
| Sleep | 4 | Assoupissement puis réveil |

## Contrôle avancé

Le nœud Float porte la coque. Shoulder_L et Shoulder_R pivotent autour des épaules. L et R désignent la gauche et la droite du personnage. Antenna porte Hook et Beacon. Les noms de cibles sont sensibles à la casse.

| Maillage | Cibles |
|---|---|
| Eye_L et Eye_R | Blink, Joy, Worry, Wide, Sleep |
| Mouth | Laugh, Round, Frown, Flat, Talk |
| Fin_L et Fin_R | Curl |

Le sourire et les yeux ouverts correspondent aux poids nuls. Pour animer un seul œil en code, récupérer le maillage par getObjectByName('Eye_L') puis écrire `eye.morphTargetInfluences[eye.morphTargetDictionary.Blink] = poids` entre 0 et 1. Les clips contiennent aussi des pistes faciales. Pour un contrôle manuel durable, retirer les pistes correspondantes d’une copie du clip avant de créer l’action ou appliquer les poids après mixer.update et avant renderer.render. Éviter de dépasser 1 pour la somme des poids d’un maillage. Talk ne contient ni piste sonore ni analyse de la voix.

## Reproduction du modèle

outils/model.mjs construit la coque superellipsoïdale, les surfaces conformes à l’écran et les volumes articulés. outils/motion.mjs échantillonne les gestes à 24 Hz, avec interpolation à la lecture. `npm run model` réécrit le GLB et apercus/validation.json. Avec Chrome installé, `node outils/check.mjs` produit les planches. L’option --film requiert ffmpeg dans le PATH. Après compilation, `node outils/react-test.mjs` contrôle les boutons, le format mobile et le mouvement réduit dans Chrome sans fenêtre.
