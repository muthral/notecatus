// src/pages/ReportModal.tsx
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useReport, REPORT_REASONS, ReportReason } from '@/hooks/useReport';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { useT } from '@/i18n';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUserId: string;
  targetUsername: string;
}

export default function ReportModal({
  isOpen,
  onClose,
  targetUserId,
  targetUsername,
}: ReportModalProps) {
  const t = useT();
  const { user } = useAuth();
  const { submitReport, loading } = useReport(user?.id);
  const [reason, setReason] = useState<ReportReason>('spam');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!user) {
      setError(t('You must be signed in to report.'));
      return;
    }

    if (reason === 'other' && !detail.trim()) {
      setError(t('Please add details for your report.'));
      return;
    }

    setError('');
    const result = await submitReport(targetUserId, reason, detail);

    if (result.error) {
      setError(t(result.error));
    } else {
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setReason('spam');
        setDetail('');
      }, 2000);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{t('Report user')}</DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center py-6 space-y-3">
            <CheckCircle className="h-12 w-12 text-success" />
            <p className="text-center font-medium">{t('Report sent')}</p>
            <p className="text-sm text-muted-foreground text-center">
              {t('Thank you for helping keep notecatus safe.')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t('Reporting')} <span className="font-medium text-foreground">@{targetUsername}</span>
            </p>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label>{t('Reason')}</Label>
              <select value={reason} onChange={(e) => setReason(e.target.value as ReportReason)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{t(r.label)}</option>)}
              </select>
            </div>

            {reason === 'other' && (
              <div className="space-y-2">
                <Label htmlFor="detail">{t('Details')}</Label>
                <Textarea
                  id="detail"
                  placeholder={t('Describe the problem…')}
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  rows={3}
                />
              </div>
            )}

            <Button
              className="h-10 w-full font-bold"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? t('Sending…') : t('Send report')}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              {t('Reports are reviewed by our team and are anonymous.')}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}