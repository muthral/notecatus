import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { countQuestions, MIN_QUIZ_QUESTIONS } from '@/utils/parseAudioBlocks';
import type { Notebook } from '@/types';

export const MAX_QUEST_PER_DAY = 10;
export const MAX_NOTEBOOK_PER_DAY = 3;

export interface TodayQuests { count: number; notebookCounts: Record<string, number> }

export function useQuest(userId: string | undefined, isPremium = false) {
  /** Koleksi quest yang dipilih (sudah dibersihkan dari koleksi yang telah dihapus). */
  const getQuestCollections = useCallback(async (validIds: string[]): Promise<string[]> => {
    if (!userId) return [];
    const { data } = await supabase.from('profiles').select('quest_collections').eq('id', userId).maybeSingle();
    const saved: string[] = data?.quest_collections ?? [];
    const valid = new Set(validIds);
    const filtered = saved.filter((id) => valid.has(id));
    if (filtered.length !== saved.length) await supabase.from('profiles').update({ quest_collections: filtered }).eq('id', userId);
    return filtered;
  }, [userId]);

  const saveQuestCollections = useCallback(async (ids: string[]) => {
    if (!userId) return;
    const { error } = await supabase.from('profiles').update({ quest_collections: ids }).eq('id', userId);
    if (error) throw error;
  }, [userId]);

  const getTodayQuests = useCallback(async (): Promise<TodayQuests> => {
    if (!userId) return { count: 0, notebookCounts: {} };
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const { data, error } = await supabase.from('quest_history').select('notebook_id').eq('user_id', userId).gte('played_at', start.toISOString()).lt('played_at', end.toISOString());
    if (error) { console.error(error); return { count: 0, notebookCounts: {} }; }
    const notebookCounts: Record<string, number> = {};
    (data ?? []).forEach((r: any) => { notebookCounts[r.notebook_id] = (notebookCounts[r.notebook_id] || 0) + 1; });
    return { count: data?.length ?? 0, notebookCounts };
  }, [userId]);

  /** Pilih satu catatan acak dari koleksi terpilih, memakai data catatan yang sudah ada di memori (hemat query). */
  const pickQuest = useCallback(async (collectionIds: string[], notebooks: Notebook[], today: TodayQuests): Promise<{ notebook: Notebook | null; message: string | null }> => {
    if (!collectionIds.length) return { notebook: null, message: 'Pilih minimal satu koleksi dulu.' };
    if (!isPremium && today.count >= MAX_QUEST_PER_DAY) return { notebook: null, message: `Batas ${MAX_QUEST_PER_DAY} quest hari ini tercapai. Lanjut lagi besok ya!` };

    const { data, error } = await supabase.from('collection_notebooks').select('notebook_id').in('collection_id', collectionIds);
    if (error) return { notebook: null, message: 'Gagal mengambil quest. Periksa koneksimu lalu coba lagi.' };
    const ids = new Set((data ?? []).map((r: any) => r.notebook_id));
    if (!ids.size) return { notebook: null, message: 'Koleksi yang dipilih masih kosong.' };

    const eligible = notebooks.filter((n) => ids.has(n.id) && countQuestions(n.content) >= MIN_QUIZ_QUESTIONS);
    if (!eligible.length) return { notebook: null, message: `Belum ada catatan dengan minimal ${MIN_QUIZ_QUESTIONS} soal di koleksi ini.` };

    const available = isPremium ? eligible : eligible.filter((n) => (today.notebookCounts[n.id] || 0) < MAX_NOTEBOOK_PER_DAY);
    if (!available.length) return { notebook: null, message: `Tiap catatan dibatasi ${MAX_NOTEBOOK_PER_DAY}× per hari. Coba koleksi lain.` };

    return { notebook: available[Math.floor(Math.random() * available.length)], message: null };
  }, [isPremium]);

  return { getQuestCollections, saveQuestCollections, getTodayQuests, pickQuest };
}
