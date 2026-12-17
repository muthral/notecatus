import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Lock, Volume2, X, Settings2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/Logo';
import { SoundWave } from '@/components/brand/Illustrations';
import LanguageSwitch from '@/components/common/LanguageSwitch';
import { languageName } from '@/components/editor/LangSelect';
import { useAuth } from '@/hooks/useAuth';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { useT, useLang } from '@/i18n';
import { cn } from '@/lib/utils';

const THEMES: { id: Theme; label: string; dot: string }[] = [
  { id: 'light', label: 'Light', dot: '#30483B' },
  { id: 'dark', label: 'Dark', dot: '#2A2A2F' },
  { id: 'pink', label: 'Pink', dot: '#DB8A94' },
];

/* Ilustrasi fitur: meniru tampilan asli aplikasi (statis). */
const Block = ({ children, kind = 'word' }: { children: React.ReactNode; kind?: 'word' | 'translation' }) => (
  <span className={cn('mx-0.5 inline-flex h-[26px] items-center gap-1 rounded-md border px-2 text-sm', kind === 'word' ? 'border-primary/20 bg-accent text-accent-foreground' : 'bg-sand')}>
    {children}<Volume2 className="h-3 w-3 opacity-60" />
  </span>
);

function ScanIllustration({ t }: { t: ReturnType<typeof useT> }) {
  return (
    <div className="relative mx-auto w-full max-w-[260px]">
      <div className="absolute inset-x-4 top-3 h-full rounded-2xl border bg-card/70" />
      <div className="relative -rotate-2 rounded-2xl border bg-card p-6 text-center shadow-soft">
        <span className="absolute right-4 top-4 rotate-12 rounded-md border-2 border-success px-2 py-0.5 text-xs font-bold tracking-wider text-success">{t('SAVE')}</span>
        <p className="text-[10px] tracking-widest text-muted-foreground">12 / 48</p>
        <p className="mt-6 font-heading text-4xl">wanderlust</p>
        <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">“…a sudden wanderlust took hold of him…”</p>
        <div className="mt-6 flex items-center justify-center gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border bg-background"><X className="h-5 w-5 text-destructive" /></span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success text-white"><Check className="h-5 w-5" /></span>
        </div>
      </div>
    </div>
  );
}

