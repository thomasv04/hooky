import { lazy, Suspense, useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';

// Partie légère : aucun import de three ici. Le code 3D (three, r3f, drei, le .glb) est chargé à la demande.

/** Clips du modèle public/models/hooky.glb (voir Hooky-mascotte/README.md). */
export type Clip = 'Idle' | 'Wave' | 'Joy' | 'Wink' | 'Think' | 'Surprise' | 'Sad' | 'Talk' | 'Present' | 'Celebrate' | 'Sleep';
export type BotColor = 'teal' | 'orange' | 'violet' | 'pink';

export const webgl = (() => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
})();

const View3D = lazy(() => import('./View3D'));
export const GlobalCanvas = lazy(() => import('./View3D').then((m) => ({ default: m.GlobalCanvas })));

// Le canvas est au-dessus du DOM : quand une modale s'ouvre, on cache les mascottes de la page.
let overlays = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

export const useCovered = () => useSyncExternalStore(subscribe, () => overlays > 0);

export function useOverlay(open: boolean) {
  useEffect(() => {
    if (!open) return;
    overlays++;
    emit();
    return () => {
      overlays--;
      emit();
    };
  }, [open]);
}

/** Vrai une seule fois par session : Hooky ne salue (Wave) qu'au premier accueil. */
export function useFirstWelcome() {
  const [first] = useState(() => !sessionStorage.getItem('hooky:welcomed'));
  useEffect(() => sessionStorage.setItem('hooky:welcomed', '1'), []);
  return first;
}

export type MascotProps = {
  /** 'overlay' pour une mascotte dans une modale : reste visible quand la page est masquée. */
  layer?: 'page' | 'overlay';
  clip?: Clip;
  /** Seulement pour les états continus (Idle, Think, Talk). */
  loop?: boolean;
  /** Incrémenter pour rejouer le même clip. */
  replay?: number;
  color?: BotColor;
  /** Vide = décoratif (aria-hidden). */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Recul de la caméra : plus grand = mascotte plus petite dans sa zone. */
  zoom?: number;
};

export function MascotView({ label = '', ...props }: MascotProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  // Sans WebGL : image fixe légère.
  if (!webgl) return <img src="/models/hooky.png" alt={label} className={props.className} style={{ objectFit: 'contain', ...props.style }} />;
  return (
    // La zone garde sa taille pendant le chargement : pas de décalage de mise en page.
    <Suspense fallback={<div className={props.className} style={props.style} {...a11y} />}>
      <View3D label={label} {...props} />
    </Suspense>
  );
}
