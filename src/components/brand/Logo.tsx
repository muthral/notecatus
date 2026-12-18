import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--logo-bg) font-serif text-xl font-semibold text-(--logo-fg)', className)} aria-hidden>
      n.
    </span>
  );
}

export function Logo({ className, textClassName, hideTextOnTiny }: { className?: string; textClassName?: string; hideTextOnTiny?: boolean }) {
  return (
    <span className={cn('inline-flex min-w-0 shrink-0 items-center gap-2.5', className)}>
      <LogoMark />
      <span className={cn('font-heading text-xl font-semibold tracking-tight', hideTextOnTiny && 'hidden min-[400px]:inline', textClassName)}>notecatus.</span>
    </span>
  );
}
