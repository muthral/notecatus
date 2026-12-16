import { ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { INSTAGRAM_URL, limitsFor } from '@/lib/limits';
import { useT } from '@/i18n';

/** Muncul saat batas notebook/folder tercapai. Upgrade lewat DM Instagram. */
export default function PremiumModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const t = useT();
  const { user } = useAuth();
  const free = limitsFor(false);
  const pro = limitsFor(true);

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{t('Limit reached')}</DialogTitle>
          <DialogDescription>{user?.is_premium ? t('You have reached the maximum for the Premium plan.') : t('You have reached the limit of the free plan.')}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 overflow-hidden rounded-xl border text-sm">
          <div className="space-y-1 bg-muted p-4"><p className="text-xs font-semibold tracking-widest text-muted-foreground">{t('FREE')}</p><p>{t('{n} notebooks', { n: free.notebooks })}</p><p>{t('{n} folders', { n: free.folders })}</p></div>
          <div className="space-y-1 bg-accent p-4"><p className="text-xs font-semibold tracking-widest text-accent-foreground">PREMIUM</p><p className="font-semibold">{t('{n} notebooks', { n: pro.notebooks })}</p><p className="font-semibold">{t('{n} folders', { n: pro.folders })}</p></div>
        </div>

        {!user?.is_premium && (
          <>
            <p className="text-sm text-muted-foreground">{t('To upgrade, send a DM to @notecatus on Instagram with your account email.')}</p>
            <Button className="h-11 w-full gap-2" onClick={() => window.open(INSTAGRAM_URL, '_blank', 'noopener')}><ExternalLink className="h-4 w-4" /> {t('Open Instagram')}</Button>
          </>
        )}
        <Button variant="ghost" className="h-9" onClick={onClose}>{t('Close')}</Button>
      </DialogContent>
    </Dialog>
  );
}
