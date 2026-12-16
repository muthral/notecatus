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
import { useT } from '@/i18n';
import { EmptyState, Loading } from '@/components/brand/Illustrations';

export default function QuestPage() {
  const t = useT();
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
      quest.saveQuestCollections(next).catch(() => toast(t('Selection could not be saved.'), 'error'));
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
    if (!res.notebook) { setProblem(t(res.message || 'No quest available right now.')); return; }
    navigate(`/quiz/${res.notebook.id}?quest=1`);
  };

  if (!user) {
    return (
      <EmptyState title={t('Quests require an account')} action={<Button className="h-11 px-6" onClick={() => openAuth(t('Sign in to play quests and keep your streak.'))}>{t('Sign in')}</Button>}>
        {t('A quest is a random quiz from your folders with points ×5.')}
      </EmptyState>
    );
  }
  if (starting) return <Loading label={t('Picking a notebook…')} />;

  const hasEligible = selected.some((id) => (eligibleByCollection[id]?.eligible ?? 0) > 0);

  return (
    <div className="mx-auto max-w-3xl space-y-9">
      <section>
        <h1 className="mb-1 font-heading text-4xl tracking-tight">{t('Quests')}</h1>
        <p className="text-sm text-muted-foreground">{t('A random quiz from your selected folders. Points ×5.')}</p>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[[String(today.count), t('Today'), 'bg-tint1'], [String(stats?.streak_days ?? 0), t('Day streak'), 'bg-tint2'], ['×5', t('Points multiplier'), 'bg-tint3']].map(([v, l, tint]) => (
          <div key={l} className={`rounded-2xl p-5 ${tint}`}><p className="mb-1 font-heading text-3xl">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
        ))}
      </div>

      <section aria-labelledby="qc">
        <h2 id="qc" className="mb-4 font-heading text-2xl">{t('Folders')}</h2>
        {col.loading || nbLoading || !ready ? <Loading label={t('Loading…')} /> : col.collections.length === 0 ? (
          <EmptyState title={t('No folders yet')} action={<Button className="h-10 px-5" onClick={() => navigate('/notes')}>{t('Go to notebooks')}</Button>}>{t('Add notebooks to a folder to use them in quests.')}</EmptyState>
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
                      <span className={cn('text-xs', info.eligible ? 'text-muted-foreground' : 'text-destructive')}>{t('{a} notebooks · {b} eligible', { a: info.total, b: info.eligible })}{info.eligible === 0 && ` (${t('needs {n}+ questions', { n: MIN_QUIZ_QUESTIONS })})`}</span>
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
            {!selected.length ? t('Select a folder') : !hasEligible ? t('No eligible notebooks') : t('Start quest')}
          </Button>
        </div>
      )}
    </div>
  );
}
