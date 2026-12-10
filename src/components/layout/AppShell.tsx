import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Compass, LogIn, Settings, Trophy, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/brand/Logo';
import { useAuth } from '@/hooks/useAuth';
import AccountMenu from '@/components/AccountMenu';
import AuthModal from '@/components/AuthModal';
import PremiumModal from '@/components/premium/PremiumModal';
import { usePremiumModal } from '@/contexts/PremiumContext';

type NavItem = { to: string; label: string; icon: typeof BookOpen };
const GROUPS: { label: string; items: NavItem[] }[] = [
  { label: 'WORKSPACE', items: [{ to: '/notes', label: 'Notebook', icon: BookOpen }] },
  { label: 'BELAJAR', items: [{ to: '/quest', label: 'Quest', icon: Compass }, { to: '/leaderboard', label: 'Liga', icon: Trophy }, { to: '/profile', label: 'Statistik', icon: UserRound }] },
];

const CRUMB: Record<string, string> = { '/notes': 'NOTEBOOK', '/quest': 'QUEST', '/leaderboard': 'LIGA', '/profile': 'STATISTIK' };

export default function AppShell() {
  const { user, openAuth, authRequest, closeAuth } = useAuth();
  const { open: premiumOpen, closePremium } = usePremiumModal();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  // Liga & Statistik butuh akun: tamu diarahkan login alih-alih halaman kosong.
  const guard = (to: string) => (e: React.MouseEvent) => {
    if ((to === '/leaderboard' || to === '/profile') && !user) {
      e.preventDefault();
      openAuth(to === '/leaderboard' ? 'Masuk dulu untuk ikut liga mingguan dan melihat peringkatmu.' : 'Masuk untuk melihat statistikmu.');
    }
  };

  const crumb = CRUMB[pathname] ?? (pathname.startsWith('/notes') ? 'NOTEBOOK' : pathname.startsWith('/quiz') ? 'QUIZ' : '');
  const name = user?.full_name || user?.email?.split('@')[0] || 'Tamu';
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="flex min-h-dvh">
      {/* SIDEBAR */}
      <aside className="fixed inset-y-0 hidden w-60 shrink-0 flex-col border-r bg-sidebar p-6 md:flex">
        <Link to="/" aria-label="Beranda notecatus" className="mb-12"><Logo /></Link>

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

        <div className="mt-auto">
          <button onClick={() => setMenuOpen(true)} className="mb-5 flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground"><Settings className="h-[18px] w-[18px]" /> Pengaturan</button>
          <button onClick={() => (user ? setMenuOpen(true) : openAuth())} className="flex w-full items-center gap-3 border-t pt-5 text-left">
            {user?.avatar_url ? <img src={user.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground">{user ? initial : <LogIn className="h-4 w-4" />}</span>}
            <span className="min-w-0"><span className="block truncate text-sm font-medium">{user ? name : 'Masuk / Daftar'}</span><span className="block text-xs text-muted-foreground">{user ? (user.is_premium ? 'Premium' : 'Akun gratis') : 'Simpan notebook-mu'}</span></span>
          </button>
        </div>
      </aside>

      {/* KONTEN */}
      <div className="min-w-0 flex-1 md:ml-60">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b bg-background/90 px-5 backdrop-blur md:px-10">
          <Link to="/" className="md:hidden" aria-label="Beranda"><Logo textClassName="text-lg" /></Link>
          <div className="hidden text-xs tracking-wide text-muted-foreground md:block">WORKSPACE-KU{crumb && ` / ${crumb}`}</div>
          <div className="flex items-center gap-3">
            {!user && <button onClick={() => openAuth()} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground md:hidden">Masuk</button>}
            <button onClick={() => setMenuOpen(true)} aria-label="Akun & pengaturan" className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground">{user ? initial : <Settings className="h-4 w-4" />}</button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 md:px-10 md:pb-12 md:pt-10">
          <Outlet />
        </main>
      </div>

      {/* NAV BAWAH (ponsel) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur md:hidden pb-safe" aria-label="Menu utama">
        <ul className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-2">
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
      <AuthModal isOpen={authRequest.open} onClose={closeAuth} message={authRequest.message} />
      <PremiumModal isOpen={premiumOpen} onClose={closePremium} />
    </div>
  );
}
