// i18n ringan: kunci = teks bahasa Inggris (default). Bahasa Indonesia ada di ./id.ts.
import { useSyncExternalStore } from 'react';
import { id } from './id';

export type Lang = 'en' | 'id';
const KEY = 'lang';
const listeners = new Set<() => void>();

function initial(): Lang {
  try { return localStorage.getItem(KEY) === 'id' ? 'id' : 'en'; } catch { return 'en'; }
}
let current: Lang = typeof window === 'undefined' ? 'en' : initial();
if (typeof document !== 'undefined') document.documentElement.lang = current;

const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };
export const getLang = () => current;

export function setLang(l: Lang) {
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  document.documentElement.lang = l;
  listeners.forEach((fn) => fn());
}

export type Vars = Record<string, string | number>;

export function translate(key: string, vars?: Vars): string {
  const base = current === 'id' ? id[key] ?? key : key;
  return vars ? base.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : base;
}

/** Hook: komponen otomatis render ulang saat bahasa berganti. */
export function useT() {
  useSyncExternalStore(subscribe, getLang, () => 'en' as Lang);
  return translate;
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang, () => 'en' as Lang);
  return { lang, setLang };
}

export const dateLocale = () => (current === 'id' ? 'id-ID' : 'en-US');
