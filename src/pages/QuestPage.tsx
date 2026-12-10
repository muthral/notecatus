import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useCollection';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { useQuest, type TodayQuests } from '@/hooks/useQuest';
import { useUserStats } from '@/hooks/useUserStats';
import { useToast } from '@/components/ui/toast';
import { countQuestions, MIN_QUIZ_QUESTIONS } from '@/utils/parseAudioBlocks';
import { GuideCard } from '@/components/common/GuideCard';
import { EmptyState, Loading } from '@/components/brand/Illustrations';

export default function QuestPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { notebooks, loading: nbLoading } = useNotebooks();
  const col = useCollection(user?.id);
  const quest = useQuest(user?.id);
  const { stats } = useUserStats(user?.id);

  const [selected, setSelected] = useState<string[]>([]);
  const [today, setToday] = useState<TodayQuests>({ count: 0, notebookCounts: {} });
  const [ready, setReady] = useState(false);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const { loadCollections } = col;
  const { getQuestCollections, getTodayQuests } = quest;

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => { await loadCollections(); const t = await getTodayQuests(); if (alive) setToday(t); })();
    return () => { alive = false; };
  }, [user, loadCollections, getTodayQuests]);

  useEffect(() => {
    if (!user || col.loading) return;
    getQuestCollections(col.collections.map((c) => c.id)).then((ids) => { setSelected(ids); setReady(true); });
  }, [user, col.loading, col.collections, getQuestCollections]);

  const eligibleByCollection = useMemo(() => {
    const map: Record<string, { total: number; eligible: number }> = {};
    col.collections.forEach((c) => {
      const nbs = (col.collectionNotebooks[c.id] || []).map((id) => notebooks.find((n) => n.id === id)).filter(Boolean);
      map[c.id] = { total: nbs.length, eligible: nbs.filter((n) => countQuestions(n!.content) >= MIN_QUIZ_QUESTIONS).length };
    });
    return map;
  }, [col.collections, col.collectionNotebooks, notebooks]);

  const toggle = useCallback((id: string) => {
    setProblem(null);
    setSelected((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      quest.saveQuestCollections(next).catch(() => toast('Pilihan belum tersimpan', 'error'));
      return next;
    });
  }, [quest, toast]);

  const start = async () => {
    setProblem(null);
    setStarting(true);
    const wait = new Promise((r) => setTimeout(r, 700));
    const fresh = await quest.getTodayQuests();
    setToday(fresh);
    const [res] = await Promise.all([quest.pickQuest(selected, notebooks), wait]);
    setStarting(false);
    if (!res.notebook) { setProblem(res.message || 'Belum ada quest yang bisa dimulai.'); return; }
    navigate(`/quiz/${res.notebook.id}?quest=1`);
  };

  if (!user) {
    return (
      <EmptyState title="Quest butuh akun" action={<Button className="h-11 px-6 font-semibold" onClick={() => openAuth('Masuk untuk bermain quest harian dan menjaga streak-mu.')}>Masuk / Daftar gratis</Button>}>
        Quest adalah tantangan harian: satu notebook acak dari folder pilihanmu, dengan poin dikali lima.
      </EmptyState>
    );
  }
  if (starting) return <Loading label="Memilih notebook untuk quest…" />;

  const hasEligible = selected.some((id) => (eligibleByCollection[id]?.eligible ?? 0) > 0);

  return (
    <div className="mx-auto max-w-3xl space-y-9">
      <section>
        <p className="mb-3 text-[10px] tracking-[0.18em] text-muted-foreground">TANTANGAN HARIAN</p>
        <h1 className="mb-3 font-heading text-4xl tracking-tight md:text-5xl">Quest</h1>
        <p className="text-sm text-muted-foreground">Quiz acak dari folder pilihanmu. Jawab benar untuk poin ×5 dan jaga streak.</p>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[[String(today.count), 'Quest hari ini'], [String(stats?.streak_days ?? 0), 'Streak hari'], ['×5', 'Pengali poin']].map(([v, l]) => (
          <div key={l} className="rounded-2xl bg-secondary p-5"><p className="mb-1 font-heading text-3xl">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
        ))}
      </div>

      <GuideCard id="quest-v3" title="Cara main" steps={[
        { title: 'Pilih folder', text: 'Centang folder yang ingin dilatih. Hanya notebook dengan 5+ soal yang ikut diacak.' },
        { title: 'Mulai quest', text: 'Satu notebook dipilih acak untukmu.' },
        { title: 'Kumpulkan poin', text: 'Skor × 5 menjadi poin liga. Main tiap hari agar streak naik.' },
      ]} />

      <section aria-labelledby="qc">
        <h2 id="qc" className="mb-4 font-heading text-2xl">Pilih folder</h2>
        {col.loading || nbLoading || !ready ? <Loading label="Memuat folder…" /> : col.collections.length === 0 ? (
          <EmptyState title="Belum ada folder" action={<Button className="h-10 px-5" onClick={() => navigate('/notes')}>Buat folder di Notebook</Button>}>
            Kelompokkan notebook ke dalam folder dulu. Dari sanalah quest diambil.
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {col.collections.map((c) => {
              const on = selected.includes(c.id);
              const info = eligibleByCollection[c.id] ?? { total: 0, eligible: 0 };
              return (
                <li key={c.id}>
                  <button onClick={() => toggle(c.id)} aria-pressed={on}
                    className={cn('flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition', on ? 'border-primary bg-accent' : 'bg-card hover:border-primary/40')}>
                    <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', on ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>{on && <Check className="h-3.5 w-3.5" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{c.name}</span>
                      <span className={cn('text-xs', info.eligible ? 'text-muted-foreground' : 'text-destructive')}>{info.total} notebook · {info.eligible} siap quest{info.eligible === 0 && ` (butuh ${MIN_QUIZ_QUESTIONS}+ soal)`}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {problem && <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{problem}</p>}

      {col.collections.length > 0 && (
        <div className="sticky bottom-20 z-20 md:bottom-4">
          <Button className="h-12 w-full text-sm font-semibold" onClick={start} disabled={!selected.length || !hasEligible}>
            {!selected.length ? 'Pilih folder dulu' : !hasEligible ? 'Belum ada notebook yang siap' : 'Mulai quest'}
          </Button>
        </div>
      )}
    </div>
  );
}
