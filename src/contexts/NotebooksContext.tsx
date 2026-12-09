// src/contexts/NotebooksContext.tsx
// Satu tempat untuk data catatan. Menggantikan state notebooks yang tersebar di App.tsx.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { notebookRepository, type NotebookDraft } from '@/services/notebookRepository';
import { localNotebookHelper } from '@/hooks/useLocalNotebook';
import { useToast } from '@/components/ui/toast';
import type { Notebook, NotebookMode } from '@/types';

export const FREE_NOTEBOOK_LIMIT = 50;
export const GUEST_NOTEBOOK_LIMIT = 1;

export type CreateCheck =
  | { ok: true }
  | { ok: false; reason: 'guest-limit' | 'premium-count' | 'premium-mode' };

interface Value {
  notebooks: Notebook[];
  loading: boolean;
  get: (id: string | null | undefined) => Notebook | null;
  canCreate: (mode?: NotebookMode) => CreateCheck;
  create: (title: string, mode: NotebookMode) => Promise<Notebook>;
  save: (id: string, updates: Partial<Notebook>) => Promise<Notebook>;
  remove: (id: string) => Promise<void>;
  setPublic: (id: string, isPublic: boolean) => Promise<void>;
  importMany: (items: NotebookDraft[]) => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<Value | null>(null);

export function NotebooksProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [loading, setLoading] = useState(true);
  const userId = user?.id;
  const prevUser = useRef<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      setNotebooks(await notebookRepository.getAll(userId));
    } catch (e) {
      console.error('Gagal memuat catatan', e);
      setNotebooks([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      // Tamu → login: pindahkan draft lokal ke akun, lalu hapus dari perangkat.
      if (userId && prevUser.current === undefined) {
        const drafts = localNotebookHelper.getAll();
        if (drafts.length) {
          try {
            for (const d of drafts.slice().reverse()) {
              await notebookRepository.createWithContent(userId, {
                title: d.title, mode: d.mode, content: d.content,
                sourceLang: d.sourceLang, targetLang: d.targetLang, globalLang: d.globalLang,
              });
            }
            localNotebookHelper.clear();
            if (!cancelled) toast('Draft-mu sudah tersimpan ke akunmu 🎉');
          } catch (e) {
            console.error('Migrasi draft gagal', e);
          }
        }
      }
      prevUser.current = userId;
      if (!cancelled) await refresh();
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, authLoading]);

  const get = useCallback((id?: string | null) => (id ? notebooks.find((n) => n.id === id) ?? null : null), [notebooks]);

  const canCreate = useCallback((mode: NotebookMode = 'focus'): CreateCheck => {
    if (!user) return notebooks.length >= GUEST_NOTEBOOK_LIMIT ? { ok: false, reason: 'guest-limit' } : { ok: true };
    if (!user.is_premium) {
      if (mode !== 'focus') return { ok: false, reason: 'premium-mode' };
      if (notebooks.length >= FREE_NOTEBOOK_LIMIT) return { ok: false, reason: 'premium-count' };
    }
    return { ok: true };
  }, [user, notebooks.length]);

  const create = useCallback(async (title: string, mode: NotebookMode) => {
    const nb = await notebookRepository.create(userId, title, mode);
    setNotebooks((p) => [nb, ...p]);
    return nb;
  }, [userId]);

  const save = useCallback(async (id: string, updates: Partial<Notebook>) => {
    const updated = await notebookRepository.update(id, updates, userId);
    setNotebooks((p) => p.map((n) => (n.id === id ? { ...n, ...updated } : n)));
    return updated;
  }, [userId]);

  const remove = useCallback(async (id: string) => {
    await notebookRepository.remove(id, userId);
    setNotebooks((p) => p.filter((n) => n.id !== id));
  }, [userId]);

  const setPublic = useCallback(async (id: string, isPublic: boolean) => {
    const updated = await notebookRepository.togglePublic(id, isPublic, userId);
    setNotebooks((p) => p.map((n) => (n.id === id ? { ...n, ...updated } : n)));
  }, [userId]);

  const importMany = useCallback(async (items: NotebookDraft[]) => {
    const created: Notebook[] = [];
    for (const it of items) created.push(await notebookRepository.createWithContent(userId, it));
    setNotebooks((p) => [...created.reverse(), ...p]);
  }, [userId]);

  const value = useMemo(() => ({ notebooks, loading, get, canCreate, create, save, remove, setPublic, importMany, refresh }),
    [notebooks, loading, get, canCreate, create, save, remove, setPublic, importMany, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNotebooks() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNotebooks harus di dalam <NotebooksProvider>');
  return v;
}
