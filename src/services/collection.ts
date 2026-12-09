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

/** Satu query untuk semua koleksi (sebelumnya satu query per koleksi). */
export async function fetchNotebookIdsByCollections(collectionIds: string[]): Promise<Record<string, string[]>> {
  const map: Record<string, string[]> = {};
  collectionIds.forEach((id) => { map[id] = []; });
  if (!collectionIds.length) return map;
  const { data, error } = await supabase.from('collection_notebooks').select('collection_id, notebook_id').in('collection_id', collectionIds);
  if (error) throw error;
  (data ?? []).forEach((r: any) => map[r.collection_id]?.push(r.notebook_id));
  return map;
}

/** Jadikan koleksi publik/privat dan sinkronkan status publik catatan di dalamnya. */
export async function setCollectionPublic(collectionId: string, isPublic: boolean, userId: string): Promise<void> {
  await togglePublicCollection(collectionId, isPublic);
  const ids = await fetchNotebookIdsByCollection(collectionId);
  if (!ids.length) return;

  if (isPublic) {
    await supabase.from('notebooks').update({ is_public: true, public_source: 'collection' }).in('id', ids).eq('user_id', userId);
    return;
  }
  // Catatan yang masih ada di koleksi publik lain tetap publik.
  const { data: others } = await supabase.from('collection_notebooks').select('notebook_id, collection_id').in('notebook_id', ids).neq('collection_id', collectionId);
  const otherCollectionIds = [...new Set((others ?? []).map((r: any) => r.collection_id))];
  let publicOthers = new Set<string>();
  if (otherCollectionIds.length) {
    const { data: pub } = await supabase.from('collections').select('id').in('id', otherCollectionIds).eq('is_published', true);
    publicOthers = new Set((pub ?? []).map((c: any) => c.id));
  }
  const stillPublic = new Set((others ?? []).filter((r: any) => publicOthers.has(r.collection_id)).map((r: any) => r.notebook_id));
  const toPrivate = ids.filter((id) => !stillPublic.has(id));
  if (toPrivate.length) await supabase.from('notebooks').update({ is_public: false, public_source: 'individual' }).in('id', toPrivate).eq('user_id', userId);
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
    .update({ is_published: isPublic })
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