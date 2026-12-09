import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, LogIn, LogOut, Moon, Shield, FileText, Trash2, Sun, UserRound, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import { supabase } from '@/lib/supabase';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { Mascot } from '@/components/brand/Mascot';

interface Props { isOpen: boolean; onClose: () => void; onLogin: () => void; onGoProfile: () => void }

export default function AccountMenu({ isOpen, onClose, onLogin, onGoProfile }: Props) {
  const { user, signOut } = useAuth();
  const { darkMode, setDarkMode } = useDarkMode();
  const { openPremium } = usePremiumModal();
  const [profile, setProfile] = useState<{ display_name?: string; username?: string } | null>(null);

  useEffect(() => {
    if (!isOpen || !user) return;
    supabase.from('profiles').select('display_name, username').eq('id', user.id).maybeSingle()
      .then(({ data }) => setProfile(data));
  }, [isOpen, user]);

  const name = profile?.display_name || user?.full_name || user?.email?.split('@')[0] || 'Pengguna';
  const handle = profile?.username || (user ? `user_${user.id.slice(0, 8)}` : '');

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader className="sr-only"><DialogTitle>Akun</DialogTitle></DialogHeader>

        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky">
            {user ? (user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-7 w-7 text-primary" />) : <Mascot size={44} />}
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-extrabold">{user ? name : 'Tamu'}</p>
            <p className="truncate text-sm text-muted-foreground">{user ? `@${handle}` : 'Masuk untuk menyimpan catatanmu'}</p>
          </div>
        </div>

        {user ? (
          <Button variant="outline" className="h-10 w-full" onClick={onGoProfile}><UserRound className="h-4 w-4" /> Lihat profil</Button>
        ) : (
          <Button className="h-10 w-full" onClick={onLogin}><LogIn className="h-4 w-4" /> Masuk / Daftar</Button>
        )}

        <div className="flex items-center justify-between rounded-xl bg-muted px-3 py-2.5">
          <span className="text-sm text-muted-foreground">Langganan</span>
          {user?.is_premium ? (
            <span className="flex items-center gap-1 text-sm font-bold"><Crown className="h-4 w-4 text-warning" /> Premium</span>
          ) : (
            <button onClick={() => { onClose(); openPremium(); }} className="flex items-center gap-1 text-sm font-bold text-primary hover:underline">
              <Sparkles className="h-4 w-4" /> Gratis · Upgrade
            </button>
          )}
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Tampilan</p>
          <div className="grid grid-cols-2 gap-2">
            {([[false, Sun, 'Terang'], [true, Moon, 'Gelap']] as const).map(([val, Icon, label]) => (
              <button key={label} onClick={() => setDarkMode(val)}
                className={cn('flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition-colors',
                  darkMode === val ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-muted')}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1 border-t pt-3 text-sm">
          <a href="/privacy" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Shield className="h-4 w-4" /> Kebijakan Privasi</a>
          <a href="/terms" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"><FileText className="h-4 w-4" /> Syarat & Ketentuan</a>
          <Link to="/delete-account" onClick={onClose} className="flex items-center gap-2 rounded-lg px-2 py-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /> Hapus akun</Link>
        </div>

        {user && (
          <Button variant="outline" className="h-10 w-full text-destructive" onClick={() => { onClose(); signOut(); }}>
            <LogOut className="h-4 w-4" /> Keluar
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
