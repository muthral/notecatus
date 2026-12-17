import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Check, Image as ImageIcon, Loader2, ScanLine, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LangSelect from '@/components/editor/LangSelect';
import CameraCapture from '@/components/scan/CameraCapture';
import SwipeDeck from '@/components/scan/SwipeDeck';
import { EmptyState } from '@/components/brand/Illustrations';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useToast } from '@/components/ui/toast';
import { recognize, type OcrProgress } from '@/services/ocr';
import { translateMany } from '@/services/translate';
import { extractVocabulary, type ScanWord } from '@/utils/wordExtract';
import { appendWordsLimited, blockRoom, countBlocks, isEmptyRow, type NewWord } from '@/utils/notebookDoc';
import { MAX_WORD_BLOCKS } from '@/lib/limits';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { useT } from '@/i18n';

type Stage = 'capture' | 'camera' | 'processing' | 'swipe' | 'finish' | 'empty' | 'error';
const LANG_KEY = 'vk-scan-lang';
const NEW = '__new__';

export default function ScanPage() {
  const t = useT();
  const navigate = useNavigate();
  const toast = useToast();
  const { openAuth } = useAuth();
  const { openPremium } = usePremiumModal();
  const nbs = useNotebooks();

  const [stage, setStage] = useState<Stage>('capture');
  const [lang, setLang] = useState(() => { try { return localStorage.getItem(LANG_KEY) || 'en-US'; } catch { return 'en-US'; } });
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<OcrProgress>({ stage: 'engine', progress: 0 });
  const [words, setWords] = useState<ScanWord[]>([]);
  const [selected, setSelected] = useState<ScanWord[]>([]);
  const [dest, setDest] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [withTranslation, setWithTranslation] = useState(false);
  const [targetLang, setTargetLang] = useState('id-ID');
  const [busy, setBusy] = useState(false);
  const [transProgress, setTransProgress] = useState<{ done: number; total: number } | null>(null);
  const job = useRef(0);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => { try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ } }, [lang]);

  // Tujuan default: notebook terbaru, atau "notebook baru" bila belum ada.
  useEffect(() => { if (stage === 'finish' && !dest) setDest(nbs.notebooks[0]?.id ?? NEW); }, [stage, dest, nbs.notebooks]);
  useEffect(() => {
    const nb = dest && dest !== NEW ? nbs.get(dest) : null;
    const base = lang.split('-')[0];
    const pick = nb?.targetLang && nb.targetLang.split('-')[0] !== base ? nb.targetLang : base === 'id' ? 'en-US' : 'id-ID';
    setTargetLang(pick);
  }, [dest, lang, nbs]);

  const reset = () => { job.current++; setStage('capture'); setWords([]); setSelected([]); setPreview(null); setDest(''); };

  const handleImage = async (blob: Blob) => {
    const id = ++job.current;
    setPreview(URL.createObjectURL(blob));
    setProgress({ stage: 'engine', progress: 0 });
    setStage('processing');
    try {
      const lines = await recognize(blob, lang, (p) => { if (job.current === id) setProgress(p); });
      if (job.current !== id) return;
      const found = extractVocabulary(lines, lang);
      if (!found.length) { setStage('empty'); return; }
      setWords(found); setStage('swipe');
    } catch (e) {
      console.error('OCR failed', e);
      if (job.current === id) setStage('error');
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) handleImage(f);
  };

  /** Sisa slot blok kata di notebook tujuan (maks. MAX_WORD_BLOCKS per notebook). */
  const capacity = useMemo(() => {
    const nb = dest && dest !== NEW ? nbs.get(dest) : null;
    if (!nb) return MAX_WORD_BLOCKS;
    const base = { type: 'doc', content: (nb.content?.content ?? []).filter((p: any) => !isEmptyRow(p)) };
    return blockRoom(countBlocks(base)).words;
  }, [dest, nbs]);
  const willAdd = Math.min(selected.length, capacity);

  const removeSelected = (w: string) => setSelected((s) => s.filter((x) => x.word !== w));

  const submit = async () => {
    if (!selected.length || busy) return;
    if (capacity === 0) { toast(t('This notebook is full. A notebook can have at most {n} word blocks.', { n: MAX_WORD_BLOCKS }), 'error'); return; }
    setBusy(true);
    try {
      let nb = dest && dest !== NEW ? nbs.get(dest) : null;
      if (!nb) {
        const check = nbs.canCreate();
        if (!check.ok) {
          if (check.reason === 'guest-limit') openAuth(t('Guests can keep 1 notebook on this device. Sign in to create more. Your current notebook will be moved to your account.'));
          else openPremium();
          return;
        }
        nb = await nbs.create(newTitle.trim() || t('Scanned words'), { sourceLang: lang, targetLang });
      }
      let items: NewWord[] = selected.slice(0, capacity).map((w) => ({ word: w.word }));
      if (withTranslation) {
        const r = await translateMany(selected.slice(0, capacity).map((w) => ({ key: w.word, text: w.word })), lang, targetLang, (done, total) => setTransProgress({ done, total }));
        items = items.map((i) => ({ word: i.word, translation: r.results[i.word] }));
        if (r.failed.length) toast(t('{n} words could not be translated. Check your connection and try again.', { n: r.failed.length }), 'error');
      }
      const hadWords = parseAudioBlocks(nb.content).length > 0;
      const result = appendWordsLimited(nb.content?.type === 'doc' ? nb.content : { type: 'doc', content: [] }, items, lang, targetLang);
      const content = result.doc;
      await nbs.save(nb.id, { content, ...(hadWords ? {} : { sourceLang: lang, globalLang: lang, ...(withTranslation ? { targetLang } : {}) }) });
      toast(t('{n} words added to “{title}”', { n: result.added, title: nb.title }));
      if (selected.length > result.added) toast(t('{n} words did not fit. A notebook can have at most {m} word blocks.', { n: selected.length - result.added, m: MAX_WORD_BLOCKS }), 'info');
      navigate(`/notes/${nb.id}`);
    } catch (e) {
      console.error(e);
      toast(t('Could not add the words. Please try again.'), 'error');
    } finally { setBusy(false); setTransProgress(null); }
  };

  const stageLabel = progress.stage === 'engine' ? t('Loading text recognition…') : progress.stage === 'language' ? t('Loading language data…') : t('Reading the page…');
  const pct = Math.round(progress.progress * 100);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section>
        <h1 className="mb-1 font-heading text-4xl tracking-tight">{t('Scan a book page')}</h1>
        <p className="text-sm text-muted-foreground">{t('Take a photo or upload a page. Pick the words you want to learn.')}</p>
      </section>

      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />

      {stage === 'capture' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t('Language of the page')}</Label>
            <LangSelect label={t('Language of the page')} value={lang} onChange={setLang} className="h-11 w-full" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button onClick={() => setStage('camera')} className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center transition hover:border-primary/50">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-foreground"><Camera className="h-6 w-6" /></span>
              <span className="font-medium">{t('Take photo')}</span>
            </button>
            <button onClick={() => galleryRef.current?.click()} className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center transition hover:border-primary/50">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-foreground"><ImageIcon className="h-6 w-6" /></span>
              <span className="font-medium">{t('Choose from gallery')}</span>
            </button>
          </div>
          <p className="text-xs text-muted-foreground">{t('Tip: good light and a flat page give the best results. Photos are processed on your device.')}</p>
        </div>
      )}

      {stage === 'camera' && <CameraCapture onClose={() => setStage('capture')} onCapture={handleImage} onGallery={() => galleryRef.current?.click()} onSystemCamera={() => cameraRef.current?.click()} />}

      {stage === 'processing' && (
        <div className="space-y-5 rounded-2xl border bg-card p-6 text-center" role="status" aria-live="polite">
          {preview && <img src={preview} alt="" className="mx-auto h-40 w-auto rounded-lg border object-contain opacity-80" />}
          <div className="space-y-2">
            <p className="flex items-center justify-center gap-2 text-sm font-medium"><Loader2 className="h-4 w-4 animate-spin" /> {stageLabel}</p>
            <div className="mx-auto h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress.stage === 'reading' ? pct : Math.max(8, pct / 2)}%` }} /></div>
            <p className="text-xs text-muted-foreground">{t('The first scan downloads the text recognition data and can take a moment.')}</p>
          </div>
          <Button variant="ghost" className="h-9" onClick={reset}>{t('Cancel')}</Button>
        </div>
      )}

      {stage === 'swipe' && <SwipeDeck words={words} lang={lang} onFinish={(sel) => { setSelected(sel); setStage('finish'); }} />}

      {stage === 'empty' && (
        <EmptyState title={t('No words found')} action={<Button className="h-10 px-5" onClick={reset}>{t('Try another photo')}</Button>}>
          {t('Make sure the page is sharp and well lit, and that the page language is correct.')}
        </EmptyState>
      )}
      {stage === 'error' && (
        <EmptyState title={t('Could not read the page')} action={<Button className="h-10 px-5" onClick={reset}>{t('Try again')}</Button>}>
          {t('The text recognition engine could not be loaded. Check your connection and try again.')}
        </EmptyState>
      )}

      {stage === 'finish' && (
        selected.length === 0 ? (
          <EmptyState title={t('No words selected')} action={<Button className="h-10 px-5" onClick={reset}>{t('Scan again')}</Button>} />
        ) : (
          <div className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-2xl">{t('{n} words selected', { n: selected.length })}</h2>
              <div className="mt-3 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {selected.map((w) => (
                  <span key={w.word} className="inline-flex items-center gap-1 rounded-md border bg-accent px-2 py-1 text-sm text-accent-foreground">
                    {w.word}<button onClick={() => removeSelected(w.word)} aria-label={t('Remove {title}', { title: w.word })} className="opacity-60 hover:opacity-100"><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dest">{t('Add to notebook')}</Label>
              <select id="dest" value={dest} onChange={(e) => setDest(e.target.value)} className="h-11 w-full rounded-lg border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {nbs.notebooks.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
                <option value={NEW}>＋ {t('New notebook')}</option>
              </select>
            </div>
            {dest === NEW && <Input className="h-11" value={newTitle} maxLength={100} onChange={(e) => setNewTitle(e.target.value)} placeholder={t('Scanned words')} aria-label={t('Name')} />}

            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={withTranslation} onChange={(e) => setWithTranslation(e.target.checked)} />
              {t('Also add translations')}
            </label>
            {withTranslation && (
              <div className="space-y-1.5"><Label>{t('Translate to')}</Label><LangSelect label={t('Translate to')} value={targetLang} onChange={setTargetLang} className="h-11 w-full" /></div>
            )}

            {selected.length > capacity && (
              <p role="status" className="rounded-lg bg-warning/15 px-3 py-2 text-sm">{capacity === 0 ? t('This notebook is full. A notebook can have at most {n} word blocks.', { n: MAX_WORD_BLOCKS }) : t('Only {n} more words fit in this notebook (max {m}). The first {n} will be added.', { n: capacity, m: MAX_WORD_BLOCKS })}</p>
            )}

            <Button className="h-12 w-full gap-2" onClick={submit} disabled={busy || capacity === 0}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {busy ? (transProgress ? t('Translating {a}/{b}', { a: transProgress.done, b: transProgress.total }) : t('Saving…')) : t('Add {n} words', { n: willAdd })}
            </Button>
            <Button variant="ghost" className="h-9 w-full gap-2 text-muted-foreground" onClick={reset}><ScanLine className="h-4 w-4" /> {t('Scan another page')}</Button>
          </div>
        )
      )}
    </div>
  );
}
