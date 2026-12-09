import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FollowButton from '@/components/FollowButton';
import FollowListModal from '@/components/FollowListModal';
import ReportModal from '@/pages/ReportModal';
import {
  Star, BookOpen, Medal, Flame, Gem,
  Edit2, Check, X, Globe, User, Folder, ChevronDown, ChevronRight, Play, Flag
} from 'lucide-react';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { LoadingCat, MascotMessage } from '@/components/brand/Illustrations';
import type { Notebook } from '@/types';
import { getFollowers, getFollowing, type FollowUser } from '@/services/follow';

const LEAGUE_NAMES = { 1: 'Diamond', 2: 'Gold', 3: 'Silver', 4: 'Bronze' };
const LEAGUE_COLORS: Record<number, string> = {
  1: 'text-primary border-primary/40 bg-sky',
  2: 'text-foreground border-warning/50 bg-sand',
  3: 'text-muted-foreground border-border bg-muted',
  4: 'text-foreground border-peach bg-peach/30',
};

interface ProfilePageProps { username?: string; }

export default function ProfilePage({ username }: ProfilePageProps) {
  const navigate = useNavigate();
  const { user, openAuth } = useAuth();
  const { profile: otherProfile, loading: otherLoading, refetch: refetchOther } = useProfile(username || '', user?.id);

  const [ownStats, setOwnStats] = useState<any>(null);
  const [ownProfile, setOwnProfile] = useState<any>(null);
  const [ownLoading, setOwnLoading] = useState(false);
  const isOwnProfile = !username;

  useEffect(() => {
    if (!isOwnProfile || !user) return;
    setOwnLoading(true);
    Promise.all([
  supabase.from('profiles').select('display_name, username').eq('id', user.id).maybeSingle(),
  supabase.from('user_stats').select('*').eq('user_id', user.id).maybeSingle(),
]).then(([p, s]) => {
  setOwnProfile(p.data || {});
  
  if (s.data) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    const lastQuest = s.data.last_quest_date ? new Date(s.data.last_quest_date) : null;
    let correctedStreak = s.data.streak_days || 0;
    if (!lastQuest) {
      correctedStreak = 0;
    } else {
      lastQuest.setHours(0, 0, 0, 0);
      if (lastQuest.getTime() !== today.getTime() && lastQuest.getTime() !== yesterday.getTime()) {
        correctedStreak = 0;
      }
    }
    setOwnStats({ ...s.data, streak_days: correctedStreak });
  } else {
    setOwnStats(null);
  }
  
  setOwnLoading(false);
});
  }, [user?.id, isOwnProfile]);

  const [publicCollections, setPublicCollections] = useState<any[]>([]);
  const [publicNotebooks, setPublicNotebooks] = useState<Notebook[]>([]);
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());
  const [collectionNotebooks, setCollectionNotebooks] = useState<Record<string, Notebook[]>>({});
  const [totalNotebooks, setTotalNotebooks] = useState(0);

  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const [followListType, setFollowListType] = useState<"followers" | "following" | null>(null);
  const [followListUsers, setFollowListUsers] = useState<FollowUser[]>([]);
  const [followListLoading, setFollowListLoading] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);

  const targetUserId = isOwnProfile ? user?.id : otherProfile?.id;

  useEffect(() => {
  if (!targetUserId) return;
  
  async function fetchData() {
    const [c, n, nbCount, fr, fg, fchk] = await Promise.all([
      supabase.from('collections').select('*').eq('user_id', targetUserId).eq('is_published', true).order('created_at', { ascending: false }),
      supabase.from('notebooks').select('*').eq('user_id', targetUserId).eq('is_public', true).eq('public_source', 'individual').order('updated_at', { ascending: false }),
      supabase.rpc('count_user_notebooks', { p_user_id: targetUserId }),
      supabase.from('followers').select('*', { count: 'exact', head: true }).eq('following_id', targetUserId),
      supabase.from('followers').select('*', { count: 'exact', head: true }).eq('follower_id', targetUserId),
      !isOwnProfile && user ? supabase.from('followers').select('id').eq('follower_id', user.id).eq('following_id', targetUserId).maybeSingle() : Promise.resolve({ data: null }),
    ]);

    setPublicCollections(c.data || []);
    setPublicNotebooks(n.data || []);
    setTotalNotebooks((nbCount as any)?.data ?? (typeof nbCount === 'number' ? nbCount : 0));
    setFollowersCount(fr.count || 0);
    setFollowingCount(fg.count || 0);
    setIsFollowing(!isOwnProfile && !!(fchk as any)?.data);

    if (c.data?.length) {
      const colIds = c.data.map((col: any) => col.id);
      const { data: links } = await supabase.from('collection_notebooks').select('collection_id, notebook_id').in('collection_id', colIds);
      const allIds = [...new Set((links || []).map((l: any) => l.notebook_id))];
      const { data: nbs } = allIds.length ? await supabase.from('notebooks').select('*').in('id', allIds).eq('is_public', true).order('updated_at', { ascending: false }) : { data: [] as Notebook[] };
      const map: Record<string, Notebook[]> = {};
      colIds.forEach((id: string) => { map[id] = []; });
      (links || []).forEach((l: any) => { const nb = (nbs || []).find((n: any) => n.id === l.notebook_id); if (nb) map[l.collection_id].push(nb); });
      setCollectionNotebooks(map);
    }
  }

  fetchData();
}, [targetUserId]);
  useEffect(() => {
    setPublicCollections([]); setPublicNotebooks([]); setCollectionNotebooks({});
    setExpandedCollections(new Set()); setTotalNotebooks(0);
    setFollowersCount(0); setFollowingCount(0); setIsFollowing(false);
  }, [username]);

  useEffect(() => {
    if (isOwnProfile && ownProfile) {
      setTempName(ownProfile.display_name || '');
      setTempUsername(ownProfile.username || '');
    }
  }, [isOwnProfile, ownProfile]);

  const fetchFollowList = useCallback(async (type: "followers" | "following") => {
    if (!targetUserId) return;
    setFollowListLoading(true); setFollowListType(type);
    try { setFollowListUsers(type === "followers" ? await getFollowers(targetUserId, user?.id) : await getFollowing(targetUserId)); }
    catch { setFollowListUsers([]); }
    finally { setFollowListLoading(false); }
  }, [targetUserId, user?.id]);

  const handleSaveName = async () => {
    if (!user || !isOwnProfile) return; setSaving(true);
    try { const n = tempName.trim() || user.email?.split('@')[0] || 'User'; await supabase.from('profiles').update({ display_name: n }).eq('id', user.id); setEditingName(false); setOwnProfile((p: any) => ({ ...p, display_name: n })); } catch (e) { console.error(e); } finally { setSaving(false); }
  };

  const handleSaveUsername = async () => {
    if (!user || !isOwnProfile) return;
    const u = tempUsername.trim().toLowerCase();
    if (!u) { setUsernameError('Username tidak boleh kosong'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(u)) { setUsernameError('3–20 karakter: huruf kecil, angka, atau _'); return; }
    setSaving(true); setUsernameError('');
    try {
      const { data: ex } = await supabase.from('profiles').select('id').eq('username', u).neq('id', user.id).maybeSingle();
      if (ex) { setUsernameError('Username sudah dipakai'); setSaving(false); return; }
      await supabase.from('profiles').update({ username: u }).eq('id', user.id);
      setEditingUsername(false); setUsernameError(''); setOwnProfile((p: any) => ({ ...p, username: u }));
    } catch { setUsernameError('Gagal menyimpan'); } finally { setSaving(false); }
  };

  const handleFollowChange = (f: boolean) => { setIsFollowing(f); setFollowersCount(p => f ? p + 1 : p - 1); };

  const isLoading = isOwnProfile ? ownLoading : otherLoading;
  if (isOwnProfile && !user) return <MascotMessage mood="think" size={120} title="Masuk untuk melihat profilmu" action={<Button className="h-10 px-5 font-bold" onClick={() => openAuth('Masuk untuk melihat profil dan statistikmu.')}>Masuk / Daftar</Button>}>Profil menampilkan poin, streak, dan koleksi publikmu.</MascotMessage>;
  if (isLoading) return <LoadingCat label="Memuat profil…" />;

  const profileData = isOwnProfile ? ownProfile : otherProfile;
  const statsData = isOwnProfile ? ownStats : otherProfile?.stats;
  if (!profileData) return <MascotMessage mood="oops" title="Pengguna tidak ditemukan" action={<Button variant="outline" className="h-10" onClick={() => navigate(-1)}>Kembali</Button>}>Username ini tidak ada atau sudah berubah.</MascotMessage>;

  const stats = statsData;
  const leagueName = LEAGUE_NAMES[(stats?.current_league || 3) as keyof typeof LEAGUE_NAMES] || 'Silver';
  const leagueColor = LEAGUE_COLORS[stats?.current_league || 3] || LEAGUE_COLORS[3];
  const displayName = isOwnProfile ? (editingName ? tempName : ownProfile?.display_name) : (otherProfile?.full_name || '');
  const displayUsername = isOwnProfile ? (editingUsername ? tempUsername : ownProfile?.username) : (otherProfile?.username || '');
  const hasPublicContent = publicCollections.length > 0 || publicNotebooks.length > 0;

  const daily = stats?.daily_quiz_counts || {};
  const chartData: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    chartData.push({ day: ['Min','Sen','Sel','Rab','Kam','Jum','Sab'][d.getDay()], count: daily[key] || 0 });
  }
  const maxCount = Math.max(...chartData.map(d => d.count), 10);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="pb-4 border-b border-muted/50">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-sky flex items-center justify-center flex-shrink-0"><User className="h-8 w-8 text-primary" /></div>
          <div className="flex-1 min-w-0">
            {isOwnProfile && editingName ? (
              <div className="flex items-center gap-2"><Input value={tempName} onChange={e => setTempName(e.target.value)} className="max-w-xs" autoFocus /><Button size="sm" variant="ghost" onClick={handleSaveName} disabled={saving}><Check className="h-4 w-4 text-success" /></Button><Button size="sm" variant="ghost" onClick={() => { setTempName(ownProfile?.display_name||''); setEditingName(false); }}><X className="h-4 w-4" /></Button></div>
            ) : (
              <div className="flex items-center gap-2"><p className="text-xl font-bold truncate">{displayName}</p>{isOwnProfile && <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setTempName(ownProfile?.display_name||''); setEditingName(true); }}><Edit2 className="h-3 w-3" /></Button>}</div>
            )}
            {isOwnProfile && editingUsername ? (
              <div className="flex items-center gap-2 mt-1"><Input value={tempUsername} onChange={e => setTempUsername(e.target.value)} className="max-w-xs text-sm" autoFocus /><Button size="sm" variant="ghost" onClick={handleSaveUsername} disabled={saving}><Check className="h-4 w-4 text-success" /></Button><Button size="sm" variant="ghost" onClick={() => { setTempUsername(ownProfile?.username||''); setEditingUsername(false); setUsernameError(''); }}><X className="h-4 w-4" /></Button></div>
            ) : (
              <div className="flex items-center gap-2"><p className="text-sm text-muted-foreground">@{displayUsername}</p>{isOwnProfile && <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => { setTempUsername(ownProfile?.username||''); setEditingUsername(true); setUsernameError(''); }}><Edit2 className="h-3 w-3" /></Button>}</div>
            )}
            {usernameError && <p className="text-xs text-destructive mt-1">{usernameError}</p>}
          </div>
          {!isOwnProfile && user && (<div className="flex items-center gap-1"><FollowButton targetUserId={targetUserId!} currentUserId={user.id} initialIsFollowing={isFollowing} onFollowChange={handleFollowChange} /><Button variant="ghost" size="icon-lg" aria-label="Laporkan pengguna" title="Laporkan" onClick={() => setShowReport(true)}><Flag className="h-4 w-4" /></Button></div>)}
        </div>
        <div className="flex gap-6 text-sm mt-3">
          <button onClick={() => fetchFollowList("followers")} className="hover:underline cursor-pointer"><span className="font-semibold">{followersCount}</span><span className="text-muted-foreground ml-1">Pengikut</span></button>
          <button onClick={() => fetchFollowList("following")} className="hover:underline cursor-pointer"><span className="font-semibold">{followingCount}</span><span className="text-muted-foreground ml-1">Mengikuti</span></button>
        </div>
      </div>

      <div className="pt-4 border-b border-muted/50">
        <p className="text-lg font-semibold mb-3">Statistik</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><Star className="h-5 w-5 text-primary mx-auto mb-1" /><p className="text-xl font-bold">{stats?.total_points||0}</p><p className="text-[10px] text-muted-foreground uppercase">Poin</p></div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><BookOpen className="h-5 w-5 text-primary mx-auto mb-1" /><p className="text-xl font-bold">{totalNotebooks}</p><p className="text-[10px] text-muted-foreground uppercase">Catatan</p></div>
          <div className={`bg-card border rounded-xl p-4 text-center shadow-sm ${leagueColor}`}><Medal className="h-5 w-5 mx-auto mb-1" /><p className="text-xl font-bold">{leagueName}</p><p className="text-[10px] text-muted-foreground uppercase">Liga</p></div>
          <div className="bg-card border rounded-xl p-4 text-center shadow-sm"><Flame className="h-5 w-5 text-peach mx-auto mb-1" /><p className="text-xl font-bold">{stats?.streak_days||0}</p><p className="text-[10px] text-muted-foreground uppercase">Streak</p></div>
        </div>
      </div>

      <div className="bg-card border rounded-xl p-4 mt-4 flex items-center justify-between shadow-sm"><div className="flex items-center gap-2"><Gem className="h-5 w-5 text-primary" /><span className="font-medium">Berlian</span></div><span className="text-xl font-bold">{stats?.total_diamonds||0}</span></div>

      <div className="bg-card border rounded-xl p-4 mt-4 shadow-sm">
        <p className="text-sm font-semibold mb-3">Aktivitas quiz (7 hari terakhir)</p>
        <div className="flex items-end gap-2 h-32">
          {chartData.map((d, i) => {
            const hp = maxCount > 0 ? (d.count / maxCount) * 100 : 0;
            return <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end"><div className="w-full bg-primary rounded-t" style={{ height: `${Math.max(hp,6)}%`, minHeight: 4 }} /><span className="text-[10px] text-muted-foreground">{d.day}</span><span className="text-[9px] font-medium">{d.count}</span></div>;
          })}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between mb-3"><h2 className="text-lg font-semibold flex items-center gap-2"><Globe className="h-5 w-5 text-muted-foreground" />Publik</h2>{isOwnProfile && <Button variant="outline" size="sm" onClick={() => navigate('/notes')}>Kelola</Button>}</div>
        {!hasPublicContent ? (
          <div className="bg-card border rounded-xl p-8 text-center text-muted-foreground"><Globe className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>Belum ada konten publik</p></div>
        ) : (
          <div className="space-y-3">
            {publicCollections.map(col => {
              const isExpanded = expandedCollections.has(col.id);
              return (
                <div key={col.id} className="bg-card border rounded-xl overflow-hidden shadow-sm">
                  <button onClick={() => setExpandedCollections(p => { const s = new Set(p); if (s.has(col.id)) s.delete(col.id); else s.add(col.id); return s; })} className="w-full flex items-center justify-between p-4 hover:bg-muted/30 cursor-pointer">
                    <div className="flex items-center gap-3"><Folder className="h-5 w-5 text-warning" /><p className="font-medium truncate">{col.name}</p></div>
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {isExpanded && (
                    <div className="border-t px-4 py-3 space-y-2">
                      {(collectionNotebooks[col.id]||[]).map(nb => (
                        <div key={nb.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/30 cursor-pointer" onClick={() => navigate(`/notebook/${nb.id}`)}>
                          <div><p className="text-sm font-medium truncate">{nb.title}</p><p className="text-xs text-muted-foreground">{nb.mode}</p></div>
                          <Button size="sm" variant="ghost" className="h-8 w-8" aria-label={`Putar ${nb.title}`} onClick={e => { e.stopPropagation(); navigate('/play', { state: { external: { title: nb.title, words: parseAudioBlocks(nb.content) } } }); }}><Play className="h-4 w-4" /></Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {publicCollections.length > 0 && publicNotebooks.length > 0 && <div className="border-t border-muted/50 my-2" />}
            {publicNotebooks.map(nb => (
              <div key={nb.id} className="bg-card border rounded-xl p-4 flex items-center justify-between shadow-sm cursor-pointer hover:bg-muted/30" onClick={() => navigate(`/notebook/${nb.id}`)}>
                <div><p className="font-medium truncate">{nb.title}</p><p className="text-xs text-muted-foreground">{nb.mode} • {new Date(nb.updated_at).toLocaleDateString()}</p></div>
                <Button size="sm" variant="ghost" className="h-8 w-8" aria-label={`Putar ${nb.title}`} onClick={e => { e.stopPropagation(); navigate('/play', { state: { external: { title: nb.title, words: parseAudioBlocks(nb.content) } } }); }}><Play className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <FollowListModal isOpen={followListType !== null} onClose={() => { setFollowListType(null); setFollowListUsers([]); }} title={followListType==="followers"?"Pengikut":"Mengikuti"} users={followListUsers} currentUserId={user?.id} loading={followListLoading} onFollowChange={() => refetchOther()} />
      {!isOwnProfile && <ReportModal isOpen={showReport} onClose={() => setShowReport(false)} targetUserId={targetUserId!} targetUsername={displayUsername} />}
    </div>
  );
}