import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCheck, Compass, Headphones, RotateCcw, Volume2, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { useToast } from '@/components/ui/toast';
import { recordQuizResult } from '@/services/quiz';
import { MIN_QUIZ_QUESTIONS } from '@/utils/parseAudioBlocks';
import { speakOnce } from '@/utils/speak';
import { Mascot, type MascotMood } from '@/components/brand/Mascot';
import { Fish, LoadingCat, MascotMessage } from '@/components/brand/Illustrations';
import { Confetti } from '@/components/brand/Confetti';

type Seg =
  | { k: 'text'; text: string; bold?: boolean; italic?: boolean }
  | { k: 'blank'; i: number; answer: string; lang: string }
  | { k: 'clue'; text: string; lang: string };

const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Ubah dokumen menjadi baris-baris berisi teks, isian kosong (kata/blok bebas), dan petunjuk (terjemahan). */
function buildLines(content: any): { lines: Seg[][]; answers: { answer: string; lang: string }[] } {
  const lines: Seg[][] = [];
  const answers: { answer: string; lang: string }[] = [];
  (content?.content ?? []).forEach((para: any) => {
    const segs: Seg[] = [];
    (para.content ?? []).forEach((n: any) => {
      if (n.type === 'text') {
        const marks = (n.marks ?? []).map((m: any) => m.type);
        segs.push({ k: 'text', text: n.text, bold: marks.includes('bold'), italic: marks.includes('italic') });
      } else if (n.type === 'audioBlock') {
        const word = (n.attrs?.word || '').trim();
        if (!word) return;
        if (n.attrs?.audioType === 'translation') segs.push({ k: 'clue', text: word, lang: n.attrs?.lang || '' });
        else { segs.push({ k: 'blank', i: answers.length, answer: word, lang: n.attrs?.lang || '' }); answers.push({ answer: word, lang: n.attrs?.lang || '' }); }
      }
    });
    lines.push(segs);
  });
  return { lines, answers };
}

