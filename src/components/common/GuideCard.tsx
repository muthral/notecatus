import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Mascot, type MascotMood } from '@/components/brand/Mascot';

export interface GuideStep {
  icon: React.ReactNode;
  title: string;
  text: string;
}

interface GuideCardProps {
  /** kunci unik untuk menyimpan "sudah dibaca" */
  id: string;
  title: string;
  steps: GuideStep[];
  mood?: MascotMood;
  className?: string;
  /** Tombol bantuan kecil muncul setelah panduan ditutup */
  helpButtonClassName?: string;
}

const key = (id: string) => `vk-guide-${id}`;

/** Panduan langkah-demi-langkah di dalam halaman (bukan modal), bisa ditutup & dibuka lagi lewat tombol "?". */
export function GuideCard({ id, title, steps, mood = 'happy', className, helpButtonClassName }: GuideCardProps) {
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(key(id)) !== 'done'; } catch { return true; }
  });

  const close = () => {
    setOpen(false);
    try { localStorage.setItem(key(id), 'done'); } catch { /* ignore */ }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className={cn('inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground', helpButtonClassName)}
      >
        <HelpCircle className="h-3.5 w-3.5" /> Cara pakainya
      </button>
    );
  }

  return (
    <section className={cn('vk-rise relative overflow-hidden rounded-2xl border bg-sky p-4 sm:p-5', className)} aria-label={title}>
      <button onClick={close} aria-label="Tutup panduan" className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground hover:bg-background/60 hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-4">
        <Mascot mood={mood} size={64} className="hidden shrink-0 sm:block" />
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-base font-extrabold sm:text-lg">{title}</h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-background/70 p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">{i + 1}</span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-bold">{s.icon}{s.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <button onClick={close} className="mt-3 text-xs font-semibold text-primary hover:underline">Mengerti, tutup panduan</button>
        </div>
      </div>
    </section>
  );
}
