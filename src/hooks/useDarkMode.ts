// src/hooks/useDarkMode.ts — store global kecil, semua komponen selalu sinkron.
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const isDark = () => document.documentElement.classList.contains('dark');

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setDark(next: boolean) {
  const root = document.documentElement;
  root.classList.add('no-transitions');
  root.classList.toggle('dark', next);
  try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* private mode */ }
  listeners.forEach((l) => l());
  setTimeout(() => root.classList.remove('no-transitions'), 60);
}

export function useDarkMode() {
  const darkMode = useSyncExternalStore(subscribe, isDark, () => false);
  return { darkMode, toggleDarkMode: () => setDark(!isDark()), setDarkMode: setDark };
}
