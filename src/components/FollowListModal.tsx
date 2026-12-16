import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Check } from 'lucide-react';
import Avatar from '@/components/common/Avatar';
import { followUser, unfollowUser } from '@/services/follow';
import type { FollowUser } from '@/services/follow';
import { useT } from '@/i18n';

interface Props {
  isOpen: boolean; onClose: () => void; title: string; users: FollowUser[];
  currentUserId?: string; loading?: boolean; onFollowChange?: () => void;
}

export default function FollowListModal({ isOpen, onClose, title, users, currentUserId, loading = false, onFollowChange }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});

  const toggle = async (targetId: string, currently: boolean) => {
    if (!currentUserId) return;
    setLoadingMap((p) => ({ ...p, [targetId]: true }));
    try {
      if (currently) await unfollowUser(targetId); else await followUser(targetId);
      setFollowingMap((p) => ({ ...p, [targetId]: !currently }));
      onFollowChange?.();
    } catch (err) { console.error(err); } finally { setLoadingMap((p) => ({ ...p, [targetId]: false })); }
  };
  const isFollowing = (u: FollowUser) => (u.id === currentUserId ? false : followingMap[u.id] ?? u.is_following ?? false);

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader><DialogTitle className="font-heading text-xl">{title}</DialogTitle></DialogHeader>
        {loading ? (
          <div className="space-y-3 py-4">{[1, 2, 3, 4].map((i) => <div key={i} className="flex animate-pulse items-center gap-3"><div className="h-10 w-10 rounded-full bg-muted" /><div className="h-4 w-28 rounded bg-muted" /></div>)}</div>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{t('No users yet')}</p>
        ) : (
          <div className="divide-y">
            {users.map((u) => {
              const following = isFollowing(u);
              return (
                <div key={u.id} className="flex items-center justify-between py-3">
                  <button onClick={() => { onClose(); navigate(`/u/${u.username}`); }} className="flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-80">
                    <Avatar url={u.avatar_url} seed={u.id} name={u.display_name} size={40} />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{u.display_name}</span><span className="block truncate text-xs text-muted-foreground">@{u.username}</span></span>
                  </button>
                  {currentUserId && currentUserId !== u.id && (
                    <button onClick={() => toggle(u.id, following)} disabled={loadingMap[u.id]} aria-label={following ? t('Unfollow') : t('Follow')}
                      className={following ? 'flex h-8 w-8 items-center justify-center rounded-full text-success hover:bg-muted' : 'flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground hover:opacity-80'}>
                      {loadingMap[u.id] ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" /> : following ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
