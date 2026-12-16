import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Minus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { Button } from '@/components/ui/button';
import Avatar from '@/components/common/Avatar';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/brand/Illustrations';
import { useT } from '@/i18n';

const LEAGUES: Record<number, { name: string; tint: string }> = {
  1: { name: 'Diamond', tint: 'bg-tint3' },
  2: { name: 'Gold', tint: 'bg-tint1' },
  3: { name: 'Silver', tint: 'bg-secondary' },
  4: { name: 'Bronze', tint: 'bg-tint4' },
};

export default function LeaderboardPage() {
  const t = useT();
  const { user, openAuth } = useAuth();
  const { leaderboard, loading, error, refetch, userLeague, userGroup } = useLeaderboard(user?.id);

  if (!user) {
    return (
      <EmptyState title={t('Leaderboard requires an account')} action={<Button className="h-11 px-6" onClick={() => openAuth(t('Sign in to join the weekly league.'))}>{t('Sign in')}</Button>}>
        {t('Earn points from quizzes and quests to move up each week.')}
      </EmptyState>
    );
  }

  const league = LEAGUES[userLeague] ?? LEAGUES[3];
  const total = leaderboard?.totalUsers ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section>
        <h1 className="mb-1 font-heading text-4xl tracking-tight">{t('Leaderboard')}</h1>
        <p className="text-sm text-muted-foreground">{t('Weekly league. Resets every Monday.')}</p>
      </section>

      <div className={cn('rounded-2xl border p-5', league.tint)}>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{t('YOUR LEAGUE')}</p><p className="mt-1 font-heading text-3xl">{league.name}</p></div>
          <div className="text-right"><p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{t('GROUP {n}', { n: userGroup })}</p>
            <p className="mt-1 font-heading text-xl">{loading ? '…' : t('#{rank} of {total}', { rank: leaderboard?.userRank ?? '–', total })}</p></div>
        </div>
        {!loading && leaderboard && <p className="mt-3 text-sm"><b>{leaderboard.userPoints}</b> {t('points this week')}</p>}
      </div>

      {error ? (
        <EmptyState title={t('Could not load the leaderboard')} action={<Button variant="outline" className="h-10" onClick={refetch}>{t('Retry')}</Button>} />
      ) : loading ? (
        <div className="divide-y overflow-hidden rounded-2xl border bg-card">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="flex items-center gap-3 px-4 py-3"><div className="h-9 w-9 animate-pulse rounded-full bg-muted" /><div className="h-4 w-32 animate-pulse rounded bg-muted" /></div>)}</div>
      ) : !leaderboard || leaderboard.users.length === 0 ? (
        <EmptyState title={t('No participants yet')}>{t('Complete a quiz or quest to get on the board.')}</EmptyState>
      ) : (
        <ol className="divide-y overflow-hidden rounded-2xl border bg-card">
          {leaderboard.users.map((u, i) => {
            const me = u.user_id === user.id;
            const rank = i + 1;
            const top = rank <= 3 && u.points > 0;
            const bottom = total > 3 && rank > total - 3;
            const row = (
              <div className={cn('flex items-center gap-3 px-4 py-3 transition-colors', me ? 'bg-accent' : 'hover:bg-muted/50')}>
                <span className="w-7 shrink-0 text-center text-sm font-semibold text-muted-foreground">{rank}</span>
                <Avatar url={u.avatar_url} seed={u.user_id} name={u.full_name} size={36} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{u.full_name}{me && ` (${t('you')})`}</span><span className="block truncate text-xs text-muted-foreground">@{u.username}</span></span>
                <span className="text-right"><span className="block font-heading text-lg">{u.points}</span></span>
                {top ? <ChevronUp className="h-4 w-4 shrink-0 text-success" /> : bottom ? <ChevronDown className="h-4 w-4 shrink-0 text-destructive" /> : <Minus className="h-4 w-4 shrink-0 text-muted-foreground/40" />}
              </div>
            );
            return <li key={u.user_id}>{me ? row : <Link to={`/u/${u.username}`}>{row}</Link>}</li>;
          })}
        </ol>
      )}

      <p className="text-xs text-muted-foreground">{t('Top 3 move up a league, bottom 3 move down. New players start in Silver.')}</p>
    </div>
  );
}
