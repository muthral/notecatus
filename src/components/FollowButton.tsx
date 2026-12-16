import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useFollow } from '@/hooks/useFollow';
import { useAuth } from '@/hooks/useAuth';
import { UserPlus, UserCheck } from 'lucide-react';
import { useT } from '@/i18n';

interface FollowButtonProps {
  targetUserId: string;
  currentUserId: string | undefined;
  initialIsFollowing?: boolean;
  onFollowChange?: (isFollowing: boolean) => void;
}

export default function FollowButton({ targetUserId, currentUserId, initialIsFollowing = false, onFollowChange }: FollowButtonProps) {
  const t = useT();
  const { openAuth } = useAuth();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);
  const { follow, unfollow } = useFollow(currentUserId);

  useEffect(() => { setIsFollowing(initialIsFollowing); }, [initialIsFollowing]);

  const toggle = async () => {
    if (!currentUserId) { openAuth(t('Sign in to follow people.')); return; }
    if (currentUserId === targetUserId) return;
    setLoading(true);
    try {
      const result: any = isFollowing ? await unfollow(targetUserId) : await follow(targetUserId);
      if (!result?.error) { setIsFollowing(!isFollowing); onFollowChange?.(!isFollowing); }
    } finally { setLoading(false); }
  };

  return (
    <Button variant={isFollowing ? 'outline' : 'default'} className="h-9 gap-1.5 px-4" onClick={toggle} disabled={loading}>
      {isFollowing ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
      {isFollowing ? t('Following') : t('Follow')}
    </Button>
  );
}
