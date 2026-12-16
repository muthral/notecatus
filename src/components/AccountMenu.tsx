import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileText, LogIn, LogOut, Shield, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import Avatar from '@/components/common/Avatar';
import LanguageSwitch from '@/components/common/LanguageSwitch';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { supabase } from '@/lib/supabase';
import { INSTAGRAM_URL, limitsFor } from '@/lib/limits';
import { useT } from '@/i18n';

interface Props { isOpen: boolean; onClose: () => void; onLogin: () => void; onGoProfile: () => void }

const THEMES: { id: Theme; label: string; bg: string; fg: string }[] = [
  { id: 'light', label: 'Light', bg: '#F6F3EC', fg: '#30483B' },
  { id: 'dark', label: 'Dark', bg: '#121214', fg: '#ECECEE' },
  { id: 'pink', label: 'Pink', bg: '#FBF4F3', fg: '#DB8A94' },
];

export default function AccountMenu({ isOpen, onClose, onLogin, onGoProfile }: Props) {
  const t = useT();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const [username, setUsername] = useState('');
  const limits = limitsFor(user?.is_premium);

  useEffect(() => {
    if (!isOpen || !user) return;
    supabase.from('profiles').select('username').eq('id', user.id).maybeSingle().then(({ data }) => setUsername(data?.username ?? ''));
  }, [isOpen, user]);

  const name = user?.full_name || user?.email?.split('@')[0] || '';

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader><DialogTitle className="sr-only">{t('Settings')}</DialogTitle></DialogHeader>

        {user ? (
          <div className="flex items-center gap-3">
            <Avatar url={user.avatar_url} seed={user.id} name={name} size={48} />
            <div className="min-w-0"><p className="truncate font-heading text-xl">{name}</p>{username && <p className="truncate text-sm text-muted-foreground">@{username}</p>}</div>
          </div>
        ) : <h2 className="font-heading text-2xl">{t('Settings')}</h2>}

        {user ? <Button variant="outline" className="h-10 w-full" onClick={onGoProfile}>{t('View profile')}</Button>
          : <Button className="h-10 w-full gap-2" onClick={onLogin}><LogIn className="h-4 w-4" /> {t('Sign in')}</Button>}

        <div>
          <p className="mb-2 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{t('APPEARANCE')}</p>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((th) => (
              <button key={th.id} onClick={() => setTheme(th.id)} aria-pressed={theme === th.id}
                className={cn('rounded-xl border-2 p-3 text-center transition', theme === th.id ? 'border-primary' : 'border-border hover:border-primary/40')} style={{ background: th.bg, color: th.fg }}>
                <span className="font-heading text-lg">Aa</span><span className="block text-xs">{t(th.label)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between"><p className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{t('LANGUAGE')}</p><LanguageSwitch /></div>

        {user && (
          <div className="rounded-xl bg-secondary p-4 text-sm">
            <p className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{user.is_premium ? t('PREMIUM PLAN') : t('FREE PLAN')}</p>
            <p>{t('{n} notebooks', { n: limits.notebooks })} · {t('{n} folders', { n: limits.folders })}</p>
            {!user.is_premium && <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">{t('Need more? Message @notecatus')} <ExternalLink className="h-3 w-3" /></a>}
          </div>
        )}

        <div className="space-y-1 border-t pt-3 text-sm">
          <a href="/privacy" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Shield className="h-4 w-4" /> {t('Privacy policy')}</a>
          <a href="/terms" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"><FileText className="h-4 w-4" /> {t('Terms of service')}</a>
          {user && <Link to="/delete-account" onClick={onClose} className="flex items-center gap-2 rounded-lg px-2 py-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /> {t('Delete account')}</Link>}
        </div>
        {user && <Button variant="outline" className="h-10 w-full gap-2" onClick={() => { onClose(); signOut(); }}><LogOut className="h-4 w-4" /> {t('Sign out')}</Button>}
      </DialogContent>
    </Dialog>
  );
}
