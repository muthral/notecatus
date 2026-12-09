import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return <img src="/logo.svg" alt="" aria-hidden className={cn('h-8 w-8 shrink-0', className)} draggable={false} />;
}

export function Logo({ className, textClassName }: { className?: string; textClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className="h-9 w-9" />
      <span className={cn('font-heading text-xl font-extrabold tracking-tight', textClassName)}>
        voka<span className="text-primary">loop</span>
      </span>
    </span>
  );
}
