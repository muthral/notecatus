// src/hooks/useCollection.ts
import { useCallback, useState } from 'react';
import * as svc from '../services/collection';
import { supabase } from '@/lib/supabase';
import type { Collection } from '../types';

export function useCollection(userId: string | undefined) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(false);
  const [collectionNotebooks, setCollectionNotebooks] = useState<Record<string, string[]>>({});

  const loadCollections = useCallback(async () => {
    if (!userId) { setCollections([]); setCollectionNotebooks({}); return; }
    setLoading(true);
    try {
      const data = await svc.fetchCollections(userId);
      setCollections(data);
      setCollectionNotebooks(await svc.fetchNotebookIdsByCollections(data.map((c) => c.id)));
    } catch (e) {
      console.error('Failed to load folders', e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const addToCollection = useCallback(async (collectionId: string, notebookId: string) => {
    await svc.addNotebookToCollection(collectionId, notebookId);
    setCollectionNotebooks((p) => ({ ...p, [collectionId]: [...new Set([...(p[collectionId] || []), notebookId])] }));
  }, []);

  const removeFromCollection = useCallback(async (collectionId: string, notebookId: string) => {
    await svc.removeNotebookFromCollection(collectionId, notebookId);
    setCollectionNotebooks((p) => ({ ...p, [collectionId]: (p[collectionId] || []).filter((id) => id !== notebookId) }));
  }, []);

  const createCollection = useCallback(async (name: string) => {
    if (!userId || !name.trim()) return;
    const col = await svc.createCollection(userId, name.trim());
    setCollections((p) => [col, ...p]);
    setCollectionNotebooks((p) => ({ ...p, [col.id]: [] }));
    return col;
  }, [userId]);

  const renameCollection = useCallback(async (id: string, name: string) => {
    await svc.updateCollection(id, name);
    setCollections((p) => p.map((c) => (c.id === id ? { ...c, name } : c)));
  }, []);

  const removeCollection = useCallback(async (id: string) => {
    await svc.deleteCollection(id);
    if (userId) {
      // Bersihkan dari pilihan quest agar tidak menggantung.
      const { data } = await supabase.from('profiles').select('quest_collections').eq('id', userId).maybeSingle();
      const cur: string[] = data?.quest_collections ?? [];
      if (cur.includes(id)) await supabase.from('profiles').update({ quest_collections: cur.filter((c) => c !== id) }).eq('id', userId);
    }
    setCollections((p) => p.filter((c) => c.id !== id));
    setCollectionNotebooks((p) => { const c = { ...p }; delete c[id]; return c; });
  }, [userId]);

  const setPublic = useCallback(async (id: string, isPublic: boolean) => {
    if (!userId) return;
    await svc.setCollectionPublic(id, isPublic, userId);
    setCollections((p) => p.map((c) => (c.id === id ? { ...c, show_on_profile: isPublic } : c)));
  }, [userId]);

  return { collections, collectionNotebooks, loading, loadCollections, createCollection, renameCollection, removeCollection, addToCollection, removeFromCollection, setPublic };
}
