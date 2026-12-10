import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GuideStep { title: string; text: string }

interface GuideCardProps { id: string; title: string; steps: GuideStep[]; className?: string }

const key = (id: string) => `vk-guide-${id}`;

/** Panduan ringkas di dalam halaman; bisa ditutup dan dibuka lagi lewat "Cara pakai". */
export function GuideCard({ id, title, steps, className }: GuideCardProps) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(key(id)) !== 'done'; } catch { return true; } });
  const close = () => { setOpen(false); try { localStorage.setItem(key(id), 'done'); } catch { /* ignore */ } };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground">
        <HelpCircle className="h-3.5 w-3.5" /> Cara pakai
      </button>
    );
  }

  return (
    <section className={cn('relative rounded-2xl border bg-card p-5', className)} aria-label={title}>
      <button onClick={close} aria-label="Tutup panduan" className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
      <p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{title.toUpperCase()}</p>
      <ol className="mt-3 grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="font-heading text-2xl leading-none text-primary">{i + 1}</span>
            <div className="min-w-0"><p className="text-sm font-semibold">{s.title}</p><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{s.text}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