export default function QuizPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isQuest = params.get('quest') === '1';
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { get, loading } = useNotebooks();
  const nb = get(id);

  const { lines, answers } = useMemo(() => buildLines(nb?.content), [nb?.content]);
  const total = answers.length;

  const [values, setValues] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [practice, setPractice] = useState(false); // percobaan ulang = latihan, tidak menambah poin
  const [earned, setEarned] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const awarded = useRef(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const checkBtn = useRef<HTMLButtonElement>(null);

  if (loading) return <LoadingCat label="Menyiapkan soal…" />;
  if (!nb) return (
    <MascotMessage mood="oops" title="Catatan tidak ditemukan" action={<Button className="h-10" onClick={() => navigate('/notes')}>Kembali</Button>}>Quiz ini tidak bisa dibuka.</MascotMessage>
  );
  if (total === 0) return (
    <MascotMessage mood="think" title="Belum ada soal" action={<Button className="h-10" onClick={() => navigate(`/notes/${nb.id}/edit`)}>Isi catatan</Button>}>Tambahkan kata ke catatan ini dulu supaya bisa diuji.</MascotMessage>
  );
  if (isQuest && total < MIN_QUIZ_QUESTIONS) return (
    <MascotMessage mood="oops" title="Soalnya kurang dari 5" action={<Button className="h-10" onClick={() => navigate('/quest')}>Kembali ke Quest</Button>}>Quest butuh minimal {MIN_QUIZ_QUESTIONS} soal di catatan ini.</MascotMessage>
  );

  const val = (i: number) => values[i] ?? '';
  const filled = answers.filter((_, i) => val(i).trim()).length;
  const correctCount = submitted ? answers.filter((a, i) => norm(a.answer) === norm(val(i))).length : 0;
  const percent = Math.round((correctCount / total) * 100);
  const eligibleForPoints = total >= MIN_QUIZ_QUESTIONS && !!user && !practice;
  const mood: MascotMood = !submitted ? 'think' : percent >= 80 ? 'cheer' : percent >= 50 ? 'happy' : 'oops';
  const headline = percent === 100 ? 'Sempurna!' : percent >= 80 ? 'Keren banget!' : percent >= 50 ? 'Lumayan, terus latih ya' : 'Jangan menyerah, coba lagi yuk';

  const submit = async () => {
    if (submitted || saving) return;
    setSubmitted(true);
    const c = answers.filter((a, i) => norm(a.answer) === norm(values[i] ?? '')).length;
    const pct = Math.round((c / total) * 100);
    try { localStorage.setItem(`quiz-score-${nb.id}`, String(pct)); } catch { /* ignore */ }
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (total >= MIN_QUIZ_QUESTIONS && user && !practice && !awarded.current) {
      awarded.current = true;
      const points = isQuest ? pct * 5 : pct;
      setEarned(points);
      setSaving(true);
      const ok = await recordQuizResult({ userId: user.id, notebookId: nb.id, points, isQuest });
      setSaving(false);
      if (!ok) { setSaveFailed(true); toast('Poin belum berhasil tersimpan. Periksa koneksimu.', 'error'); }
    }
  };

  const retry = () => { setValues([]); setSubmitted(false); setPractice(true); setEarned(0); window.scrollTo({ top: 0 }); };

  const focusNext = (i: number) => {
    const next = inputs.current.slice(i + 1).find(Boolean);
    if (next) next.focus(); else checkBtn.current?.focus();
  };

  const wrong = submitted ? answers.map((a, i) => ({ ...a, i, mine: val(i) })).filter((x) => norm(x.answer) !== norm(x.mine)) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      {submitted && percent >= 80 && <Confetti />}

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-lg" aria-label="Kembali" onClick={() => navigate(isQuest ? '/quest' : `/notes/${nb.id}`)}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary">{isQuest ? <><Compass className="h-3.5 w-3.5" /> Quest · poin ×5</> : <>Quiz{practice && ' · latihan'}</>}</p>
          <h1 className="truncate font-heading text-xl font-extrabold">{nb.title}</h1>
        </div>
      </div>

      {!submitted ? (
        <div className="flex items-center gap-4 rounded-2xl border bg-sky p-4">
          <Mascot mood="think" size={64} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Isi kata yang hilang</p>
            <p className="text-xs text-muted-foreground">Tiap kotak kosong adalah satu kata dari catatanmu. Ketuk <Volume2 className="inline h-3 w-3" /> untuk mendengar kata itu{answers.length && lines.flat().some((s) => s.k === 'clue') ? '. Kata bertanda biru muda adalah petunjuk (artinya).' : '.'} Tekan Enter untuk pindah ke kotak berikutnya.</p>
            <div className="mt-2 flex items-center gap-2" aria-label={`${filled} dari ${total} terisi`}>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(filled / total) * 100}%` }} /></div>
              <span className="text-xs font-bold tabular-nums">{filled}/{total}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="vk-pop rounded-3xl border bg-card p-5 text-center shadow-soft">
          <Mascot mood={mood} size={110} className="mx-auto" />
          <h2 className="mt-2 font-heading text-2xl font-extrabold">{headline}</h2>
          <p className="text-muted-foreground">{correctCount} dari {total} benar · {percent}%</p>
          {eligibleForPoints && (
            <p className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-warning/20 px-4 py-1.5 font-bold">
              <Fish size={22} /> +{earned} poin {isQuest && <span className="text-xs">(×5 quest)</span>} {saving && <span className="text-xs font-normal text-muted-foreground">menyimpan…</span>}
            </p>
          )}
          {!user && <p className="mt-3 text-sm text-muted-foreground">Mau dapat poin & ikut liga? <button className="font-bold text-primary hover:underline" onClick={() => openAuth('Masuk untuk mengumpulkan poin dari quiz.')}>Masuk dulu</button></p>}
          {user && total < MIN_QUIZ_QUESTIONS && <p className="mt-3 text-sm text-muted-foreground">Poin butuh minimal {MIN_QUIZ_QUESTIONS} soal di satu catatan.</p>}
          {user && practice && <p className="mt-3 text-sm text-muted-foreground">Percobaan ulang adalah latihan, jadi tidak menambah poin.</p>}
          {saveFailed && <p className="mt-3 text-sm text-destructive">Poin belum tersimpan. Pastikan internet aktif.</p>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="outline" className="h-11 gap-2 font-bold" onClick={retry}><RotateCcw className="h-4 w-4" /> Coba lagi (latihan)</Button>
            <Button variant="outline" className="h-11 gap-2 font-bold" onClick={() => navigate(`/play?nb=${nb.id}`)}><Headphones className="h-4 w-4" /> Dengarkan lagi</Button>
            <Button className="h-11 gap-2 font-bold" onClick={() => navigate(isQuest ? '/quest' : '/notes')}>{isQuest ? 'Kembali ke Quest' : 'Selesai'}</Button>
          </div>
        </div>
      )}

      {/* Kertas soal */}
      <div className="paper rounded-2xl border px-4 py-1 shadow-soft sm:px-6">
        {lines.map((segs, li) => (
          <p key={li} className="min-h-[32px] break-words text-[15px] leading-8">
            {segs.map((s, si) => {
              if (s.k === 'text') return <span key={si} className={cn(s.bold && 'font-bold', s.italic && 'italic')}>{s.text}</span>;
              if (s.k === 'clue') return <span key={si} className="mx-0.5 rounded-md border border-primary/20 bg-sky px-2 py-0.5 text-sm font-semibold">{s.text}</span>;
              const ok = submitted && norm(s.answer) === norm(val(s.i));
              const bad = submitted && !ok;
              return (
                <span key={si} className={cn('mx-0.5 inline-flex items-center gap-0.5 rounded-md border bg-card px-1 align-middle', ok && 'border-success bg-success/15', bad && 'border-destructive bg-destructive/10')}>
                  <input
                    ref={(el) => { inputs.current[s.i] = el; }}
                    value={val(s.i)} disabled={submitted}
                    onChange={(e) => setValues((p) => { const n = [...p]; n[s.i] = e.target.value; return n; })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusNext(s.i); } }}
                    aria-label={`Jawaban ${s.i + 1} dari ${total}`}
                    autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                    placeholder={String(s.i + 1)}
                    className="h-[26px] bg-transparent text-center text-sm font-semibold outline-none placeholder:text-muted-foreground/60"
                    style={{ width: `${Math.min(Math.max(s.answer.length + 2, 5), 22)}ch` }}
                  />
                  {submitted ? (ok ? <Check className="h-3.5 w-3.5 text-success" /> : <X className="h-3.5 w-3.5 text-destructive" />) : (
                    <button type="button" tabIndex={-1} onClick={() => speakOnce(s.answer, s.lang)} aria-label={`Dengarkan petunjuk ${s.i + 1}`} className="rounded p-0.5 text-muted-foreground hover:text-primary"><Volume2 className="h-3.5 w-3.5" /></button>
                  )}
                </span>
              );
            })}
          </p>
        ))}
      </div>

      {submitted && wrong.length > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="font-heading text-base font-extrabold">Yang perlu diulang</h2>
          <ul className="mt-2 space-y-1.5">
            {wrong.map((w) => (
              <li key={w.i} className="flex items-center gap-2 text-sm">
                <span className="w-6 shrink-0 text-xs text-muted-foreground">#{w.i + 1}</span>
                <span className="text-destructive line-through">{w.mine || '(kosong)'}</span>
                <span className="font-bold text-success">{w.answer}</span>
                <button onClick={() => speakOnce(w.answer, w.lang)} className="ml-auto rounded p-1 text-muted-foreground hover:text-primary" aria-label={`Dengarkan ${w.answer}`}><Volume2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!submitted && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t bg-background/95 p-3 backdrop-blur md:bottom-0 pb-safe">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <p className="hidden text-sm text-muted-foreground sm:block">{filled < total ? `${total - filled} kotak belum terisi` : 'Semua terisi. Siap diperiksa!'}</p>
            <Button ref={checkBtn} className="ml-auto h-12 flex-1 gap-2 text-base font-bold shadow-soft sm:flex-none sm:px-8" onClick={submit}>
              <CheckCheck className="h-5 w-5" /> Periksa jawaban
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
