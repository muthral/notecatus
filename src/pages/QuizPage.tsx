import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCheck, RotateCcw, Volume2, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { useToast } from '@/components/ui/toast';
import { recordQuizResult } from '@/services/quiz';
import { MIN_QUIZ_QUESTIONS } from '@/utils/parseAudioBlocks';
import { speakOnce } from '@/utils/speak';
import { Loading, EmptyState } from '@/components/brand/Illustrations';
import { useT } from '@/i18n';

type Seg =
  | { k: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; hl?: string }
  | { k: 'br' }
  | { k: 'blank'; i: number; answer: string; lang: string }
  | { k: 'clue'; text: string; lang: string };

const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Ubah dokumen menjadi baris berisi teks, isian kosong (kata), dan petunjuk (terjemahan). */
function buildLines(content: any): { lines: Seg[][]; answers: { answer: string; lang: string }[] } {
  const lines: Seg[][] = [];
  const answers: { answer: string; lang: string }[] = [];
  // Ratakan list (bullet/nomor) menjadi baris biasa dengan awalan.
  const paras: { para: any; prefix: string }[] = [];
  const walk = (node: any, prefix = '') => {
    if (node.type === 'paragraph' || node.type === 'heading') paras.push({ para: node, prefix });
    else (node.content ?? []).forEach((c: any, i: number) => walk(c, node.type === 'bulletList' ? '• ' : node.type === 'orderedList' ? `${(node.attrs?.start ?? 1) + i}. ` : prefix));
  };
  if (content) walk(content);
  paras.forEach(({ para, prefix }) => {
    const segs: Seg[] = prefix ? [{ k: 'text', text: prefix }] : [];
    (para.content ?? []).forEach((n: any) => {
      if (n.type === 'text') {
        const marks = (n.marks ?? []).map((m: any) => m.type);
        segs.push({ k: 'text', text: n.text, bold: marks.includes('bold'), italic: marks.includes('italic'), underline: marks.includes('underline'), hl: n.marks?.find((m: any) => m.type === 'highlight')?.attrs?.color });
      } else if (n.type === 'hardBreak') {
        segs.push({ k: 'br' });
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
  const t = useT();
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
  const [practice, setPractice] = useState(false); // percobaan ulang = latihan, tanpa poin
  const [earned, setEarned] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const awarded = useRef(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const checkBtn = useRef<HTMLButtonElement>(null);

  if (loading) return <Loading label={t('Loading…')} />;
  if (!nb) return <EmptyState title={t('Notebook not found')} action={<Button className="h-10" onClick={() => navigate('/notes')}>{t('Back')}</Button>} />;
  if (total === 0) return <EmptyState title={t('No questions yet')} action={<Button className="h-10" onClick={() => navigate(`/notes/${nb.id}/edit`)}>{t('Add words')}</Button>}>{t('Add words to this notebook to take a quiz.')}</EmptyState>;
  if (isQuest && total < MIN_QUIZ_QUESTIONS) return <EmptyState title={t('Not enough questions')} action={<Button className="h-10" onClick={() => navigate('/quest')}>{t('Back to quests')}</Button>}>{t('Quests need at least {n} questions.', { n: MIN_QUIZ_QUESTIONS })}</EmptyState>;

  const val = (i: number) => values[i] ?? '';
  const filled = answers.filter((_, i) => val(i).trim()).length;
  const correctCount = submitted ? answers.filter((a, i) => norm(a.answer) === norm(val(i))).length : 0;
  const percent = Math.round((correctCount / total) * 100);
  const eligibleForPoints = total >= MIN_QUIZ_QUESTIONS && !!user && !practice;

  const submit = async () => {
    if (submitted || saving) return;
    setSubmitted(true);
    const c = answers.filter((a, i) => norm(a.answer) === norm(values[i] ?? '')).length;
    const pct = Math.round((c / total) * 100);
    try { localStorage.setItem(`quiz-score-${nb.id}`, String(pct)); } catch { /* ignore */ }
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (total >= MIN_QUIZ_QUESTIONS && user && !practice && !awarded.current) {
      awarded.current = true;
      const points = isQuest ? pct * 3 : pct;
      setEarned(points);
      setSaving(true);
      const ok = await recordQuizResult({ userId: user.id, notebookId: nb.id, points, isQuest });
      setSaving(false);
      if (!ok) { setSaveFailed(true); toast(t('Points could not be saved. Check your connection.'), 'error'); }
    }
  };

  const retry = () => { setValues([]); setSubmitted(false); setPractice(true); setEarned(0); window.scrollTo({ top: 0 }); };
  const focusNext = (i: number) => { const next = inputs.current.slice(i + 1).find(Boolean); if (next) next.focus(); else checkBtn.current?.focus(); };
  const wrong = submitted ? answers.map((a, i) => ({ ...a, i, mine: val(i) })).filter((x) => norm(x.answer) !== norm(x.mine)) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-lg" aria-label={t('Back')} onClick={() => navigate(isQuest ? '/quest' : `/notes/${nb.id}`)}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{isQuest ? t('QUEST · POINTS ×3') : practice ? t('QUIZ · PRACTICE') : t('QUIZ')}</p>
          <h1 className="truncate font-heading text-2xl">{nb.title}</h1>
        </div>
      </div>

      {!submitted ? (
        <div className="rounded-2xl border bg-card p-5">
          <p className="text-sm font-semibold">{t('Fill in the missing words')}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('Tap the speaker icon to hear a word. Highlighted text is a clue.')}</p>
          <div className="mt-3 flex items-center gap-3" aria-label={t('{a} of {b} filled', { a: filled, b: total })}>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(filled / total) * 100}%` }} /></div>
            <span className="text-xs tabular-nums text-muted-foreground">{filled}/{total}</span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-primary p-7 text-primary-foreground">
          <p className="text-[10px] tracking-[0.2em] opacity-70">{t('RESULT')}</p>
          <h2 className="mt-2 font-heading text-4xl">{percent}%</h2>
          <p className="mt-1 text-sm opacity-80">{t('{a} of {b} correct', { a: correctCount, b: total })}</p>
          {eligibleForPoints && <p className="mt-4 inline-block rounded-full bg-background/15 px-4 py-1.5 text-sm font-semibold">+{earned} {t('points')}{isQuest && ' (×3)'}{saving && ` · ${t('Saving…')}`}</p>}
          {!user && <p className="mt-4 text-sm opacity-90">{t('Want to earn points and join the league?')} <button className="font-semibold underline" onClick={() => openAuth(t('Sign in to earn points from quizzes.'))}>{t('Sign in')}</button></p>}
          {user && total < MIN_QUIZ_QUESTIONS && <p className="mt-4 text-sm opacity-80">{t('Points require at least {n} questions in one notebook.', { n: MIN_QUIZ_QUESTIONS })}</p>}
          {user && practice && <p className="mt-4 text-sm opacity-80">{t('Retries are practice and do not earn points.')}</p>}
          {saveFailed && <p className="mt-4 text-sm">{t('Points were not saved. Make sure you are online.')}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button className="h-11 gap-2 bg-background text-foreground hover:bg-background/90" onClick={retry}><RotateCcw className="h-4 w-4" /> {t('Try again (practice)')}</Button>
            <Button variant="ghost" className="h-11 text-primary-foreground hover:bg-background/10 hover:text-primary-foreground" onClick={() => navigate(isQuest ? '/quest' : '/notes')}>{isQuest ? t('Back to quests') : t('Done')}</Button>
          </div>
        </div>
      )}

      <div className="paper rounded-2xl border px-4 py-1 shadow-soft sm:px-6">
        {lines.map((segs, li) => (
          <p key={li} className="min-h-[32px] whitespace-pre-wrap break-words text-[15px] leading-8">
            {segs.map((s, si) => {
              if (s.k === 'br') return <br key={si} />;
              if (s.k === 'text') return <span key={si} className={cn(s.bold && 'font-bold', s.italic && 'italic', s.underline && 'underline', s.hl && `hl-${s.hl}`)}>{s.text}</span>;
              if (s.k === 'clue') return <span key={si} className="mx-0.5 rounded-md border bg-tint2 px-2 py-0.5 text-sm font-medium">{s.text}</span>;
              const ok = submitted && norm(s.answer) === norm(val(s.i));
              const bad = submitted && !ok;
              return (
                <span key={si} className={cn('mx-0.5 inline-flex items-center gap-0.5 rounded-md border bg-card px-1 align-middle', ok && 'border-success bg-success/15', bad && 'border-destructive bg-destructive/10')}>
                  <input ref={(el) => { inputs.current[s.i] = el; }} value={val(s.i)} disabled={submitted}
                    onChange={(e) => setValues((p) => { const n = [...p]; n[s.i] = e.target.value; return n; })}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusNext(s.i); } }}
                    aria-label={t('Answer {a} of {b}', { a: s.i + 1, b: total })}
                    autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={String(s.i + 1)}
                    className="h-[26px] bg-transparent text-center text-sm font-semibold outline-none placeholder:text-muted-foreground/60"
                    style={{ width: `${Math.min(Math.max(s.answer.length + 2, 5), 22)}ch` }} />
                  {submitted ? (ok ? <Check className="h-3.5 w-3.5 text-success" /> : <X className="h-3.5 w-3.5 text-destructive" />) : (
                    <button type="button" tabIndex={-1} onClick={() => speakOnce(s.answer, s.lang)} aria-label={t('Listen to hint {n}', { n: s.i + 1 })} className="rounded p-0.5 text-muted-foreground hover:text-primary"><Volume2 className="h-3.5 w-3.5" /></button>
                  )}
                </span>
              );
            })}
          </p>
        ))}
      </div>

      {submitted && wrong.length > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="font-heading text-xl">{t('Review')}</h2>
          <ul className="mt-2 space-y-1.5">
            {wrong.map((w) => (
              <li key={w.i} className="flex items-center gap-2 text-sm">
                <span className="w-6 shrink-0 text-xs text-muted-foreground">#{w.i + 1}</span>
                <span className="text-destructive line-through">{w.mine || t('(empty)')}</span>
                <span className="font-semibold text-success">{w.answer}</span>
                <button onClick={() => speakOnce(w.answer, w.lang)} className="ml-auto rounded p-1 text-muted-foreground hover:text-primary" aria-label={`${t('Listen')} ${w.answer}`}><Volume2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!submitted && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t bg-background/95 p-3 backdrop-blur md:bottom-0 md:left-60 pb-safe">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <p className="hidden text-sm text-muted-foreground sm:block">{filled < total ? t('{n} left to fill', { n: total - filled }) : t('All filled.')}</p>
            <Button ref={checkBtn} className="ml-auto h-12 flex-1 gap-2 text-sm sm:flex-none sm:px-8" onClick={submit}><CheckCheck className="h-5 w-5" /> {t('Check answers')}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
