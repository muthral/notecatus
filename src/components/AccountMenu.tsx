import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileText, LogIn, LogOut, Shield, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { supabase } from '@/lib/supabase';
import { INSTAGRAM_URL, limitsFor } from '@/lib/limits';

interface Props { isOpen: boolean; onClose: () => void; onLogin: () => void; onGoProfile: () => void }

const THEMES: { id: Theme; label: string; bg: string; fg: string }[] = [
  { id: 'light', label: 'Terang', bg: '#F5F2EA', fg: '#30483B' },
  { id: 'dark', label: 'Gelap', bg: '#161B17', fg: '#A9C2AE' },
  { id: 'pink', label: 'Pink', bg: '#FFF4F7', fg: '#D66F93' },
];

export default function AccountMenu({ isOpen, onClose, onLogin, onGoProfile }: Props) {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = useState<{ display_name?: string; username?: string } | null>(null);
  const limits = limitsFor(user?.is_premium);

  useEffect(() => {
    if (!isOpen || !user) return;
    supabase.from('profiles').select('display_name, username').eq('id', user.id).maybeSingle().then(({ data }) => setProfile(data));
  }, [isOpen, user]);

  const name = profile?.display_name || user?.full_name || user?.email?.split('@')[0] || 'Pengguna';
  const handle = profile?.username || (user ? `user_${user.id.slice(0, 8)}` : '');

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader><DialogTitle className="font-heading text-2xl">{user ? name : 'Pengaturan'}</DialogTitle></DialogHeader>
        {user && <p className="-mt-3 text-sm text-muted-foreground">@{handle}</p>}

        {user ? (
          <Button variant="outline" className="h-10 w-full" onClick={onGoProfile}>Lihat profil & statistik</Button>
        ) : (
          <Button className="h-10 w-full gap-2" onClick={onLogin}><LogIn className="h-4 w-4" /> Masuk / Daftar</Button>
        )}

        <div>
          <p className="mb-2 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">TAMPILAN</p>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => setTheme(t.id)} aria-pressed={theme === t.id}
                className={cn('rounded-xl border-2 p-3 text-center text-sm transition', theme === t.id ? 'border-primary' : 'border-border hover:border-primary/40')}
                style={{ background: t.bg, color: t.fg }}>
                <span className="font-heading text-lg">Aa</span>
                <span className="block text-xs">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {user && (
          <div className="rounded-xl bg-secondary p-4 text-sm">
            <p className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">PAKET {user.is_premium ? 'PREMIUM' : 'GRATIS'}</p>
            <p>{limits.notebooks} notebook · {limits.folders} folder</p>
            {!user.is_premium && (
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Perlu lebih? DM @notecatus <ExternalLink className="h-3 w-3" /></a>
            )}
          </div>
        )}

        <div className="space-y-1 border-t pt-3 text-sm">
          <a href="/privacy" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Shield className="h-4 w-4" /> Kebijakan Privasi</a>
          <a href="/terms" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"><FileText className="h-4 w-4" /> Syarat & Ketentuan</a>
          {user && <Link to="/delete-account" onClick={onClose} className="flex items-center gap-2 rounded-lg px-2 py-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /> Hapus akun</Link>}
        </div>

        {user && <Button variant="outline" className="h-10 w-full gap-2" onClick={() => { onClose(); signOut(); }}><LogOut className="h-4 w-4" /> Keluar</Button>}
      </DialogContent>
    </Dialog>
  );
}
