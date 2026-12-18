import { saveFolderCopy } from '@/services/collection';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ChevronRight, Flag, Folder, Globe, Pencil, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Avatar from '@/components/common/Avatar';
import FollowButton from '@/components/FollowButton';
import FollowListModal from '@/components/FollowListModal';
import ReportModal from '@/pages/ReportModal';
import { EmptyState, Loading } from '@/components/brand/Illustrations';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/toast';
import { supabase } from '@/lib/supabase';
import { AVATARS } from '@/lib/avatars';
import { localDate } from '@/lib/dates';
import { getFollowers, getFollowing, type FollowUser } from '@/services/follow';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { useT, dateLocale } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Notebook } from '@/types';

const LEAGUES: Record<number, string> = { 1: 'Diamond', 2: 'Gold', 3: 'Silver', 4: 'Bronze' };
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

interface ProfileRow { id: string; username: string; display_name: string; avatar_url: string | null }
interface Stats { total_points: number; current_league: number; streak_days: number; total_quizzes: number; total_diamonds: number; daily_quiz_counts: Record<string, number>; last_quest_date: string | null }

/** Streak dianggap putus jika quest terakhir lebih dari kemarin. */
function effectiveStreak(s: Stats | null): number {
  if (!s?.last_quest_date || !s.streak_days) return 0;
  const today = localDate(); const y = new Date(); y.setDate(y.getDate() - 1);
  return s.last_quest_date === today || s.last_quest_date === localDate(y) ? s.streak_days : 0;
}

