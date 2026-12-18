import { useState } from 'react';
import { toPng } from 'html-to-image';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useT } from '@/i18n';
import { SIZES, buildPages, currentTheme, type Look } from '@/utils/imagePages';
import { cn } from '@/lib/utils';

const save = (url: string, name: string) => { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); };

export default function ExportImageModal({ isOpen, onClose, title, content }: { isOpen: boolean; onClose: () => void; title: string; content: any }) {
  const t = useT();
  const toast = useToast();
  const [look, setLook] = useState<Look>('plain');
  const [images, setImages] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const name = (i: number) => `${title.replace(/[^\p{L}\p{N}]+/gu, '-') || 'notecatus'}-${i + 1}.png`;

  const make = async (size: (typeof SIZES)[number]) => {
    setBusy(true); setImages([]);
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0';
    document.body.append(host);
    try {
      await document.fonts?.ready;
      const out: string[] = [];
      for (const page of buildPages(content, title, size, host, look, currentTheme())) out.push(await toPng(page, { pixelRatio: 2 }));
      setImages(out); setPicked(out.map((_, i) => i));
    } catch { toast(t('Something went wrong. Please try again.'), 'error'); }
    finally { host.remove(); setBusy(false); }
  };
  const toggle = (i: number) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].sort((a, b) => a - b)));

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) { setImages([]); onClose(); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle className="font-heading text-xl">{t('Save as image')}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {([['plain', t('Plain')], ['lined', t('Lined')], ['paper', t('Paper')]] as [Look, string][]).map(([k, l]) => (
            <Button key={k} variant={look === k ? 'default' : 'outline'} className="h-9" aria-pressed={look === k} onClick={() => setLook(k)}>{l}</Button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SIZES.map((s) => <Button key={s.id} variant="outline" className="h-10" disabled={busy} onClick={() => make(s)}>{s.label}</Button>)}
        </div>
        {busy && <p className="text-sm text-muted-foreground">{t('Loading…')}</p>}
        {images.length > 0 && (
          <>
            <div className="flex items-center gap-2">
              <span className="mr-auto text-sm font-semibold">{t('{n} selected', { n: picked.length })}</span>
              <Button variant="ghost" className="h-8 text-xs" onClick={() => setPicked(picked.length === images.length ? [] : images.map((_, i) => i))}>{t('Select all')}</Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {images.map((u, i) => (
                <button key={i} type="button" aria-pressed={picked.includes(i)} onClick={() => toggle(i)} className={cn('relative overflow-hidden rounded-lg border-2', picked.includes(i) ? 'border-primary' : 'border-transparent opacity-60')}>
                  <img src={u} alt={name(i)} className="w-full" />
                  <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border bg-card text-xs font-bold text-primary">{picked.includes(i) ? '✓' : i + 1}</span>
                </button>
              ))}
            </div>
            <Button className="h-10" disabled={!picked.length} onClick={() => picked.forEach((i, k) => setTimeout(() => save(images[i], name(i)), k * 400))}>{t('Download')} ({picked.length})</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
