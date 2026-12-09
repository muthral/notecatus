import { useId } from 'react';
import { cn } from '@/lib/utils';

export type MascotMood = 'happy' | 'cheer' | 'think' | 'sleep' | 'oops' | 'listen';

const FUR = '#E8C9A0';
const FUR_DARK = '#D9B586';
const PINK = '#F2A99B';
const BLUE = '#3E6FD9';
const BLUE_LIGHT = '#8FB0F2';
const INK = '#2B2623';

interface MascotProps {
  mood?: MascotMood;
  size?: number | string;
  float?: boolean;
  className?: string;
  title?: string;
}

/** Loop — kucing maskot Vokaloop (kucing berheadphone). */
export function Mascot({ mood = 'happy', size = 160, float = false, className, title = 'Loop si kucing' }: MascotProps) {
  const uid = useId();
  return (
    <svg
      viewBox="0 0 120 140"
      width={size}
      height={typeof size === 'number' ? (size * 140) / 120 : undefined}
      role="img"
      aria-label={title}
      className={cn(float && 'vk-float', className)}
    >
      <title>{title}</title>
      {/* badan */}
      <path d="M26 140 C26 112 38 104 60 104 C82 104 94 112 94 140 Z" fill={FUR} />
      <ellipse cx="44" cy="132" rx="8" ry="6" fill={FUR_DARK} opacity=".55" />
      <ellipse cx="76" cy="132" rx="8" ry="6" fill={FUR_DARK} opacity=".55" />
      {/* syal biru */}
      <path d="M38 101 Q60 112 82 101 L84 109 Q60 120 36 109 Z" fill={BLUE_LIGHT} />

      {/* telinga */}
      <g className="vk-ear-l">
        <path d="M30 56 L29 26 L54 40 Z" fill={FUR} stroke={FUR} strokeWidth="9" strokeLinejoin="round" />
        <path d="M33 46 L33 33 L45 40 Z" fill={PINK} stroke={PINK} strokeWidth="3" strokeLinejoin="round" />
      </g>
      <g className="vk-ear-r">
        <path d="M90 56 L91 26 L66 40 Z" fill={FUR} stroke={FUR} strokeWidth="9" strokeLinejoin="round" />
        <path d="M87 46 L87 33 L75 40 Z" fill={PINK} stroke={PINK} strokeWidth="3" strokeLinejoin="round" />
      </g>
      {/* kepala */}
      <ellipse cx="60" cy="68" rx="37" ry="32" fill={FUR} />
      {/* headphone */}
      <path d="M19 72 C16 6 104 6 101 72" fill="none" stroke={BLUE} strokeWidth="7" strokeLinecap="round" />
      <rect x="9" y="60" width="17" height="32" rx="8.5" fill={BLUE} />
      <rect x="94" y="60" width="17" height="32" rx="8.5" fill={BLUE} />
      <rect x="13" y="67" width="7" height="18" rx="3.5" fill={BLUE_LIGHT} />
      <rect x="100" y="67" width="7" height="18" rx="3.5" fill={BLUE_LIGHT} />

      {/* pipi */}
      <ellipse cx="38" cy="78" rx="5" ry="3" fill={PINK} opacity=".55" />
      <ellipse cx="82" cy="78" rx="5" ry="3" fill={PINK} opacity=".55" />

      {/* mata */}
      <Eyes mood={mood} />
      {/* hidung + mulut */}
      <path d="M57 75 L63 75 L60 79 Z" fill="#D9778A" stroke="#D9778A" strokeWidth="1.5" strokeLinejoin="round" />
      <Mouth mood={mood} />
      {/* kumis */}
      <g stroke={FUR_DARK} strokeWidth="1.2" strokeLinecap="round" opacity=".9">
        <path d="M30 74 L18 72 M30 78 L19 81" />
        <path d="M90 74 L102 72 M90 78 L101 81" />
      </g>

      <Extras mood={mood} id={uid} />
    </svg>
  );
}

