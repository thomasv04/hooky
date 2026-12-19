import confetti from 'canvas-confetti';

const COLORS = ['#ff8a3d', '#2dd4bf', '#7c5cf0', '#ffd166', '#5aa9ff'];
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function celebrate(big = false) {
  if (reduced()) return;
  const base = { colors: COLORS, zIndex: 200, disableForReducedMotion: true, ticks: 220 };
  confetti({ ...base, particleCount: big ? 140 : 70, spread: big ? 100 : 70, origin: { y: 0.6 }, startVelocity: big ? 55 : 40 });
  if (big) {
    setTimeout(() => confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }), 180);
    setTimeout(() => confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }), 300);
  }
}
