// src/services/notebookRepository.ts
import { supabase } from '@/lib/supabase';
import { localNotebookHelper, makeDefaultContent, type NewNotebookLangs } from '@/hooks/useLocalNotebook';
import type { Notebook, NotebookMode } from '@/types';

const isCloud = (userId?: string, id?: string) => !!userId && !(id ?? '').startsWith('local-');

export interface NotebookDraft {
  title: string;
  mode: NotebookMode;
  content: any;
  sourceLang: string;
  targetLang: string;
  globalLang: string;
  origin_user_id?: string | null;
  origin_notebook_id?: string | null;
}

export const notebookRepository = {
  async getAll(userId?: string): Promise<Notebook[]> {
    if (!userId) return localNotebookHelper.getAll();
    const { data, error } = await supabase
      .from('notebooks')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async getByShareId(shareId: string): Promise<Notebook | null> {
    const { data, error } = await supabase.from('notebooks').select('*').eq('share_id', shareId).eq('is_published', true).maybeSingle();
    return error ? null : data;
  },

  async getPublicNotebook(id: string): Promise<Notebook | null> {
    const { data, error } = await supabase.from('notebooks').select('*').eq('id', id).eq('is_public', true).maybeSingle();
    return error ? null : data;
  },

  async create(userId: string | undefined, title: string, langs: NewNotebookLangs = {}): Promise<Notebook> {
    if (!userId) return localNotebookHelper.create(title, langs);
    const sourceLang = langs.sourceLang || 'en-US';
    return this.createWithContent(userId, {
      title, mode: 'translate', content: makeDefaultContent(sourceLang),
      sourceLang, targetLang: langs.targetLang || 'id-ID', globalLang: sourceLang,
    });
  },

  async createWithContent(userId: string | undefined, d: NotebookDraft): Promise<Notebook> {
    if (!userId) {
      const nb = localNotebookHelper.create(d.title, { sourceLang: d.sourceLang, targetLang: d.targetLang });
      return localNotebookHelper.update(nb.id, { content: d.content, sourceLang: d.sourceLang, targetLang: d.targetLang, globalLang: d.globalLang });
    }
    const { data, error } = await supabase
      .from('notebooks')
      .insert({
        user_id: userId, title: d.title, mode: d.mode, content: d.content,
        sourceLang: d.sourceLang, targetLang: d.targetLang, globalLang: d.globalLang,
        origin_user_id: d.origin_user_id ?? null, origin_notebook_id: d.origin_notebook_id ?? null,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Notebook>, userId?: string): Promise<Notebook> {
    if (!isCloud(userId, id)) return localNotebookHelper.update(id, updates);
    const { data, error } = await supabase.from('notebooks').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  async remove(id: string, userId?: string): Promise<void> {
    if (!isCloud(userId, id)) return localNotebookHelper.remove(id);
    const { error } = await supabase.from('notebooks').delete().eq('id', id);
    if (error) throw error;
  },

  async togglePublic(id: string, isPublic: boolean, userId?: string): Promise<Notebook> {
    if (!isCloud(userId, id)) return localNotebookHelper.update(id, { is_public: isPublic });
    const { data, error } = await supabase
      .from('notebooks')
      .update({ is_public: isPublic, public_source: 'individual' })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async publish(id: string): Promise<string> {
    const shareId = crypto.randomUUID();
    const { error } = await supabase.from('notebooks').update({ is_published: true, share_id: shareId }).eq('id', id);
    if (error) throw error;
    return shareId;
  },

  async unpublish(id: string): Promise<void> {
    const { error } = await supabase.from('notebooks').update({ is_published: false, share_id: null }).eq('id', id);
    if (error) throw error;
  },

  /** Jika notebook masih ada di folder publik, tetap publik; kalau tidak, jadikan privat. */
  async removeFromPublicView(notebookId: string, userId: string): Promise<void> {
    const { data: links } = await supabase.from('collection_notebooks').select('collection_id').eq('notebook_id', notebookId);
    const ids = (links ?? []).map((c) => c.collection_id);
    if (ids.length) {
      const { data: pub } = await supabase.from('collections').select('id').in('id', ids).eq('is_published', true);
      if (pub && pub.length) return;
    }
    await supabase.from('notebooks').update({ is_public: false, public_source: 'individual' }).eq('id', notebookId).eq('user_id', userId);
  },
};
