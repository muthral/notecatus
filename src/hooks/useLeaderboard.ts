// src/hooks/useLeaderboard.ts — penentuan liga/grup dilakukan di database (ensure_weekly_entry).
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getWeekStart } from '@/lib/dates';

export interface LeaderboardUser {
  user_id: string;
  points: number;
  rank: number;
  full_name: string;
  username: string;
  avatar_url: string;
}

export interface LeaderboardData {
  league_id: number;
  group_id: number;
  users: LeaderboardUser[];
  userRank: number;
  totalUsers: number;
  userPoints: number;
}

export function useLeaderboard(userId: string | undefined) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(!!userId);
  const [error, setError] = useState(false);

  const fetchLeaderboard = useCallback(async () => {
    if (!userId) { setLeaderboard(null); setLoading(false); return; }
    setLoading(true); setError(false);
    try {
      const weekStart = getWeekStart();
      const { data: mine, error: rpcErr } = await supabase.rpc('ensure_weekly_entry', { p_user_id: userId, p_week_start: weekStart });
      const entry = Array.isArray(mine) ? mine[0] : mine;
      if (rpcErr || !entry) throw rpcErr ?? new Error('no entry');

      const { data: rows, error: rowsErr } = await supabase
        .from('weekly_leaderboard')
        .select('user_id, points')
        .eq('week_start', weekStart).eq('league_id', entry.league_id).eq('group_id', entry.group_id)
        .order('points', { ascending: false })
        .limit(30);
      if (rowsErr) throw rowsErr;

      const ids = (rows ?? []).map((r) => r.user_id);
      const { data: profiles } = ids.length
        ? await supabase.from('profiles').select('id, display_name, username, avatar_url').in('id', ids)
        : { data: [] as any[] };
      const map = new Map((profiles ?? []).map((p: any) => [p.id, p]));

      const users: LeaderboardUser[] = (rows ?? []).map((r, i) => {
        const p: any = map.get(r.user_id);
        return { user_id: r.user_id, points: r.points || 0, rank: i + 1, full_name: p?.display_name || 'User', username: p?.username || `user_${r.user_id.slice(0, 8)}`, avatar_url: p?.avatar_url || '' };
      });
      const idx = users.findIndex((u) => u.user_id === userId);
      setLeaderboard({ league_id: entry.league_id, group_id: entry.group_id, users, userRank: idx >= 0 ? idx + 1 : users.length + 1, totalUsers: users.length, userPoints: entry.points || 0 });
    } catch (e) {
      console.error('fetchLeaderboard', e);
      setError(true);
    } finally { setLoading(false); }
  }, [userId]);

  useEffect(() => { fetchLeaderboard(); }, [fetchLeaderboard]);

  return {
    leaderboard, loading, error, refetch: fetchLeaderboard,
    userLeague: leaderboard?.league_id ?? 3,
    userGroup: leaderboard?.group_id ?? 1,
  };
}
