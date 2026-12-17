import { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n';

interface Props { onCapture: (blob: Blob) => void; onClose: () => void; onGallery: () => void; onSystemCamera: () => void }

/** Pemindai ala kamera: pratinjau langsung + tombol rana. Jika kamera ditolak/tidak ada, tawarkan alternatif. */
export default function CameraCapture({ onCapture, onClose, onGallery, onSystemCamera }: Props) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setError(t('Camera preview is not available in this browser.')); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); setReady(true); }
      } catch { if (!cancelled) setError(t('Camera access was blocked. Allow camera permission, or use another option below.')); }
    })();
    return () => { cancelled = true; streamRef.current?.getTracks().forEach((tr) => tr.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shoot = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    c.toBlob((b) => b && onCapture(b), 'image/jpeg', 0.92);
  };

  if (error) {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">{error}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button className="h-10 gap-2" onClick={onSystemCamera}><Camera className="h-4 w-4" /> {t('Use phone camera')}</Button>
          <Button variant="outline" className="h-10 gap-2" onClick={onGallery}><ImageIcon className="h-4 w-4" /> {t('Choose from gallery')}</Button>
          <Button variant="ghost" className="h-10" onClick={onClose}>{t('Cancel')}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-black">
      <div className="relative aspect-[3/4] w-full sm:aspect-[4/3]">
        <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
        {/* bingkai pemindai */}
        <div aria-hidden className="pointer-events-none absolute inset-6 sm:inset-10">
          {['left-0 top-0 border-l-4 border-t-4 rounded-tl-xl', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-xl', 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-xl', 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-xl'].map((c) => (
            <span key={c} className={`absolute h-8 w-8 border-white/90 ${c}`} />
          ))}
        </div>
        {!ready && <p className="absolute inset-0 flex items-center justify-center text-sm text-white/80">{t('Starting camera…')}</p>}
        <button onClick={onClose} aria-label={t('Close camera')} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex items-center justify-between gap-3 bg-black px-6 py-4">
        <button onClick={onGallery} aria-label={t('Choose from gallery')} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white"><ImageIcon className="h-5 w-5" /></button>
        <button onClick={shoot} disabled={!ready} aria-label={t('Take photo')} className="h-16 w-16 rounded-full border-4 border-white bg-white/20 transition active:scale-95 disabled:opacity-40"><span className="mx-auto block h-11 w-11 rounded-full bg-white" /></button>
        <span className="h-12 w-12" aria-hidden />
      </div>
    </div>
  );
}
