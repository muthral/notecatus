import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Check } from 'lucide-react';
import { followUser, unfollowUser } from '@/services/follow';
import type { FollowUser } from '@/services/follow';

interface FollowListModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  users: FollowUser[];
  currentUserId?: string;
  loading?: boolean;
  onFollowChange?: () => void;
}

export default function FollowListModal({
  isOpen,
  onClose,
  title,
  users,
  currentUserId,
  loading = false,
  onFollowChange,
}: FollowListModalProps) {
  const navigate = useNavigate();
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});

  const handleToggleFollow = async (targetId: string, currentlyFollowing: boolean) => {
    if (!currentUserId) return;

    setLoadingMap(prev => ({ ...prev, [targetId]: true }));

    try {
      if (currentlyFollowing) {
        await unfollowUser(targetId);
        setFollowingMap(prev => ({ ...prev, [targetId]: false }));
      } else {
        await followUser(targetId);
        setFollowingMap(prev => ({ ...prev, [targetId]: true }));
      }
      onFollowChange?.();
    } catch (err) {
      console.error('Failed to toggle follow:', err);
    } finally {
      setLoadingMap(prev => ({ ...prev, [targetId]: false }));
    }
  };

  const isFollowing = (user: FollowUser): boolean => {
    if (user.id === currentUserId) return false;
    if (followingMap[user.id] !== undefined) return followingMap[user.id];
    return user.is_following ?? false;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 bg-muted rounded" />
                  <div className="h-3 w-16 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-sm">
            Belum ada pengguna
          </p>
        ) : (
          <div className="divide-y">
            {users.map((u) => {
              const following = isFollowing(u);
              const isLoading = loadingMap[u.id] ?? false;

              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between py-3"
                >
                  <button
                    onClick={() => {
                      onClose();
                      navigate(`/u/${u.username}`);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 hover:opacity-80 transition-opacity text-left cursor-pointer"
                  >
                    <div className="h-10 w-10 rounded-full bg-sky flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-primary">
                        {u.display_name?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">
                        {u.display_name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        @{u.username}
                      </p>
                    </div>
                  </button>

                  {/* Tombol +/- hanya jika bukan diri sendiri */}
                  {currentUserId && currentUserId !== u.id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFollow(u.id, following);
                      }}
                      disabled={isLoading}
                      className={
                        following
                          ? 'w-8 h-8 flex items-center justify-center rounded-full text-success cursor-default'
                          : 'w-8 h-8 flex items-center justify-center rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-colors cursor-pointer'
                      }
                    >
                      {isLoading ? (
                        <span className="h-4 w-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                      ) : following ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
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