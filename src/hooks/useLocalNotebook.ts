// src/hooks/useLocalNotebook.ts — draft milik tamu (belum login), disimpan di localStorage.
import type { Notebook, NotebookMode } from '@/types';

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

export function makeDefaultContent(mode: NotebookMode, sourceLang = 'en-US', targetLang = 'id-ID') {
  if (mode === 'custom') return { type: 'doc', content: [{ type: 'paragraph', content: [] }] };

  const sp = (t = '  ') => ({ type: 'text', text: t });
  const rows = 5;

  if (mode === 'translate') {
    const stamp = Date.now();
    return {
      type: 'doc',
      content: Array.from({ length: rows }, (_, i) => {
        const pairId = `pair-${stamp}-${i}`;
        return {
          type: 'paragraph',
          content: [
            sp(' '),
            { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: sourceLang, pairId } },
            sp(' '),
            { type: 'audioBlock', attrs: { word: '', audioType: 'translation', lang: targetLang, pairId } },
            sp(' '),
          ],
        };
      }),
    };
  }

  return {
    type: 'doc',
    content: Array.from({ length: rows }, () => ({
      type: 'paragraph',
      content: [sp(), { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: sourceLang, pairId: '' } }, sp()],
    })),
  };
}

export const localNotebookHelper = {
  getAll: loadAll,
  makeDefaultContent,

  create: (title: string, mode: NotebookMode = 'focus'): Notebook => {
    const now = new Date().toISOString();
    const nb: Notebook = {
      id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: 'guest',
      title,
      mode,
      content: makeDefaultContent(mode),
      sourceLang: 'en-US',
      targetLang: 'id-ID',
      globalLang: 'en-US',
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
