import { useState } from 'react';

const COLORS = ['#3E6FD9', '#8FB0F2', '#F2A99B', '#F5B83D', '#E8C9A0', '#6FBF9A'];

export function Confetti({ count = 40 }: { count?: number }) {
  const [pieces] = useState(
    () => Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 1.8 + Math.random() * 1.6,
      color: COLORS[i % COLORS.length],
    }))
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="vk-confetti-piece"
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }}
        />
      ))}
    </div>
  );
}
