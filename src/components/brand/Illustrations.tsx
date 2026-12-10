import { cn } from '@/lib/utils';

/** Indikator suara (equalizer) yang tenang. */
export function SoundWave({ active = true, className }: { active?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 items-end gap-[3px]', className)} aria-hidden>
      {[0.6, 1, 0.45, 0.85, 0.55].map((h, i) => (
        <span key={i} className={cn('w-[3px] rounded-full bg-primary', active && 'vk-wave-bar')}
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.12}s`, transform: active ? undefined : 'scaleY(.35)' }} />
      ))}
    </span>
  );
}

/** Keadaan kosong / pesan: teks saja, bersih. */
export function EmptyState({ title, children, action, className }: { title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-4 py-14 text-center', className)}>
      <h3 className="font-heading text-2xl">{title}</h3>
      {children && <p className="max-w-sm text-sm text-muted-foreground text-balance">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Loading({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-20" role="status" aria-live="polite">
      <span className="h-5 w-5 rounded-full border-2 border-border border-t-primary vk-spin" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
