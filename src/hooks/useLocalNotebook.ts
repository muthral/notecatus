// src/hooks/useLocalNotebook.ts — draft milik tamu (belum login), disimpan di localStorage.
import type { Notebook } from '@/types';

const STORAGE_KEY = 'vokaloop-notebooks';

function loadAll(): Notebook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAll(notebooks: Notebook[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(notebooks)); } catch { /* quota / private mode */ }
}

const space = { type: 'text', text: ' ' };

/** Notebook default: 5 baris, tiap baris satu blok kata (tanpa blok terjemahan). Terjemahan bisa ditambah kapan saja. */
export function makeDefaultContent(sourceLang = 'en-US') {
  const stamp = Date.now();
  return {
    type: 'doc',
    content: Array.from({ length: 5 }, (_, i) => ({
      type: 'paragraph',
      content: [space, { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: sourceLang, pairId: `pair-${stamp}-${i}` } }, space],
    })),
  };
}

export interface NewNotebookLangs { sourceLang?: string; targetLang?: string }

export const localNotebookHelper = {
  getAll: loadAll,
  makeDefaultContent,

  create: (title: string, langs: NewNotebookLangs = {}): Notebook => {
    const sourceLang = langs.sourceLang || 'en-US';
    const targetLang = langs.targetLang || 'id-ID';
    const now = new Date().toISOString();
    const nb: Notebook = {
      id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: 'guest',
      title,
      mode: 'translate',
      content: makeDefaultContent(sourceLang),
      sourceLang,
      targetLang,
      globalLang: sourceLang,
      is_published: false,
      is_public: false,
      share_id: null,
      created_at: now,
      updated_at: now,
    };
    saveAll([nb, ...loadAll()]);
    return nb;
  },

  update: (id: string, updates: Partial<Notebook>): Notebook => {
    const updated = loadAll().map((nb) => (nb.id === id ? { ...nb, ...updates, updated_at: new Date().toISOString() } : nb));
    saveAll(updated);
    return updated.find((nb) => nb.id === id)!;
  },

  remove: (id: string) => saveAll(loadAll().filter((nb) => nb.id !== id)),
  clear: () => saveAll([]),
};