function TimerIllustration({ t }: { t: ReturnType<typeof useT> }) {
  return (
    <div className="w-full max-w-sm rounded-2xl border bg-card/95 shadow-soft">
      <div className="flex items-center gap-2 p-3">
        <span className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"><Play className="h-4 w-4" /> {t('Play audio')}</span>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground"><Settings2 className="h-5 w-5" /></span>
        <span className="ml-auto flex items-center gap-2 text-sm"><SoundWave /> <b>Wasser</b></span>
      </div>
      <div className="space-y-3 border-t p-4">
        <p className="text-[10px] font-semibold tracking-widest text-muted-foreground">{t('STOP TIMER')}</p>
        <div className="flex flex-wrap gap-1.5">
          {[t('Off'), ...[2, 5, 15, 30, 45].map((n) => t('{n} min', { n }))].map((l, i) => (
            <span key={l} className={cn('rounded-lg border px-2.5 py-1.5 text-sm', i === 3 ? 'border-primary bg-accent font-semibold text-accent-foreground' : '')}>{l}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function TranslateIllustration({ t }: { t: ReturnType<typeof useT> }) {
  const rows: [string, string][] = [['Haus', t('house')], ['Buch', t('book')], ['Wasser', t('water')], ['Freund', t('friend')]];
  return (
    <div className="w-full max-w-sm rounded-2xl border bg-card/95 p-5 shadow-soft">
      <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold tracking-widest text-muted-foreground"><span className="rounded-md border px-2 py-1">{t('Add translations').toUpperCase()}</span></div>
      <div className="paper rounded-xl border px-4">
        {rows.map(([a, b], i) => (
          <div key={a} className="flex h-8 items-center">
            <Block>{a}</Block><Block kind="translation">{b}{i === 1 && <span className="ml-0.5 h-3.5 w-px animate-pulse bg-foreground" />}</Block>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LandingPage() {
  const t = useT();
  const { lang } = useLang();
  const [params] = useSearchParams();
  const { user, openAuth } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  // Tautan lama: /?share=ID dan /?folder=ID
  const share = params.get('share');
  const folder = params.get('folder');
  if (share) return <Navigate to={`/s/${share}`} replace />;
  if (folder) return <Navigate to={`/folder/${folder}`} replace />;

  const target = lang === 'id' ? 'id-ID' : 'en-US';
  const label = `${languageName('de-DE', lang)} → ${languageName(target, lang)}`.toUpperCase();
  const demo: [string, string][] = [['Haus', t('house')], ['Buch', t('book')], ['Wasser', t('water')], ['Freund', t('friend')]];

  const features = [
    { key: 'scan', title: t('Scan book pages'), text: t('Take a photo or pick one from your gallery. The words are detected for you. Swipe right on the ones you want to keep.'), art: <ScanIllustration t={t} />, pos: '20% 30%' },
    { key: 'timer', title: t('Audio with a timer'), text: t('Play your words on repeat and set it to stop after 2 to 45 minutes. Speed and pause between words are adjustable.'), art: <TimerIllustration t={t} />, pos: '70% 60%' },
    { key: 'translate', title: t('Automatic translation'), text: t('Add translations to every word in one click. Each translation stays editable, and existing ones are never overwritten.'), art: <TranslateIllustration t={t} />, pos: '40% 80%' },
  ];

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-5 md:px-10">
        <Link to="/" aria-label="notecatus" className="min-w-0"><Logo hideTextOnTiny /></Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-0.5 rounded-lg border bg-card p-0.5 md:flex" role="radiogroup" aria-label={t('Theme')}>
            {THEMES.map((th) => (
              <button key={th.id} role="radio" aria-checked={theme === th.id} onClick={() => setTheme(th.id)}
                className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition', theme === th.id ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}>
                <span className="h-2.5 w-2.5 rounded-full border" style={{ background: th.dot }} /> {t(th.label)}
              </button>
            ))}
          </div>
          <LanguageSwitch />
          {user ? <Button className="h-10 whitespace-nowrap px-3 sm:px-4" onClick={() => navigate('/notes')}>{t('Open app')}</Button>
            : <Button variant="outline" className="h-10 whitespace-nowrap px-3 sm:px-4" onClick={() => openAuth()}>{t('Sign in')}</Button>}
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-2 md:px-10 md:pb-28 md:pt-16">
        <div className="vk-rise">
          <h1 className="font-heading text-4xl leading-[1.08] tracking-tight text-balance sm:text-5xl md:text-6xl">{t('Your personal vocabulary notebook.')}</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">{t('Write words, listen to them on repeat, and test yourself with quizzes.')}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 gap-2 px-7 text-sm font-semibold" onClick={() => navigate('/notes')}>{t('Get started')} <ArrowRight className="h-4 w-4" /></Button>
            {!user && <Button variant="outline" className="h-12 px-7 text-sm" onClick={() => openAuth(t('Create an account to save your notebooks to the cloud.'), 'register')}>{t('Create free account')}</Button>}
          </div>
          <p className="mt-5 flex items-start gap-2 text-xs text-muted-foreground"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" /> {t('No account needed to try it. Sign in when you want to save.')}</p>
        </div>

        <div className="art vk-rise relative flex min-h-[340px] items-center justify-center rounded-3xl p-5 sm:min-h-[380px] sm:p-10" style={{ animationDelay: '.1s' }} aria-hidden>
          <div className="w-full max-w-sm rounded-2xl border bg-card/95 p-5 shadow-soft backdrop-blur sm:p-6">
            <p className="mb-1 text-[9px] tracking-widest text-muted-foreground">{label}</p>
            <p className="mb-4 font-heading text-2xl">{t('German basics')}</p>
            <div className="paper rounded-xl border px-4">
              {demo.map(([a, b], i) => (
                <div key={a} className="flex h-8 items-center gap-1 text-sm">
                  <Block>{a}</Block><Block kind="translation">{b}</Block>
                  {i === 1 && <SoundWave className="ml-auto" />}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground"><span className="font-semibold">{t('Play audio')}</span><span className="text-xs opacity-70">1x · 2s</span></div>
          </div>
        </div>
      </section>

      <section className="border-y bg-card/60" aria-label={t('Features')}>
        <div className="mx-auto w-full max-w-6xl space-y-16 px-5 py-16 md:space-y-24 md:px-10 md:py-24">
          {features.map((f, i) => (
            <article key={f.key} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className={cn(i % 2 === 1 && 'md:order-2')}>
                <h2 className="font-heading text-3xl md:text-4xl">{f.title}</h2>
                <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
              <div className="art flex min-h-[260px] items-center justify-center rounded-3xl p-5 sm:p-8" style={{ backgroundPosition: f.pos }} aria-hidden>{f.art}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 md:px-10">
        <div className="grid gap-8 rounded-2xl bg-tint2 p-7 md:grid-cols-2 md:p-10">
          <h2 className="font-heading text-3xl">{t('Try it without an account')}</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t('Write one notebook and play its audio')}</li>
            <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t('Practice with quizzes')}</li>
            <li className="flex gap-3"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /> {t('Cloud saving, folders, quests, and leaderboard require an account')}</li>
          </ul>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 px-4"><a href="/privacy" className="hover:text-foreground">{t('Privacy')}</a><a href="/terms" className="hover:text-foreground">{t('Terms')}</a><Link to="/delete-account" className="hover:text-foreground">{t('Delete account')}</Link><a href="https://instagram.com/notecatus" target="_blank" rel="noreferrer" className="hover:text-foreground">Instagram</a></div>
        <p className="mt-3">© {new Date().getFullYear()} notecatus.</p>
      </footer>
    </div>
  );
}
