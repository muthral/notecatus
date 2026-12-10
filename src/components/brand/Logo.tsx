import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary font-serif text-xl font-semibold text-primary-foreground', className)} aria-hidden>
      n.
    </span>
  );
}

export function Logo({ className, textClassName }: { className?: string; textClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LogoMark />
      <span className={cn('font-heading text-xl font-semibold tracking-tight', textClassName)}>notecatus.</span>
    </span>
  );
}
