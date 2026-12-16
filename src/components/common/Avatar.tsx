import { cn } from '@/lib/utils';
import { defaultAvatar } from '@/lib/avatars';

interface Props { url?: string | null; seed: string; name?: string; size?: number; className?: string }

export default function Avatar({ url, seed, name, size = 36, className }: Props) {
  const src = url || defaultAvatar(seed);
  return (
    <span className={cn('inline-block shrink-0 overflow-hidden rounded-full bg-muted', className)} style={{ width: size, height: size }}>
      <img src={src} alt={name ? `${name}` : ''} width={size} height={size} className="h-full w-full object-cover" draggable={false} loading="lazy" />
    </span>
  );
}
