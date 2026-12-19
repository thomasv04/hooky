import { Component, Suspense, useRef, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerspectiveCamera, View } from '@react-three/drei';
import { Hooky } from './Hooky';
import { useCovered, type MascotProps } from './Stage';

/**
 * Un seul canvas WebGL pour toute l'app : chaque <MascotView> est une zone du DOM
 * dans laquelle drei dessine sa scène (rien n'est dessiné hors écran).
 * `flat` = pas de tone mapping, comme le rendu de référence du kit.
 */
export function GlobalCanvas() {
  return (
    <Canvas
      flat
      className="gl-canvas"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40 }}
    >
      <View.Port />
    </Canvas>
  );
}

/** Si le .glb ne charge pas, la zone reste vide au lieu de casser la page. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Camera({ zoom }: { zoom: number }) {
  const { width, height } = useThree((s) => s.size);
  // Cadrage du kit : 4,56 unités de haut centrées sur y = 0,39, bras et boule d'antenne compris.
  // Zone plus haute que large : on recule pour garder la largeur.
  const fit = Math.max(1, (height || 1) / (width || 1));
  return <PerspectiveCamera makeDefault position={[0, 0.39, 7.95 * zoom * fit]} fov={32} />;
}

export default function MascotView3D({ className, style, zoom = 1, layer = 'page', label, ...hooky }: MascotProps) {
  const covered = useCovered();
  const el = useRef<HTMLDivElement>(null);
  return (
    <View ref={el} className={className} style={style} visible={layer === 'overlay' || !covered} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <Camera zoom={zoom} />
      {/* Éclairage du kit */}
      <hemisphereLight args={['#fffaff', '#d4e7fc', 1.65]} />
      <directionalLight position={[-3, 4, 4]} color="#fff5ec" intensity={2.3} />
      <directionalLight position={[4, 1, 3]} color="#d8eeff" intensity={0.51} />
      <directionalLight position={[1, 3, -4]} color="#b7faff" intensity={1.56} />
      <Boundary>
        <Suspense fallback={null}>
          <Hooky {...hooky} track={el} />
        </Suspense>
      </Boundary>
    </View>
  );
}
