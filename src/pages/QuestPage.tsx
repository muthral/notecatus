import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Compass, Flame, FolderOpen, Infinity as InfinityIcon, Play, Star, Target, Folder } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useCollection';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { useQuest, MAX_QUEST_PER_DAY, type TodayQuests } from '@/hooks/useQuest';
import { useUserStats } from '@/hooks/useUserStats';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useToast } from '@/components/ui/toast';
import { countQuestions, MIN_QUIZ_QUESTIONS } from '@/utils/parseAudioBlocks';
import { GuideCard } from '@/components/common/GuideCard';
import { Mascot } from '@/components/brand/Mascot';
import { Fish, LoadingCat, MascotMessage, QuestArt, Yarn } from '@/components/brand/Illustrations';

export default function QuestPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { openPremium } = usePremiumModal();
  const { notebooks, loading: nbLoading } = useNotebooks();
  const col = useCollection(user?.id);
  const quest = useQuest(user?.id, !!user?.is_premium);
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
    (async () => {
      await loadCollections();
      const t = await getTodayQuests();
      if (alive) { setToday(t); }
    })();
    return () => { alive = false; };
  }, [user, loadCollections, getTodayQuests]);

  // Sinkronkan pilihan tersimpan setelah koleksi termuat
  useEffect(() => {
    if (!user || col.loading) return;
    getQuestCollections(col.collections.map((c) => c.id)).then((ids) => { setSelected(ids); setReady(true); });
  }, [user, col.loading, col.collections, getQuestCollections]);

  const eligibleByCollection = useMemo(() => {
    const map: Record<string, { total: number; eligible: number }> = {};
    col.collections.forEach((c) => {
      const ids = col.collectionNotebooks[c.id] || [];
      const nbs = ids.map((id) => notebooks.find((n) => n.id === id)).filter(Boolean);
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
    const minWait = new Promise((r) => setTimeout(r, 1300));
    const freshToday = await quest.getTodayQuests();
    setToday(freshToday);
    const [res] = await Promise.all([quest.pickQuest(selected, notebooks, freshToday), minWait]);
    setStarting(false);
    if (!res.notebook) { setProblem(res.message || 'Belum ada quest yang bisa dimulai.'); return; }
    navigate(`/quiz/${res.notebook.id}?quest=1`);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl">
        <MascotMessage mood="think" size={140} title="Quest butuh akun"
          action={<Button className="h-11 px-6 font-bold shadow-soft" onClick={() => openAuth('Masuk untuk bermain quest harian dan menjaga streak-mu.')}>Masuk / Daftar gratis</Button>}>
          Quest adalah tantangan harian: Loop memilihkan satu catatan acak dari koleksimu, dan poinnya dikali lima. Masuk dulu supaya progresmu tersimpan.
        </MascotMessage>
        <div className="mx-auto mt-2 max-w-sm"><QuestArt className="mx-auto" /></div>
      </div>
    );
  }

  if (starting) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center" role="status" aria-live="polite">
        <div className="relative"><Mascot mood="listen" size={130} float /><Yarn size={40} className="vk-spin absolute -bottom-2 -right-6" /></div>
        <h2 className="font-heading text-2xl font-extrabold">Loop memilihkan quest…</h2>
        <p className="text-sm text-muted-foreground">Mengacak catatan dari koleksi pilihanmu</p>
      </div>
    );
  }

  const left = user.is_premium ? null : Math.max(0, MAX_QUEST_PER_DAY - today.count);
  const hasEligible = selected.some((id) => (eligibleByCollection[id]?.eligible ?? 0) > 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-4 rounded-3xl bg-sky p-5 sm:p-6">
        <QuestArt size={110} className="hidden shrink-0 sm:block" />
        <div>
          <h1 className="flex items-center gap-2 font-heading text-3xl font-extrabold"><Compass className="h-7 w-7 text-primary" /> Quest harian</h1>
          <p className="mt-1 text-sm text-muted-foreground">Quiz acak dari koleksi pilihanmu. Jawab benar untuk <b>poin ×5</b> dan jaga streak.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat icon={<Target className="h-4 w-4 text-primary" />} label="Sisa hari ini" value={left === null ? <InfinityIcon className="mx-auto h-6 w-6" /> : `${left}/${MAX_QUEST_PER_DAY}`} />
        <Stat icon={<Flame className="h-4 w-4 text-peach" />} label="Streak" value={`${stats?.streak_days ?? 0} hari`} />
        <Stat icon={<Star className="h-4 w-4 text-warning" />} label="Pengali poin" value="×5" />
      </div>

      <GuideCard
        id="quest"
        title="Cara main quest"
        mood="cheer"
        steps={[
          { icon: <FolderOpen className="h-4 w-4 text-primary" />, title: 'Pilih koleksi', text: 'Centang koleksi yang mau dilatih. Hanya catatan dengan 5+ soal yang ikut diacak.' },
          { icon: <Play className="h-4 w-4 text-primary" />, title: 'Mulai quest', text: 'Loop memilih satu catatan acak untukmu.' },
          { icon: <Fish size={18} />, title: 'Kumpulkan poin', text: 'Skor kamu × 5 jadi poin liga. Main tiap hari agar streak naik.' },
        ]}
      />

      <section aria-labelledby="qc">
        <h2 id="qc" className="mb-2 font-heading text-lg font-extrabold">Pilih koleksi</h2>
        {col.loading || nbLoading || !ready ? (
          <LoadingCat label="Memuat koleksi…" />
        ) : col.collections.length === 0 ? (
          <MascotMessage mood="think" size={100} title="Belum ada koleksi"
            action={<Button className="h-10 gap-2" onClick={() => navigate('/notes')}><Folder className="h-4 w-4" /> Buat koleksi di Catatan</Button>}>
            Kelompokkan catatanmu ke dalam koleksi dulu. Dari sanalah quest diambil.
          </MascotMessage>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {col.collections.map((c) => {
              const on = selected.includes(c.id);
              const info = eligibleByCollection[c.id] ?? { total: 0, eligible: 0 };
              return (
                <li key={c.id}>
                  <button onClick={() => toggle(c.id)} aria-pressed={on}
                    className={cn('flex w-full items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition', on ? 'border-primary bg-accent' : 'border-border bg-card hover:border-primary/40')}>
                    <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>{on && <Check className="h-4 w-4" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{c.name}</span>
                      <span className={cn('text-xs', info.eligible ? 'text-muted-foreground' : 'text-destructive')}>
                        {info.total} catatan · {info.eligible} siap quest{info.eligible === 0 && ` (butuh ${MIN_QUIZ_QUESTIONS}+ soal)`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {problem && (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <Mascot mood="oops" size={56} className="shrink-0" />
          <p className="text-sm">{problem}</p>
        </div>
      )}

      {col.collections.length > 0 && (
        <div className="sticky bottom-20 z-20 md:bottom-4">
          {left === 0 ? (
            <Button className="h-12 w-full gap-2 text-base font-bold shadow-soft" onClick={openPremium}>Batas harian tercapai. Buka Premium untuk lanjut</Button>
          ) : (
            <Button className="h-12 w-full gap-2 text-base font-bold shadow-soft" onClick={start} disabled={!selected.length || !hasEligible}>
              <Play className="h-5 w-5" /> {!selected.length ? 'Pilih koleksi dulu' : !hasEligible ? 'Belum ada catatan yang siap' : 'Mulai quest'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-3 text-center shadow-soft">
      <p className="flex items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground">{icon}{label}</p>
      <p className="mt-1 font-heading text-xl font-extrabold">{value}</p>
    </div>
  );
}
