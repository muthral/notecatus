// src/hooks/useReport.ts
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or fake account' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'other', label: 'Other' },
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
      return { error: 'You must be signed in to report.' };
    }

    if (currentUserId === targetUserId) {
      return { error: 'You cannot report yourself.' };
    }

    if (reason === 'other' && !detail?.trim()) {
      return { error: 'Please add details for your report.' };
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
      return { error: 'Could not send the report. Please try again.' };
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  return {
    submitReport,
    loading,
  };
}