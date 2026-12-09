import { useEffect, useRef } from 'react';

/** Jaga layar tetap menyala selama `active` (re-request saat tab kembali terlihat). */
export function useWakeLock(active: boolean) {
  const lock = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let cancelled = false;
    const request = async () => {
      try {
        if (document.visibilityState !== 'visible' || lock.current) return;
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) { l.release().catch(() => {}); return; }
        lock.current = l;
        l.addEventListener('release', () => { if (lock.current === l) lock.current = null; });
      } catch { /* ditolak (mis. baterai hemat) */ }
    };
    const release = () => { lock.current?.release().catch(() => {}); lock.current = null; };
    const onVisible = () => { if (active) void request(); };

    if (active) void request(); else release();
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); release(); };
  }, [active]);
}