export default function ProfilePage({ username }: { username?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth, patchUser } = useAuth();
  const isOwn = !username;

  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [notebookCount, setNotebookCount] = useState(0);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [folders, setFolders] = useState<any[]>([]);
  const [folderNotebooks, setFolderNotebooks] = useState<Record<string, Notebook[]>>({});
  const [publicNotebooks, setPublicNotebooks] = useState<Notebook[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [editName, setEditName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [editUser, setEditUser] = useState(false);
  const [userDraft, setUserDraft] = useState('');
  const [userError, setUserError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickAvatar, setPickAvatar] = useState(false);
  const [report, setReport] = useState(false);
  const [list, setList] = useState<{ type: 'followers' | 'following'; users: FollowUser[]; loading: boolean } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setNotFound(false);
    try {
      let q = supabase.from('profiles').select('id, username, display_name, avatar_url');
      q = isOwn ? q.eq('id', user!.id) : q.eq('username', username!);
      const { data: p } = await q.maybeSingle();
      if (!p) { setNotFound(true); return; }
      setProfile(p as ProfileRow);
      const id = p.id;
      const [st, cnt, fer, fing, isF, cols, nbs] = await Promise.all([
        supabase.from('user_stats').select('*').eq('user_id', id).maybeSingle(),
        supabase.rpc('count_user_notebooks', { p_user_id: id }),
        supabase.from('followers').select('*', { count: 'exact', head: true }).eq('following_id', id),
        supabase.from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', id),
        !isOwn && user ? supabase.from('followers').select('id').eq('follower_id', user.id).eq('following_id', id).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('collections').select('*').eq('user_id', id).eq('show_on_profile', true).order('created_at', { ascending: false }),
        supabase.from('notebooks').select('*').eq('user_id', id).eq('is_public', true).eq('public_source', 'individual').order('updated_at', { ascending: false }),
      ]);
      setStats((st.data as Stats) ?? null);
      setNotebookCount(typeof cnt.data === 'number' ? cnt.data : 0);
      setFollowers(fer.count ?? 0); setFollowing(fing.count ?? 0);
      setIsFollowing(!!(isF as any).data);
      setFolders(cols.data ?? []); setPublicNotebooks((nbs.data as Notebook[]) ?? []);

      const colIds = (cols.data ?? []).map((c: any) => c.id);
      const map: Record<string, Notebook[]> = {};
      if (colIds.length) {
        const { data: links } = await supabase.from('collection_notebooks').select('collection_id, notebook_id').in('collection_id', colIds);
        const ids = [...new Set((links ?? []).map((l: any) => l.notebook_id))];
        const { data: items } = ids.length ? await supabase.from('notebooks').select('*').in('id', ids) : { data: [] as Notebook[] };
        colIds.forEach((c: string) => { map[c] = []; });
        (links ?? []).forEach((l: any) => { const nb = (items ?? []).find((n: any) => n.id === l.notebook_id); if (nb) map[l.collection_id].push(nb as Notebook); });
      }
      setFolderNotebooks(map);
    } catch (e) { console.error(e); setNotFound(true); } finally { setLoading(false); }
  }, [isOwn, username, user]);

  useEffect(() => { if (isOwn && !user) return; load(); }, [load, isOwn, user]);

  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { key: localDate(d), label: d.toLocaleDateString(dateLocale(), { weekday: 'short' }), n: stats?.daily_quiz_counts?.[localDate(d)] ?? 0 };
  }), [stats]);
  const maxDay = Math.max(1, ...last7.map((d) => d.n));

  const saveName = async () => {
    if (!user || !profile) return;
    const n = nameDraft.trim().slice(0, 60);
    if (!n) { setEditName(false); return; }
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ display_name: n }).eq('id', user.id);
    setSaving(false);
    if (error) { toast(t('Could not save.'), 'error'); return; }
    setProfile({ ...profile, display_name: n }); patchUser({ full_name: n }); setEditName(false);
  };

  const saveUsername = async () => {
    if (!user || !profile) return;
    const u = userDraft.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) { setUserError(t('3–20 characters: lowercase letters, numbers, or _')); return; }
    if (u === profile.username) { setEditUser(false); return; }
    setSaving(true); setUserError('');
    const { error } = await supabase.from('profiles').update({ username: u }).eq('id', user.id);
    setSaving(false);
    if (error) { setUserError(error.code === '23505' ? t('Username is already taken.') : t('Could not save.')); return; }
    setProfile({ ...profile, username: u }); setEditUser(false);
  };

  const chooseAvatar = async (url: string) => {
    if (!user || !profile) return;
    const { error } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id);
    if (error) { toast(t('Could not save.'), 'error'); return; }
    setProfile({ ...profile, avatar_url: url }); patchUser({ avatar_url: url }); setPickAvatar(false);
  };

  const openList = async (type: 'followers' | 'following') => {
    if (!profile) return;
    setList({ type, users: [], loading: true });
    const users = type === 'followers' ? await getFollowers(profile.id, user?.id) : await getFollowing(profile.id);
    setList({ type, users, loading: false });
  };

  const toggleFolder = (id: string) => setExpanded((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  if (isOwn && !user) return <EmptyState title={t('Sign in to view your profile')} action={<Button className="h-10 px-5" onClick={() => openAuth(t('Sign in to view your profile.'))}>{t('Sign in')}</Button>} />;
  if (loading) return <Loading label={t('Loading…')} />;
  if (notFound || !profile) return <EmptyState title={t('User not found')} action={<Button variant="outline" className="h-10" onClick={() => navigate(-1)}>{t('Back')}</Button>}>{t('This username does not exist or has changed.')}</EmptyState>;

  const streak = effectiveStreak(stats);
  const nbRow = (nb: Notebook) => (
    <button key={nb.id} onClick={() => navigate(`/notebook/${nb.id}`)} className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-3 text-left transition hover:border-primary/40">
      <span className="min-w-0"><span className="block truncate font-medium">{nb.title}</span><span className="text-xs text-muted-foreground">{t('{n} words', { n: parseAudioBlocks(nb.content).length })} · {new Date(nb.updated_at).toLocaleDateString(dateLocale())}</span></span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="flex flex-wrap items-start gap-5">
        <div className="relative">
          <Avatar url={profile.avatar_url} seed={profile.id} name={profile.display_name} size={88} />
          {isOwn && <button onClick={() => setPickAvatar(true)} aria-label={t('Change photo')} className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border bg-card shadow-soft hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>}
        </div>
        <div className="min-w-0 flex-1">
          {editName ? (
            <div className="flex items-center gap-1"><Input value={nameDraft} autoFocus maxLength={60} className="h-10 max-w-xs" onChange={(e) => setNameDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
              <Button size="icon" variant="ghost" onClick={saveName} disabled={saving} aria-label={t('Save')}><Check className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={() => setEditName(false)} aria-label={t('Cancel')}><X className="h-4 w-4" /></Button></div>
          ) : (
            <div className="flex items-center gap-2"><h1 className="min-w-0 break-words font-heading text-3xl">{profile.display_name}</h1>
              {isOwn && <button className="text-muted-foreground hover:text-foreground" aria-label={t('Edit name')} onClick={() => { setNameDraft(profile.display_name); setEditName(true); }}><Pencil className="h-3.5 w-3.5" /></button>}</div>
          )}
          {editUser ? (
            <div className="mt-1"><div className="flex items-center gap-1"><span className="text-muted-foreground">@</span><Input value={userDraft} autoFocus maxLength={20} className="h-9 max-w-[220px]" onChange={(e) => setUserDraft(e.target.value.toLowerCase())} onKeyDown={(e) => e.key === 'Enter' && saveUsername()} />
              <Button size="icon" variant="ghost" onClick={saveUsername} disabled={saving} aria-label={t('Save')}><Check className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={() => { setEditUser(false); setUserError(''); }} aria-label={t('Cancel')}><X className="h-4 w-4" /></Button></div>
              {userError && <p className="mt-1 text-xs text-destructive">{userError}</p>}</div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">@{profile.username}
              {isOwn && <button className="hover:text-foreground" aria-label={t('Edit username')} onClick={() => { setUserDraft(profile.username); setEditUser(true); setUserError(''); }}><Pencil className="h-3 w-3" /></button>}</div>
          )}
          <div className="mt-3 flex gap-5 text-sm">
            <button onClick={() => openList('followers')} className="hover:underline"><b>{followers}</b> <span className="text-muted-foreground">{t('Followers')}</span></button>
            <button onClick={() => openList('following')} className="hover:underline"><b>{following}</b> <span className="text-muted-foreground">{t('Following')}</span></button>
          </div>
        </div>
        {!isOwn && (
          <div className="flex w-full items-center gap-1 sm:w-auto">
            <FollowButton targetUserId={profile.id} currentUserId={user?.id} initialIsFollowing={isFollowing} onFollowChange={(f) => { setIsFollowing(f); setFollowers((n) => n + (f ? 1 : -1)); }} />
            {user && <Button variant="ghost" size="icon-lg" aria-label={t('Report user')} onClick={() => setReport(true)}><Flag className="h-4 w-4" /></Button>}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-heading text-2xl">{t('Statistics')}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[[String(stats?.total_points ?? 0), t('Points'), 'bg-tint1'], [String(notebookCount), t('Notebooks'), 'bg-tint2'], [LEAGUES[stats?.current_league ?? 3], t('League'), 'bg-tint3'], [String(streak), t('Day streak'), 'bg-tint4']].map(([v, l, tint]) => (
            <div key={l} className={`rounded-2xl p-5 ${tint}`}><p className="mb-1 font-heading text-3xl">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <div className="mt-3 rounded-2xl border bg-card p-5">
          <p className="mb-4 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{t('QUIZZES, LAST 7 DAYS')}</p>
          <div className="flex h-24 items-end gap-2">
            {last7.map((d) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full flex-1 items-end"><div className={cn('w-full rounded-t-md', d.n ? 'bg-primary' : 'bg-muted')} style={{ height: `${Math.max(d.n ? 12 : 4, (d.n / maxDay) * 100)}%` }} title={String(d.n)} /></div>
                <span className="text-[10px] text-muted-foreground">{d.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{t('{n} quizzes in total', { n: stats?.total_quizzes ?? 0 })}</p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="font-heading text-2xl">{t('Public')}</h2>{isOwn && <Button variant="ghost" className="h-8 text-xs text-muted-foreground" onClick={() => navigate('/notes')}>{t('Manage')}</Button>}</div>
        {folders.length === 0 && publicNotebooks.length === 0 && <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t('Nothing public yet.')}</p>}
        {folders.map((c) => (
          <div key={c.id} className="overflow-hidden rounded-xl border bg-card">
            <button onClick={() => toggleFolder(c.id)} className="flex w-full items-center gap-2 px-4 py-3 text-left" aria-expanded={expanded.has(c.id)}>
              {expanded.has(c.id) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}<Folder className="h-4 w-4 text-primary" /><span className="flex-1 truncate font-medium">{c.name}</span><Globe className="h-3.5 w-3.5 text-success" />
              <span className="text-xs text-muted-foreground">{(folderNotebooks[c.id] ?? []).length}</span>
            </button>
            {expanded.has(c.id) && <div className="space-y-2 border-t p-3">{!isOwn && (folderNotebooks[c.id] ?? []).length > 0 && <Button variant="outline" className="h-9 w-full gap-2 text-xs" onClick={async () => { if (!user) { openAuth(t('Sign in to save this folder to your account.')); return; } try { await saveFolderCopy(user.id, c.name, folderNotebooks[c.id]); toast(t('Folder saved to your account')); } catch { toast(t('Could not save the folder.'), 'error'); } }}>{t('Save folder to my account')}</Button>}{(folderNotebooks[c.id] ?? []).map(nbRow)}{(folderNotebooks[c.id] ?? []).length === 0 && <p className="text-xs text-muted-foreground">{t('Empty.')}</p>}</div>}
          </div>
        ))}
        {publicNotebooks.map(nbRow)}
      </section>

      <Dialog open={pickAvatar} onOpenChange={setPickAvatar}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="font-heading text-xl">{t('Choose a photo')}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-4 gap-3">
            {AVATARS.map((a) => (
              <button key={a.id} onClick={() => chooseAvatar(a.url)} aria-label={a.name} aria-pressed={profile.avatar_url === a.url}
                className={cn('relative rounded-full p-0.5 transition', profile.avatar_url === a.url ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : 'hover:ring-2 hover:ring-border')}>
                <Avatar url={a.url} seed={a.id} size={64} className="h-full w-full" />
                {profile.avatar_url === a.url && <span className="absolute inset-0 flex items-center justify-center"><Check className="h-5 w-5 text-white drop-shadow" /></span>}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {list && <FollowListModal isOpen title={list.type === 'followers' ? t('Followers') : t('Following')} users={list.users} loading={list.loading} currentUserId={user?.id} onClose={() => setList(null)} onFollowChange={load} />}
      {report && <ReportModal isOpen onClose={() => setReport(false)} targetUserId={profile.id} targetUsername={profile.username} />}
    </div>
  );
}
