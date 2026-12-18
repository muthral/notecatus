import { notebookRepository } from './notebookRepository';
// src/services/collection.ts
import { supabase } from '@/lib/supabase';
import type { Collection } from '@/types';

export async function fetchCollections(userId: string): Promise<Collection[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function createCollection(userId: string, name: string): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .insert({ user_id: userId, name })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCollection(id: string, name: string): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .update({ name })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCollection(id: string): Promise<void> {
  const { error } = await supabase.from('collections').delete().eq('id', id);
  if (error) throw error;
}

export async function addNotebookToCollection(collectionId: string, notebookId: string): Promise<void> {
  const { data: existing } = await supabase
    .from('collection_notebooks')
    .select('*')
    .eq('collection_id', collectionId)
    .eq('notebook_id', notebookId)
    .maybeSingle();

  if (existing) return;

  const { error } = await supabase.from('collection_notebooks').insert({
    collection_id: collectionId,
    notebook_id: notebookId,
  });
  if (error) throw error;
}

export async function removeNotebookFromCollection(collectionId: string, notebookId: string): Promise<void> {
  const { error } = await supabase
    .from('collection_notebooks')
    .delete()
    .eq('collection_id', collectionId)
    .eq('notebook_id', notebookId);
  if (error) throw error;
}

export async function removeNotebookFromCollectionPublicView(collectionId: string, notebookId: string): Promise<void> {
  const { error } = await supabase
    .from('collection_notebooks')
    .delete()
    .eq('collection_id', collectionId)
    .eq('notebook_id', notebookId);
  if (error) throw error;
}

/** Satu query untuk semua folder (sebelumnya satu query per folder). */
export async function fetchNotebookIdsByCollections(collectionIds: string[]): Promise<Record<string, string[]>> {
  const map: Record<string, string[]> = {};
  collectionIds.forEach((id) => { map[id] = []; });
  if (!collectionIds.length) return map;
  const { data, error } = await supabase.from('collection_notebooks').select('collection_id, notebook_id').in('collection_id', collectionIds);
  if (error) throw error;
  (data ?? []).forEach((r: any) => map[r.collection_id]?.push(r.notebook_id));
  return map;
}

/** Jadikan folder publik/privat dan sinkronkan status publik notebook di dalamnya. */
export async function setCollectionPublic(collectionId: string, isPublic: boolean, userId: string): Promise<void> {
  // Hanya mengatur tampil di profil. Link share dan notebook di dalamnya tidak ikut diubah.
  void userId;
  await togglePublicCollection(collectionId, isPublic);
}

export async function fetchNotebookIdsByCollection(collectionId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('collection_notebooks')
    .select('notebook_id')
    .eq('collection_id', collectionId);
  if (error) return [];
  return (data || []).map((item: any) => item.notebook_id);
}

export async function publishCollection(collectionId: string): Promise<string> {
  const shareId = crypto.randomUUID();
  const { error } = await supabase
    .from('collections')
    .update({ share_id: shareId, is_published: true })
    .eq('id', collectionId);
  if (error) throw error;
  return shareId;
}

export async function unpublishCollection(collectionId: string): Promise<void> {
  const { error } = await supabase
    .from('collections')
    .update({ share_id: null, is_published: false })
    .eq('id', collectionId);
  if (error) throw error;
}

export async function togglePublicCollection(collectionId: string, isPublic: boolean): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .update({ show_on_profile: isPublic })
    .eq('id', collectionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getCollectionByShareId(shareId: string): Promise<{ collection: any; notebooks: any[] } | null> {
  const { data: collection, error } = await supabase
    .from('collections')
    .select('*')
    .eq('share_id', shareId)
    .eq('is_published', true)
    .single();
  
  if (error || !collection) {
    return null;
  }

  const { data: notebookIds, error: linkError } = await supabase
    .from('collection_notebooks')
    .select('notebook_id')
    .eq('collection_id', collection.id);

  if (linkError || !notebookIds || notebookIds.length === 0) {
    return { collection, notebooks: [] };
  }

  const { data: notebooks, error: nbError } = await supabase
    .from('notebooks')
    .select('*')
    .in('id', notebookIds.map(item => item.notebook_id));

  if (nbError) {
    return { collection, notebooks: [] };
  }

  return {
    collection,
    notebooks: notebooks || [],
  };
}
/** Salin folder beserta isinya ke akun pengguna (dipakai halaman link dan halaman profil). */
export async function saveFolderCopy(userId: string, name: string, notebooks: Notebook[]) {
  const { data: col, error } = await supabase.from('collections').insert({ user_id: userId, name: `${name.slice(0, 48)} (copy)` }).select().single();
  if (error || !col) throw error;
  const ids: string[] = [];
  for (const nb of notebooks) {
    const n = await notebookRepository.createWithContent(userId, {
      title: nb.title, mode: nb.mode, content: nb.content,
      sourceLang: nb.sourceLang || 'en-US', targetLang: nb.targetLang || 'id-ID', globalLang: nb.globalLang || 'en-US',
      origin_user_id: nb.origin_user_id ?? nb.user_id, origin_notebook_id: nb.origin_notebook_id ?? nb.id,
    });
    ids.push(n.id);
  }
  if (ids.length) {
    const { error: linkError } = await supabase.from('collection_notebooks').insert(ids.map((id) => ({ collection_id: col.id, notebook_id: id })));
    if (linkError) throw linkError; // jangan diam-diam gagal: folder tanpa isi dianggap gagal
  }
}
