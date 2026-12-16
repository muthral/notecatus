import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n';

interface ConfirmModalProps {
  isOpen: boolean; onClose: () => void; onConfirm: () => void;
  title: string; description: string; confirmLabel?: string;
}

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, description, confirmLabel }: ConfirmModalProps) {
  const t = useT();
  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[90vw] sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="line-clamp-2 break-words font-heading text-xl">{title}</DialogTitle>
          <DialogDescription className="break-words">{description}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="h-9" onClick={onClose}>{t('Cancel')}</Button>
          <Button variant="destructive" className="h-9" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel ?? t('Delete')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
