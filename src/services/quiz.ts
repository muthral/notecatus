// src/services/quiz.ts — pennotebook hasil quiz/quest (kontrak RPC Supabase tidak berubah).
import { supabase } from '@/lib/supabase';

const dateStr = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }).format(d);

export interface QuizRecordInput {
  userId: string;
  notebookId: string;
  points: number;
  isQuest: boolean;
}

/** Mengembalikan true jika semua langkah penting berhasil. Tiap langkah diisolasi agar satu kegagalan tidak membatalkan yang lain. */
export async function recordQuizResult({ userId, notebookId, points, isQuest }: QuizRecordInput): Promise<boolean> {
  let ok = true;
  try {
    const first = await supabase
      .from('user_stats')
      .select('total_quizzes, daily_quiz_counts')
      .eq('user_id', userId)
      .maybeSingle();
    if (first.error) throw first.error;
    let stats = first.data;
    if (!stats) {
      await supabase.from('user_stats').insert({ user_id: userId, last_quest_date: null });
      ({ data: stats } = await supabase.from('user_stats').select('total_quizzes, daily_quiz_counts').eq('user_id', userId).maybeSingle());
    }

    const today = dateStr();
    const daily = { ...(stats?.daily_quiz_counts || {}) } as Record<string, number>;
    daily[today] = (daily[today] || 0) + 1;

    if (isQuest) {
      const { error: streakErr } = await supabase.rpc('update_user_streak', { p_user_id: userId, p_today: today });
      if (streakErr) { console.error('Streak gagal', streakErr); ok = false; }
      const { error: histErr } = await supabase.from('quest_history').insert({ user_id: userId, notebook_id: notebookId, played_at: new Date().toISOString() });
      if (histErr) { console.error('Riwayat quest gagal', histErr); ok = false; }
    }

    if (points > 0) {
      const { error: pErr } = await supabase.rpc('add_leaderboard_points', { p_user_id: userId, p_points: points });
      if (pErr) { console.error('Poin gagal', pErr); ok = false; }
    }

    const { error: uErr } = await supabase
      .from('user_stats')
      .update({ total_quizzes: (stats?.total_quizzes || 0) + 1, daily_quiz_counts: daily, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (uErr) { console.error('Statistik gagal', uErr); ok = false; }
  } catch (e) {
    console.error('recordQuizResult', e);
    ok = false;
  }
  return ok;
}
