import { cn } from '@/lib/utils';
import { Mascot, type MascotMood } from './Mascot';

type P = { className?: string; size?: number };

/** Bola benang */
export function Yarn({ className, size = 64 }: P) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <circle cx="32" cy="32" r="22" fill="#8FB0F2" />
      <g fill="none" stroke="#3E6FD9" strokeWidth="2.4" strokeLinecap="round">
        <path d="M14 26 Q32 36 50 22" /><path d="M12 36 Q32 46 52 32" /><path d="M18 46 Q34 52 48 44" /><path d="M24 12 Q38 24 36 52" />
      </g>
      <path d="M50 40 Q60 44 56 56 Q52 60 46 56" fill="none" stroke="#3E6FD9" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Ikan (hadiah) */
export function Fish({ className, size = 64 }: P) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <path d="M10 32 Q26 12 44 28 L58 18 L54 32 L58 46 L44 36 Q26 52 10 32 Z" fill="#F2A99B" />
      <path d="M10 32 Q26 12 44 28 L58 18 L54 32 L58 46 L44 36 Q26 52 10 32 Z" fill="none" stroke="#D9778A" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="20" cy="30" r="2.4" fill="#2B2623" />
      <path d="M30 24 Q34 32 30 40" fill="none" stroke="#D9778A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Paw({ className, size = 24 }: P) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden fill="currentColor">
      <ellipse cx="16" cy="21" rx="7" ry="6" />
      <ellipse cx="6.5" cy="14" rx="3" ry="3.8" />
      <ellipse cx="12.5" cy="8.5" rx="3" ry="3.8" />
      <ellipse cx="19.5" cy="8.5" rx="3" ry="3.8" />
      <ellipse cx="25.5" cy="14" rx="3" ry="3.8" />
    </svg>
  );
}

/** Buku catatan terbuka dengan pensil */
export function NotebookArt({ className, size = 120 }: P) {
  return (
    <svg viewBox="0 0 120 100" width={size} height={(size * 100) / 120} className={className} aria-hidden>
      <path d="M8 22 Q34 14 60 24 L60 86 Q34 78 8 86 Z" fill="#fff" stroke="#D8C8AE" strokeWidth="2" strokeLinejoin="round" />
      <path d="M112 22 Q86 14 60 24 L60 86 Q86 78 112 86 Z" fill="#FBF6EA" stroke="#D8C8AE" strokeWidth="2" strokeLinejoin="round" />
      <g stroke="#E5D9C3" strokeWidth="2" strokeLinecap="round">
        <path d="M18 38 Q34 33 50 40" /><path d="M18 50 Q34 45 50 52" /><path d="M18 62 Q34 57 50 64" />
        <path d="M70 40 Q86 33 102 38" /><path d="M70 52 Q86 45 102 50" />
      </g>
      <rect x="20" y="30" width="22" height="9" rx="4.5" fill="#8FB0F2" opacity=".85" />
      <rect x="72" y="42" width="26" height="9" rx="4.5" fill="#F2A99B" opacity=".8" />
      <g transform="rotate(35 92 66)">
        <rect x="86" y="46" width="9" height="34" rx="2" fill="#3E6FD9" />
        <path d="M86 80 L90.5 90 L95 80 Z" fill="#E8C9A0" />
      </g>
    </svg>
  );
}

/** Papan quest: gulungan peta + bendera */
export function QuestArt({ className, size = 120 }: P) {
  return (
    <svg viewBox="0 0 120 100" width={size} height={(size * 100) / 120} className={className} aria-hidden>
      <rect x="14" y="26" width="92" height="56" rx="10" fill="#FBF6EA" stroke="#D8C8AE" strokeWidth="2" />
      <path d="M26 66 Q40 40 56 58 T92 40" fill="none" stroke="#3E6FD9" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx="26" cy="66" r="5" fill="#8FB0F2" />
      <path d="M92 18 L92 42" stroke="#2B2623" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M92 18 L110 24 L92 31 Z" fill="#F2A99B" stroke="#D9778A" strokeWidth="1.6" strokeLinejoin="round" />
      <g className="vk-sparkle" fill="#F5B83D"><path d="M60 24 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" /></g>
    </svg>
  );
}

/** Gelombang suara (indikator sedang memutar) */
export function SoundWave({ active = true, className }: { active?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex h-6 items-end gap-[3px]', className)} aria-hidden>
      {[0.6, 1, 0.45, 0.85, 0.55].map((h, i) => (
        <span
          key={i}
          className={cn('w-[3px] rounded-full bg-primary', active && 'vk-wave-bar')}
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.12}s`, transform: active ? undefined : 'scaleY(.35)' }}
        />
      ))}
    </span>
  );
}

/** Keadaan kosong / pesan ramah dengan maskot */
export function MascotMessage({
  mood = 'happy', title, children, action, className, size = 120,
}: { mood?: MascotMood; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string; size?: number }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-4 py-8 text-center', className)}>
      <Mascot mood={mood} size={size} float />
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      {children && <p className="max-w-sm text-sm text-muted-foreground text-balance">{children}</p>}
      {action}
    </div>
  );
}

/** Loading dengan kucing + benang berputar */
export function LoadingCat({ label = 'Sebentar ya…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16" role="status" aria-live="polite">
      <div className="relative">
        <Mascot mood="listen" size={96} />
        <Yarn size={28} className="vk-spin absolute -bottom-1 -right-3" />
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
