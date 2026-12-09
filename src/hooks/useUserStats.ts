// src/hooks/useUserStats.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface UserStats {
  total_points: number;
  total_notebooks: number;
  current_league: number;
  streak_days: number;
  total_diamonds: number;
  total_quizzes: number;
  daily_quiz_counts: Record<string, number>;
}

export function useUserStats(userId: string | undefined) {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (!userId) {
      setStats(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const lastQuest = data.last_quest_date ? new Date(data.last_quest_date) : null;
  
  let correctedStreak = data.streak_days || 0;
  if (!lastQuest) {
    correctedStreak = 0;
  } else {
    lastQuest.setHours(0, 0, 0, 0);
    if (lastQuest.getTime() !== today.getTime() && lastQuest.getTime() !== yesterday.getTime()) {
      correctedStreak = 0;
    }
  }
  
  setStats({ ...data, streak_days: correctedStreak });
} else {
  setStats(null);
}
    } catch (err) {
      console.error('Failed to fetch user stats:', err);
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const updateStats = useCallback(async (updates: Partial<UserStats>) => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('user_stats')
        .update(updates)
        .eq('user_id', userId);

      if (error) throw error;

      setStats(prev => prev ? { ...prev, ...updates } : null);
    } catch (err) {
      console.error('Failed to update user stats:', err);
    }
  }, [userId]);

  const addPoints = useCallback(async (points: number) => {
    if (!userId) return;

    try {
      const { data: current, error } = await supabase
        .from('user_stats')
        .select('total_points, streak_days, updated_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (error || !current) return;

      const updates: any = {
        total_points: (current.total_points || 0) + points,
      };

      await supabase
        .from('user_stats')
        .update(updates)
        .eq('user_id', userId);

      setStats(prev => prev ? { ...prev, ...updates } : null);
    } catch (err) {
      console.error('Failed to add points:', err);
    }
  }, [userId]);

  const addQuiz = useCallback(async () => {
    if (!userId) return;

    try {
  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }).format(date);

  const today = formatDate(new Date());

  const { data: current, error } = await supabase
    .from('user_stats')
    .select('total_quizzes, daily_quiz_counts')
    .eq('user_id', userId)
    .maybeSingle();


      if (error || !current) return;

      const daily = current.daily_quiz_counts || {};
      daily[today] = (daily[today] || 0) + 1;

      await supabase
        .from('user_stats')
        .update({
          total_quizzes: (current.total_quizzes || 0) + 1,
          daily_quiz_counts: daily,
        })
        .eq('user_id', userId);

      setStats(prev => prev ? {
        ...prev,
        total_quizzes: (prev.total_quizzes || 0) + 1,
        daily_quiz_counts: daily,
      } : null);
    } catch (err) {
      console.error('Failed to add quiz:', err);
    }
  }, [userId]);

  const addDiamond = useCallback(async () => {
    if (!userId) return;

    try {
      const { data: current, error } = await supabase
        .from('user_stats')
        .select('total_diamonds')
        .eq('user_id', userId)
        .maybeSingle();

      if (error || !current) return;

      await supabase
        .from('user_stats')
        .update({ total_diamonds: (current.total_diamonds || 0) + 1 })
        .eq('user_id', userId);

      setStats(prev => prev ? {
        ...prev,
        total_diamonds: (prev.total_diamonds || 0) + 1,
      } : null);
    } catch (err) {
      console.error('Failed to add diamond:', err);
    }
  }, [userId]);

  return {
    stats,
    loading,
    fetchStats,
    updateStats,
    addPoints,
    addQuiz,
    addDiamond,
  };
}