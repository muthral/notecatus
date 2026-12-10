// Tema: terang (sage), gelap, dan pink. Store global kecil agar semua komponen sinkron.
import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark' | 'pink';
const listeners = new Set<() => void>();

function current(): Theme {
  const c = document.documentElement.classList;
  return c.contains('dark') ? 'dark' : c.contains('pink') ? 'pink' : 'light';
}
const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function setTheme(t: Theme) {
  const root = document.documentElement;
  root.classList.add('no-transitions');
  root.classList.toggle('dark', t === 'dark');
  root.classList.toggle('pink', t === 'pink');
  try { localStorage.setItem('theme', t); } catch { /* private mode */ }
  listeners.forEach((l) => l());
  setTimeout(() => root.classList.remove('no-transitions'), 60);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, () => 'light' as Theme);
  return { theme, setTheme };
}
