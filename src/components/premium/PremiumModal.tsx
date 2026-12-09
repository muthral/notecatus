import { useState } from 'react';
import { Crown, Sparkles, Gauge, FolderOpen, Timer, Shuffle, Clock, Infinity as InfinityIcon, Repeat } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mascot } from '@/components/brand/Mascot';
import { cn } from '@/lib/utils';

const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.vokaloop.app';

const PLANS = [
  { id: 'monthly', name: 'Bulanan', price: 'Rp 19.000', period: '/bulan' },
  { id: 'quarterly', name: '6 Bulan', price: 'Rp 69.000', period: '/6 bulan', badge: 'Hemat 39%' },
  { id: 'yearly', name: 'Tahunan', price: 'Rp 89.000', period: '/tahun', badge: 'Hemat 61%', popular: true },
];

const FEATURES = [
  { icon: InfinityIcon, name: 'Catatan tanpa batas' },
  { icon: Sparkles, name: 'Mode Terjemahan & Bebas' },
  { icon: Gauge, name: 'Kecepatan sampai 3x' },
  { icon: Timer, name: 'Timer tidur' },
  { icon: Shuffle, name: 'Acak urutan' },
  { icon: Repeat, name: 'Ulang tiap kata' },
  { icon: FolderOpen, name: 'Koleksi tanpa batas' },
  { icon: Clock, name: 'Putar tanpa batas harian' },
];

export default function PremiumModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [plan, setPlan] = useState('yearly');

  // Pembayaran lewat Google Play. Dari Android coba buka app; jika tidak terbuka, jatuh ke Play Store.
  const subscribe = () => {
    if (/android/i.test(navigator.userAgent)) {
      const timer = window.setTimeout(() => { window.location.href = PLAY_STORE; }, 1200);
      const cancel = () => { if (document.hidden) clearTimeout(timer); };
      document.addEventListener('visibilitychange', cancel, { once: true });
      window.location.href = 'vokaloop://premium';
    } else {
      window.open(PLAY_STORE, '_blank', 'noopener');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto p-5 sm:max-w-lg">
        <DialogHeader className="items-center text-center">
          <Mascot mood="cheer" size={84} float />
          <DialogTitle className="flex items-center gap-2 font-heading text-2xl font-extrabold"><Crown className="h-6 w-6 text-warning" /> Vokaloop Premium</DialogTitle>
          <DialogDescription>Belajar tanpa batas bersama Loop. Langganan lewat Google Play.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2 pt-2" role="radiogroup" aria-label="Pilih paket">
          {PLANS.map((p) => (
            <button key={p.id} role="radio" aria-checked={plan === p.id} onClick={() => setPlan(p.id)}
              className={cn('relative rounded-xl border-2 p-3 text-center transition', plan === p.id ? 'border-primary bg-accent' : 'border-border hover:border-primary/50')}>
              {p.popular && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold text-primary-foreground">Paling hemat</span>}
              <p className="text-xs font-semibold text-muted-foreground">{p.name}</p>
              <p className="mt-0.5 font-heading text-base font-extrabold">{p.price}</p>
              <p className="text-[10px] text-muted-foreground">{p.period}</p>
              {p.badge && <p className="mt-0.5 text-[10px] font-bold text-success">{p.badge}</p>}
            </button>
          ))}
        </div>

        <Button className="h-11 w-full text-base font-bold" onClick={subscribe}><Crown className="h-4 w-4" /> Langganan di Google Play</Button>
        <p className="text-center text-[11px] text-muted-foreground">Bisa berhenti kapan saja · Perpanjangan otomatis · Dikelola Google Play</p>

        <div className="grid grid-cols-2 gap-1.5 border-t pt-3">
          {FEATURES.map(({ icon: Icon, name }) => (
            <div key={name} className="flex items-center gap-2 rounded-lg bg-muted px-2.5 py-2 text-xs"><Icon className="h-3.5 w-3.5 shrink-0 text-primary" />{name}</div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
