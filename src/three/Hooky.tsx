import { useEffect, useMemo, useRef, useSyncExternalStore, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';
import type { BotColor, Clip } from './Stage';

const MODEL_URL = '/models/hooky.glb';
const FADE = 0.2;
const TINTS: Record<BotColor, string | null> = { teal: null, orange: '#ff9a4d', violet: '#9b7bff', pink: '#ff7eb0' };

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribeMotion = (cb: () => void) => (motionQuery.addEventListener('change', cb), () => motionQuery.removeEventListener('change', cb));

type Props = { clip?: Clip; loop?: boolean; replay?: number; color?: BotColor; track?: RefObject<HTMLElement | null> };

/** Opacité réelle d'un élément du DOM : produit des opacités de ses ancêtres (fondus de page, cartes…). */
function domOpacity(el: Element | null) {
  let o = 1;
  for (; el && o > 0; el = el.parentElement) o *= +getComputedStyle(el).opacity;
  return o;
}

/**
 * Hooky du kit (public/models/hooky.glb), joué dans le Canvas global.
 * Un clone et un AnimationMixer par instance ; même logique de lecture que le Hooky.jsx du kit :
 * fondu de 200 ms, un clip ponctuel revient à Idle quand il se termine.
 */
export function Hooky({ clip = 'Idle', loop = clip === 'Idle', replay = 0, color = 'teal', track }: Props) {
  const { scene, animations } = useGLTF(MODEL_URL);
  const reduced = useSyncExternalStore(subscribeMotion, () => motionQuery.matches);

  const { model, mixer, actions, mats } = useMemo(() => {
    const model = clone(scene);
    // Matériaux propres à l'instance : la mascotte suit l'opacité de sa zone (fondu des pages).
    // Toujours « transparent » : basculer ce drapeau recompilerait le shader en plein fondu.
    const mats: THREE.MeshStandardMaterial[] = [];
    const tint = TINTS[color];
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const copy = (mesh.material as THREE.MeshStandardMaterial).clone();
      // Variantes colorées de Flex Hook : seule la coque change de couleur.
      if (tint && copy.name === 'Turquoise satin') copy.color.set(tint);
      copy.userData.opacity = copy.opacity;
      copy.transparent = true;
      mesh.material = copy;
      mats.push(copy);
    });
    const mixer = new THREE.AnimationMixer(model);
    const actions = new Map(animations.map((c) => [c.name, mixer.clipAction(c)]));
    return { model, mixer, actions, mats };
  }, [scene, animations, color]);
  const shownOpacity = useRef(1);

  const current = useRef<THREE.AnimationAction | null>(null);
  const play = useMemo(() => (name: string, repeat: boolean, fade = FADE) => {
    const next = actions.get(name);
    if (!next) return false;
    next.reset().setLoop(repeat ? THREE.LoopRepeat : THREE.LoopOnce, repeat ? Infinity : 1);
    next.clampWhenFinished = !repeat;
    const prev = current.current;
    if (prev && prev !== next) {
      if (fade > 0) {
        prev.fadeOut(fade);
        next.fadeIn(fade);
      } else prev.stop();
    }
    current.current = next;
    next.play();
    mixer.update(0);
    return true;
  }, [actions, mixer]);

  useEffect(() => {
    const onFinished = (e: { action: THREE.AnimationAction }) => {
      queueMicrotask(() => {
        if (e.action === current.current && e.action.paused) play('Idle', true);
      });
    };
    mixer.addEventListener('finished', onFinished);
    return () => {
      mixer.removeEventListener('finished', onFinished);
      // Pas d'uncacheRoot : en StrictMode l'effet est rejoué avec le même mixer.
      mixer.stopAllAction();
      mats.forEach((m) => m.dispose());
      current.current = null;
    };
  }, [mixer, mats, play]);

  useEffect(() => {
    if (reduced) {
      // Mouvement réduit : pose fixe de repos.
      mixer.stopAllAction();
      current.current = null;
      play('Idle', true, 0);
      return;
    }
    if (!play(clip, loop)) play('Idle', true);
  }, [clip, loop, replay, reduced, mixer, play]);

  // L'onglet masqué suspend requestAnimationFrame ; dt borné pour éviter un saut au retour.
  useFrame((_, dt) => {
    if (!reduced) mixer.update(Math.min(dt, 0.05));
    const o = track ? domOpacity(track.current) : 1;
    if (o !== shownOpacity.current) {
      shownOpacity.current = o;
      mats.forEach((m) => (m.opacity = m.userData.opacity * o));
    }
  });

  return <primitive object={model} />;
}
