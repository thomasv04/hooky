import { useSyncExternalStore } from 'react';

/** Thème : « auto » suit le système. Le script de index.html l'applique avant le premier rendu. */
export type ThemePref = 'auto' | 'light' | 'dark';

const KEY = 'hooky:theme';
const dark = matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

function read(): ThemePref {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'auto';
}

function apply() {
  const pref = read();
  const isDark = pref === 'dark' || (pref === 'auto' && dark.matches);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0e1424' : '#f2f5fb');
}

dark.addEventListener('change', apply);

export function setTheme(pref: ThemePref) {
  if (pref === 'auto') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, pref);
  apply();
  listeners.forEach((l) => l());
}

export function useTheme() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
  );
}
