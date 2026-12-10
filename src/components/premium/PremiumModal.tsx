import { ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { INSTAGRAM_URL, limitsFor } from '@/lib/limits';

/** Muncul saat batas notebook/folder tercapai. Upgrade lewat DM Instagram. */
export default function PremiumModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const free = limitsFor(false);
  const pro = limitsFor(true);

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Batas tercapai</DialogTitle>
          <DialogDescription>
            {user?.is_premium ? 'Kamu sudah memakai batas maksimal paket Premium.' : 'Akun gratis dibatasi jumlah notebook dan foldernya. Kamu bisa menaikkan batasnya lewat Premium.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 overflow-hidden rounded-xl border text-sm">
          <div className="space-y-1 bg-muted/60 p-4"><p className="text-xs font-semibold tracking-widest text-muted-foreground">GRATIS</p><p>{free.notebooks} notebook</p><p>{free.folders} folder</p></div>
          <div className="space-y-1 bg-accent p-4"><p className="text-xs font-semibold tracking-widest text-accent-foreground">PREMIUM</p><p className="font-semibold">{pro.notebooks} notebook</p><p className="font-semibold">{pro.folders} folder</p></div>
        </div>

        {!user?.is_premium && (
          <>
            <p className="text-sm text-muted-foreground">Cara upgrade: kirim DM ke Instagram <b>@notecatus</b> dengan menyebut email akunmu. Premium diaktifkan manual.</p>
            <Button className="h-11 w-full gap-2 font-semibold" onClick={() => window.open(INSTAGRAM_URL, '_blank', 'noopener')}><ExternalLink className="h-4 w-4" /> DM @notecatus di Instagram</Button>
          </>
        )}
        <Button variant="ghost" className="h-9" onClick={onClose}>Tutup</Button>
      </DialogContent>
    </Dialog>
  );
}