function Eyes({ mood }: { mood: MascotMood }) {
  if (mood === 'cheer') {
    return (
      <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round">
        <path d="M42 70 Q47 62 52 70" />
        <path d="M68 70 Q73 62 78 70" />
      </g>
    );
  }
  if (mood === 'sleep') {
    return (
      <g fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round">
        <path d="M42 67 Q47 72 52 67" />
        <path d="M68 67 Q73 72 78 67" />
      </g>
    );
  }
  const big = mood === 'oops';
  const dx = mood === 'think' ? 1.8 : 0;
  const dy = mood === 'think' ? -1.6 : 0;
  const ry = big ? 5.6 : 4.6;
  return (
    <g className="vk-blink">
      <ellipse cx={47 + dx} cy={68 + dy} rx={big ? 4.4 : 3.6} ry={ry} fill={INK} />
      <ellipse cx={73 + dx} cy={68 + dy} rx={big ? 4.4 : 3.6} ry={ry} fill={INK} />
      <circle cx={48.4 + dx} cy={66.2 + dy} r="1.4" fill="#fff" />
      <circle cx={74.4 + dx} cy={66.2 + dy} r="1.4" fill="#fff" />
      {mood === 'think' && <path d="M66 59 Q73 55 80 58" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />}
    </g>
  );
}

function Mouth({ mood }: { mood: MascotMood }) {
  if (mood === 'cheer') {
    return <path d="M54 80 Q60 90 66 80 Z" fill="#B85468" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />;
  }
  if (mood === 'oops') {
    return <path d="M55 85 Q57.5 82 60 85 Q62.5 88 65 85" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />;
  }
  if (mood === 'sleep') {
    return <path d="M57 82 Q60 84 63 82" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />;
  }
  return <path d="M60 79 Q60 84 55 84 M60 79 Q60 84 65 84" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />;
}

function Extras({ mood }: { mood: MascotMood; id: string }) {
  if (mood === 'cheer') {
    return (
      <g fill="#F5B83D">
        {[[12, 22, 0], [106, 14, 0.5], [112, 44, 1]].map(([x, y, d], i) => (
          <path key={i} className="vk-sparkle" style={{ animationDelay: `${d}s` }} d={`M${x} ${y - 6} L${x + 1.8} ${y - 1.8} L${x + 6} ${y} L${x + 1.8} ${y + 1.8} L${x} ${y + 6} L${x - 1.8} ${y + 1.8} L${x - 6} ${y} L${x - 1.8} ${y - 1.8} Z`} />
        ))}
      </g>
    );
  }
  if (mood === 'sleep') {
    return (
      <g fill={BLUE} fontFamily="Nunito Variable, sans-serif" fontWeight="800">
        <text className="vk-zzz" x="92" y="30" fontSize="14">z</text>
        <text className="vk-zzz" style={{ animationDelay: '.8s' }} x="102" y="18" fontSize="10">z</text>
      </g>
    );
  }
  if (mood === 'think') {
    return (
      <g>
        <circle cx="100" cy="22" r="3" fill={BLUE_LIGHT} />
        <circle cx="108" cy="12" r="5" fill={BLUE_LIGHT} />
        <text x="105.2" y="15.6" fontSize="9" fontWeight="800" fill="#fff" fontFamily="Nunito Variable, sans-serif">?</text>
      </g>
    );
  }
  if (mood === 'oops') {
    return <path d="M88 42 Q93 50 88 54 Q83 50 88 42 Z" fill={BLUE_LIGHT} stroke={BLUE} strokeWidth="1" />;
  }
  if (mood === 'listen') {
    return (
      <g fill={BLUE} opacity=".85">
        <g className="vk-float">
          <path d="M104 24 v-12 l8 -2 v10" fill="none" stroke={BLUE} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="102" cy="25" rx="3.2" ry="2.4" />
          <ellipse cx="110" cy="21" rx="3.2" ry="2.4" />
        </g>
        <g className="vk-float" style={{ animationDelay: '1s' }}>
          <path d="M8 30 v-9" fill="none" stroke={BLUE_LIGHT} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="6" cy="31" rx="3" ry="2.2" fill={BLUE_LIGHT} />
        </g>
      </g>
    );
  }
  return null;
}
