import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Headphones, Compass, Trophy, Moon, Sun, LogIn, User as UserIcon, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import AccountMenu from '@/components/AccountMenu';
import AuthModal from '@/components/AuthModal';
import PremiumModal from '@/components/premium/PremiumModal';
import { usePremiumModal } from '@/contexts/PremiumContext';

const TABS = [
  { to: '/notes', label: 'Catatan', icon: BookOpen, hint: 'Tulis kosakata' },
  { to: '/play', label: 'Putar', icon: Headphones, hint: 'Dengarkan berulang' },
  { to: '/quest', label: 'Quest', icon: Compass, hint: 'Tantangan harian' },
  { to: '/leaderboard', label: 'Liga', icon: Trophy, hint: 'Peringkat mingguan' },
] as const;

export default function AppShell() {
  const { user, openAuth, authRequest, closeAuth } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const { open: premiumOpen, closePremium } = usePremiumModal();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Scroll ke atas saat pindah halaman
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  // Halaman Liga butuh akun: arahkan tamu ke login alih-alih halaman kosong.
  const guard = (to: string) => (e: React.MouseEvent) => {
    if (to === '/leaderboard' && !user) {
      e.preventDefault();
      openAuth('Masuk dulu untuk ikut liga mingguan dan melihat peringkatmu.');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
          <Link to="/" aria-label="Beranda Vokaloop" className="shrink-0"><Logo /></Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Menu utama">
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={guard(to)}
                className={({ isActive }) =>
                  cn('flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                    isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')
                }
              >
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            {user?.is_premium && (
              <span className="hidden items-center gap-1 rounded-full bg-warning/20 px-2.5 py-1 text-xs font-bold sm:inline-flex">
                <Crown className="h-3.5 w-3.5 text-warning" /> Premium
              </span>
            )}
            <Button variant="ghost" size="icon-lg" onClick={toggleDarkMode} aria-label={darkMode ? 'Mode terang' : 'Mode gelap'}>
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            {user ? (
              <Button variant="outline" size="icon-lg" className="rounded-full" onClick={() => setMenuOpen(true)} aria-label="Akun">
                {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-7 w-7 rounded-full object-cover" /> : <UserIcon className="h-5 w-5" />}
              </Button>
            ) : (
              <>
                <Button size="lg" className="hidden gap-1.5 px-4 sm:inline-flex" onClick={() => openAuth()}>
                  <LogIn className="h-4 w-4" /> Masuk
                </Button>
                <Button variant="outline" size="icon-lg" className="sm:hidden" onClick={() => setMenuOpen(true)} aria-label="Menu"><UserIcon className="h-5 w-5" /></Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pt-8 md:pb-12">
        <Outlet />
      </main>

      {/* Tab bawah (ponsel) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur-md md:hidden pb-safe" aria-label="Menu utama">
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {TABS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={guard(to)}
                className={({ isActive }) =>
                  cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold transition-colors', isActive ? 'text-primary' : 'text-muted-foreground')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('flex h-8 w-14 items-center justify-center rounded-full transition-colors', isActive && 'bg-accent')}>
                      <Icon className="h-5 w-5" />
                    </span>
                    {label}
                  </>
                )}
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
