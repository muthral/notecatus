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

const subscribe = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };
export const getLang = () => current;

function syncMeta() {
  if (typeof document === 'undefined') return;
  const title = translate('notecatus — vocabulary notebook');
  document.title = title;
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
  const desc = translate('Write words, listen on repeat, scan book pages, and quiz yourself.');
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc);
  document.querySelector('meta[name="description"]')?.setAttribute('content', `notecatus — ${desc}`);
}

export function setLang(l: Lang) {
  current = l;
  try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  document.documentElement.lang = l;
  syncMeta();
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

if (typeof document !== 'undefined') { document.documentElement.lang = current; if (current !== 'en') syncMeta(); }
