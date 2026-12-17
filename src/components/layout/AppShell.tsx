import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Compass, LogIn, ScanLine, Settings, Trophy, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/brand/Logo';
import Avatar from '@/components/common/Avatar';
import LanguageSwitch from '@/components/common/LanguageSwitch';
import AccountMenu from '@/components/AccountMenu';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/i18n';

type NavItem = { to: string; label: string; icon: typeof BookOpen };

export default function AppShell() {
  const t = useT();
  const { user, openAuth } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  const GROUPS: { label: string; items: NavItem[] }[] = [
    { label: t('MAIN'), items: [{ to: '/notes', label: t('Notebooks'), icon: BookOpen }, { to: '/scan', label: t('Scan'), icon: ScanLine }] },
    { label: t('LEARN'), items: [
      { to: '/quest', label: t('Quests'), icon: Compass },
      { to: '/leaderboard', label: t('Leaderboard'), icon: Trophy },
      { to: '/profile', label: t('Profile'), icon: UserRound },
    ] },
  ];

  const CRUMB: Record<string, string> = { '/notes': t('Notebooks'), '/notebooks': t('All notebooks'), '/scan': t('Scan a book page'), '/quest': t('Quests'), '/leaderboard': t('Leaderboard'), '/profile': t('Profile') };
  const crumb = CRUMB[pathname] ?? (pathname.startsWith('/notes') ? t('Notebooks') : pathname.startsWith('/quiz') ? t('Quiz') : pathname.startsWith('/u/') ? t('Profile') : '');

  // Leaderboard & Profile butuh akun: tamu diarahkan login alih-alih halaman kosong.
  const guard = (to: string) => (e: React.MouseEvent) => {
    if ((to === '/leaderboard' || to === '/profile') && !user) {
      e.preventDefault();
      openAuth(to === '/leaderboard' ? t('Sign in to join the weekly league.') : t('Sign in to view your profile.'));
    }
  };

  const name = user?.full_name || user?.email?.split('@')[0] || '';

  return (
    <div className="flex min-h-dvh">
      <aside className="fixed inset-y-0 hidden w-60 shrink-0 flex-col border-r bg-sidebar p-6 md:flex">
        <Link to="/" aria-label="notecatus" className="mb-12"><Logo /></Link>
        {GROUPS.map((g) => (
          <div key={g.label} className="mb-9">
            <p className="mb-4 text-[10px] font-semibold tracking-[0.18em] text-muted-foreground">{g.label}</p>
            {g.items.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} onClick={guard(to)}
                className={({ isActive }) => cn('mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition',
                  isActive ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground hover:bg-muted')}>
                <Icon className="h-[18px] w-[18px]" /> {label}
              </NavLink>
            ))}
          </div>
        ))}
        <div className="mt-auto space-y-4">
          <LanguageSwitch />
          <button onClick={() => setMenuOpen(true)} className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground"><Settings className="h-[18px] w-[18px]" /> {t('Settings')}</button>
          <button onClick={() => (user ? setMenuOpen(true) : openAuth())} className="flex w-full items-center gap-3 border-t pt-5 text-left">
            {user ? <Avatar url={user.avatar_url} seed={user.id} name={name} size={36} /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-foreground"><LogIn className="h-4 w-4" /></span>}
            <span className="min-w-0"><span className="block truncate text-sm font-medium">{user ? name : t('Sign in')}</span><span className="block text-xs text-muted-foreground">{user ? (user.is_premium ? t('Premium') : t('Free plan')) : t('Save your notebooks')}</span></span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 md:ml-60">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-5 md:px-10">
          <Link to="/" className="min-w-0 md:hidden" aria-label="notecatus"><Logo textClassName="text-lg" hideTextOnTiny /></Link>
          <div className="hidden text-xs tracking-wide text-muted-foreground md:block">{crumb.toUpperCase()}</div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <LanguageSwitch className="md:hidden" />
            {!user && <button onClick={() => openAuth()} className="whitespace-nowrap rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground sm:px-4 md:hidden">{t('Sign in')}</button>}
            <button onClick={() => setMenuOpen(true)} aria-label={t('Settings')} className="flex h-9 w-9 items-center justify-center rounded-full">
              {user ? <Avatar url={user.avatar_url} seed={user.id} name={name} size={36} /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-foreground"><Settings className="h-4 w-4" /></span>}
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 md:px-10 md:pb-12 md:pt-10"><Outlet /></main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur md:hidden pb-safe" aria-label="Main">
        <ul className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-2">
          {GROUPS.flatMap((g) => g.items).map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink to={to} onClick={guard(to)} className={({ isActive }) => cn('flex flex-col items-center gap-1 py-1.5 text-[10px]', isActive ? 'font-semibold text-primary' : 'text-muted-foreground')}>
                <Icon className="h-5 w-5" /> {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <AccountMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} onLogin={() => { setMenuOpen(false); openAuth(); }} onGoProfile={() => { setMenuOpen(false); navigate('/profile'); }} />
    </div>
  );
}
