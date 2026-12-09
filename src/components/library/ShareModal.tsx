import { useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

interface Props {
  isOpen: boolean;
  title?: string;
  shareUrl: string;
  isPublished: boolean;
  onPublish: () => Promise<void> | void;
  onUnpublish: () => Promise<void> | void;
  onClose: () => void;
}

export default function ShareModal({ isOpen, title = 'Bagikan catatan', shareUrl, isPublished, onPublish, onUnpublish, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const run = async (fn: () => Promise<void> | void) => {
    setBusy(true);
    try { await fn(); } catch { toast('Gagal memproses. Coba lagi.', 'error'); } finally { setBusy(false); }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Tidak bisa menyalin otomatis. Salin tautannya secara manual.', 'info');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold">{title}</DialogTitle>
          <DialogDescription>{isPublished ? 'Siapa pun yang punya tautan ini bisa melihat dan menyalinnya.' : 'Terbitkan untuk mendapatkan tautan yang bisa dibagikan.'}</DialogDescription>
        </DialogHeader>
        {!isPublished ? (
          <Button className="h-10 w-full gap-2" disabled={busy} onClick={() => run(onPublish)}><Link2 className="h-4 w-4" /> Terbitkan & buat tautan</Button>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input value={shareUrl} readOnly className="h-10" onFocus={(e) => e.currentTarget.select()} />
              <Button className="h-10 gap-1.5" onClick={copy}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Tersalin' : 'Salin'}</Button>
            </div>
            <Button variant="ghost" className="text-destructive" disabled={busy} onClick={() => run(onUnpublish)}>Berhenti membagikan</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
