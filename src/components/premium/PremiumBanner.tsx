import { Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PremiumBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-sand/60 p-4">
      <div className="flex items-center gap-3">
        <Crown className="h-5 w-5 text-warning" />
        <div><p className="text-sm font-bold">Buka Premium</p><p className="text-xs text-muted-foreground">Kecepatan 3x, timer tidur, dan banyak lagi.</p></div>
      </div>
      <Button size="sm" onClick={onUpgrade}>Upgrade</Button>
    </div>
  );
}
