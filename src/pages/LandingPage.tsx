import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/Logo';
import { SoundWave } from '@/components/brand/Illustrations';
import LanguageSwitch from '@/components/common/LanguageSwitch';
import { useAuth } from '@/hooks/useAuth';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

const THEMES: { id: Theme; label: string; dot: string }[] = [
  { id: 'light', label: 'Light', dot: '#30483B' },
  { id: 'dark', label: 'Dark', dot: '#2A2A2F' },
  { id: 'pink', label: 'Pink', dot: '#DB8A94' },
];

export default function LandingPage() {
  const t = useT();
  const [params] = useSearchParams();
  const { user, openAuth } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  // Tautan lama: /?share=ID dan /?folder=ID
  const share = params.get('share');
  const folder = params.get('folder');
  if (share) return <Navigate to={`/s/${share}`} replace />;
  if (folder) return <Navigate to={`/folder/${folder}`} replace />;

  const steps = [
    ['01', t('Write'), t('Add words to a notebook. Translations are optional.')],
    ['02', t('Listen'), t('Play audio on repeat. Adjust speed, pause, and timer.')],
    ['03', t('Quiz'), t('Fill in the missing words and earn points.')],
  ];

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-3 px-5 md:px-10">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-0.5 rounded-lg border bg-card p-0.5 md:flex" role="radiogroup" aria-label={t('Theme')}>
            {THEMES.map((th) => (
              <button key={th.id} role="radio" aria-checked={theme === th.id} onClick={() => setTheme(th.id)}
                className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition', theme === th.id ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}>
                <span className="h-2.5 w-2.5 rounded-full border" style={{ background: th.dot }} /> {t(th.label)}
              </button>
            ))}
          </div>
          <LanguageSwitch />
          {user ? <Button className="h-10 px-4" onClick={() => navigate('/notes')}>{t('Open notebooks')}</Button>
            : <Button variant="outline" className="h-10 px-4" onClick={() => openAuth()}>{t('Sign in')}</Button>}
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-2 md:px-10 md:pb-28 md:pt-16">
        <div className="vk-rise">
          <h1 className="font-heading text-5xl leading-[1.05] tracking-tight text-balance md:text-6xl">{t('Your personal vocabulary notebook.')}</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">{t('Write words, listen to them on repeat, and test yourself with quizzes.')}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 gap-2 px-7 text-sm font-semibold" onClick={() => navigate('/notes')}>{t('Get started')} <ArrowRight className="h-4 w-4" /></Button>
            {!user && <Button variant="outline" className="h-12 px-7 text-sm" onClick={() => openAuth(t('Create an account to save your notebooks to the cloud.'), 'register')}>{t('Create free account')}</Button>}
          </div>
          <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-success" /> {t('No account needed to try it. Sign in when you want to save.')}</p>
        </div>

        <div className="art vk-rise relative flex min-h-[380px] items-center justify-center rounded-3xl p-6 sm:p-10" style={{ animationDelay: '.1s' }} aria-hidden>
          <div className="w-full max-w-sm rounded-2xl border bg-card/95 p-6 shadow-soft backdrop-blur">
            <p className="mb-1 text-[9px] tracking-widest text-muted-foreground">{t('GERMAN').toUpperCase()} → {t('INDONESIAN')}</p>
            <p className="mb-4 font-heading text-2xl">German basics</p>
            <div className="paper rounded-xl border px-4">
              {[['Haus', 'rumah'], ['Buch', 'buku'], ['Wasser', 'air'], ['Freund', 'teman']].map(([a, b], i) => (
                <div key={a} className="flex h-8 items-center gap-2 text-sm">
                  <span className="rounded-md border border-primary/20 bg-accent px-2 py-0.5 text-accent-foreground">{a}</span>
                  <span className="rounded-md border bg-sand px-2 py-0.5">{b}</span>
                  {i === 1 && <SoundWave className="ml-auto" />}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground"><span className="font-semibold">{t('Play audio')}</span><span className="text-xs opacity-70">1x · 2s</span></div>
          </div>
        </div>
      </section>

      <section className="border-y bg-card/60">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 md:grid-cols-3 md:px-10">
          {steps.map(([n, title, text]) => (
            <article key={n}>
              <p className="font-heading text-4xl text-muted-foreground/60">{n}</p>
              <h3 className="mt-3 font-heading text-2xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 md:px-10">
        <div className="grid gap-8 rounded-2xl bg-tint2 p-8 md:grid-cols-2 md:p-10">
          <h2 className="font-heading text-3xl">{t('Try it without an account')}</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t('Write one notebook and play its audio')}</li>
            <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t('Practice with quizzes')}</li>
            <li className="flex gap-3"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /> {t('Cloud saving, folders, quests, and leaderboard require an account')}</li>
          </ul>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        <div className="flex flex-wrap justify-center gap-5"><a href="/privacy" className="hover:text-foreground">{t('Privacy')}</a><a href="/terms" className="hover:text-foreground">{t('Terms')}</a><Link to="/delete-account" className="hover:text-foreground">{t('Delete account')}</Link><a href="https://instagram.com/notecatus" target="_blank" rel="noreferrer" className="hover:text-foreground">Instagram</a></div>
        <p className="mt-3">© {new Date().getFullYear()} notecatus.</p>
      </footer>
    </div>
  );
}
