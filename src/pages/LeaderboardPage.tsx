import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Gem, Medal, Minus, Trophy, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MascotMessage } from '@/components/brand/Illustrations';
import { Mascot } from '@/components/brand/Mascot';

const LEAGUES: Record<number, { name: string; icon: React.ReactNode; tint: string }> = {
  1: { name: 'Diamond', icon: <Gem className="h-6 w-6 text-primary" />, tint: 'bg-sky' },
  2: { name: 'Gold', icon: <Medal className="h-6 w-6 text-warning" />, tint: 'bg-sand' },
  3: { name: 'Silver', icon: <Medal className="h-6 w-6 text-muted-foreground" />, tint: 'bg-muted' },
  4: { name: 'Bronze', icon: <Medal className="h-6 w-6 text-peach" />, tint: 'bg-peach/30' },
};
const MEDALS = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage() {
  const { user, openAuth } = useAuth();
  const { leaderboard, loading, userLeague, userGroup } = useLeaderboard(user?.id);

  if (!user) {
    return (
      <MascotMessage mood="think" size={130} title="Liga butuh akun"
        action={<Button className="h-11 px-6 font-bold" onClick={() => openAuth('Masuk untuk ikut liga mingguan dan melihat peringkatmu.')}>Masuk / Daftar</Button>}>
        Kumpulkan poin dari quiz dan quest, lalu naik liga tiap minggu.
      </MascotMessage>
    );
  }

  const league = LEAGUES[userLeague || 3] ?? LEAGUES[3];
  const total = leaderboard?.totalUsers ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-4">
        <Mascot mood="cheer" size={72} className="hidden shrink-0 sm:block" />
        <div>
          <h1 className="flex items-center gap-2 font-heading text-3xl font-extrabold"><Trophy className="h-7 w-7 text-warning" /> Liga mingguan</h1>
          <p className="text-sm text-muted-foreground">Kumpulkan poin dari quiz dan quest. Tiga teratas naik liga.</p>
        </div>
      </div>

      <div className={cn('rounded-3xl border p-5', league.tint)}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Ligamu</p>
            <p className="mt-0.5 flex items-center gap-2 font-heading text-2xl font-extrabold">{league.icon}{league.name}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-muted-foreground">Grup {userGroup}</p>
            <p className="font-heading text-lg font-extrabold">{loading ? '…' : `#${leaderboard?.userRank || '?'} dari ${total}`}</p>
          </div>
        </div>
        {!loading && leaderboard && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-background/70 px-3 py-1 font-bold">{leaderboard.userPoints} poin</span>
            {leaderboard.userRank && leaderboard.userRank <= 3 && <span className="rounded-full bg-success/20 px-3 py-1 text-xs font-bold text-success">🎉 Zona naik liga</span>}
            {leaderboard.userRank && leaderboard.userRank > total - 3 && leaderboard.userRank <= total && total > 3 && <span className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-bold text-destructive">⚠️ Zona turun liga</span>}
          </div>
        )}
      </div>

      {loading ? (
        <div className="divide-y overflow-hidden rounded-2xl border bg-card">
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="flex items-center gap-3 px-4 py-3"><div className="h-8 w-8 animate-pulse rounded-full bg-muted" /><div className="h-4 w-32 animate-pulse rounded bg-muted" /></div>)}
        </div>
      ) : !leaderboard || leaderboard.users.length === 0 ? (
        <MascotMessage mood="sleep" size={110} title="Belum ada peserta di ligamu">Selesaikan quiz atau quest untuk mulai mengumpulkan poin.</MascotMessage>
      ) : (
        <ol className="divide-y overflow-hidden rounded-2xl border bg-card shadow-soft">
          {leaderboard.users.map((u, i) => {
            const me = u.user_id === user.id;
            const rank = i + 1;
            const top = rank <= 3;
            const bottom = rank > total - 3 && rank <= total && total > 3;
            const row = (
              <div className={cn('flex items-center gap-3 px-4 py-3 transition-colors', me ? 'bg-accent' : 'hover:bg-muted/50')}>
                <span className="w-8 shrink-0 text-center">{MEDALS[i] ? <span className="text-xl">{MEDALS[i]}</span> : <span className={cn('text-sm font-bold', me ? 'text-primary' : 'text-muted-foreground')}>#{rank}</span>}</span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"><User className="h-4 w-4 text-muted-foreground" /></span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate font-bold', me && 'text-primary')}>{me ? `Kamu (${u.full_name})` : u.full_name}</span>
                  <span className="block truncate text-xs text-muted-foreground">@{u.username}</span>
                </span>
                <span className="text-right"><span className="block font-heading font-extrabold">{u.points}</span><span className="text-[10px] text-muted-foreground">poin</span></span>
                {top ? <ChevronUp className="h-4 w-4 shrink-0 text-success" /> : bottom && !me ? <ChevronDown className="h-4 w-4 shrink-0 text-destructive" /> : me ? <Minus className="h-4 w-4 shrink-0 text-muted-foreground" /> : <span className="w-4" />}
              </div>
            );
            return <li key={u.user_id}>{me || !u.username ? row : <Link to={`/u/${u.username}`}>{row}</Link>}</li>;
          })}
        </ol>
      )}

      <div className="rounded-2xl border bg-card p-4 text-sm">
        <p className="mb-1 font-bold">Cara kerja liga</p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          <li>• 3 teratas di tiap grup naik satu liga (<ChevronUp className="inline h-3 w-3 text-success" />)</li>
          <li>• 3 terbawah turun satu liga (<ChevronDown className="inline h-3 w-3 text-destructive" />)</li>
          <li>• Pemain baru mulai di liga Silver</li>
          <li>• Poin quest dikali 5, jadi main quest tiap hari paling cepat menaikkan peringkat</li>
        </ul>
      </div>
    </div>
  );
}
