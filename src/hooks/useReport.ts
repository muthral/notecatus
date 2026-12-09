// src/hooks/useReport.ts
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam atau akun palsu' },
  { value: 'inappropriate', label: 'Konten tidak pantas' },
  { value: 'harassment', label: 'Pelecehan atau perundungan' },
  { value: 'other', label: 'Lainnya' },
] as const;

export type ReportReason = typeof REPORT_REASONS[number]['value'];

export function useReport(currentUserId: string | undefined) {
  const [loading, setLoading] = useState(false);

  const submitReport = useCallback(async (
    targetUserId: string,
    reason: ReportReason,
    detail?: string
  ) => {
    if (!currentUserId) {
      return { error: 'Kamu harus masuk untuk mengirim laporan' };
    }

    if (currentUserId === targetUserId) {
      return { error: 'You cannot report yourself' };
    }

    if (reason === 'other' && !detail?.trim()) {
      return { error: 'Please provide details for your report' };
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('reports')
        .insert({
          reporter_id: currentUserId,
          target_user_id: targetUserId,
          reason: reason,
          reason_detail: detail || null,
        });

      if (error) throw error;

      return { success: true };
    } catch (err) {
      console.error('Failed to submit report:', err);
      return { error: 'Failed to submit report. Please try again.' };
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  return {
    submitReport,
    loading,
  };
}