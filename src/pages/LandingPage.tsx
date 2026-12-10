import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/Logo';
import { SoundWave } from '@/components/brand/Illustrations';
import { useAuth } from '@/hooks/useAuth';
import { useTheme, type Theme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

const STEPS = [
  ['01', 'Tulis', 'Catat kata yang ingin kamu hafal. Terjemahan opsional, bahasanya bebas kamu pilih.'],
  ['02', 'Dengarkan', 'Tekan “Putar audio” di dalam notebook. Atur kecepatan, jeda, dan timer sesukamu.'],
  ['03', 'Uji', 'Isi kata yang hilang dari notebook-mu. Kumpulkan poin dan naik liga tiap minggu.'],
];

const THEMES: { id: Theme; label: string; dot: string }[] = [
  { id: 'light', label: 'Terang', dot: '#30483B' },
  { id: 'dark', label: 'Gelap', dot: '#161B17' },
  { id: 'pink', label: 'Pink', dot: '#D66F93' },
];

export default function LandingPage() {
  const [params] = useSearchParams();
  const { user, openAuth } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  // Tautan lama: /?share=ID dan /?folder=ID
  const share = params.get('share');
  const folder = params.get('folder');
  if (share) return <Navigate to={`/s/${share}`} replace />;
  if (folder) return <Navigate to={`/folder/${folder}`} replace />;

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between px-5 md:px-10">
        <Logo />
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1 rounded-full border bg-card p-1 sm:flex" role="radiogroup" aria-label="Tema">
            {THEMES.map((t) => (
              <button key={t.id} role="radio" aria-checked={theme === t.id} onClick={() => setTheme(t.id)}
                className={cn('flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition', theme === t.id ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}>
                <span className="h-2.5 w-2.5 rounded-full border" style={{ background: t.dot }} /> {t.label}
              </button>
            ))}
          </div>
          {user ? <Button className="h-10 px-4" onClick={() => navigate('/notes')}>Buka notebook</Button>
            : <Button variant="outline" className="h-10 px-4" onClick={() => openAuth()}>Masuk</Button>}
        </div>
      </header>

      {/* HERO */}
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-[1.1fr_1fr] md:px-10 md:pb-28 md:pt-16">
        <div className="vk-rise">
          <p className="mb-5 text-[10px] tracking-[0.2em] text-muted-foreground">CATATAN KOSAKATA</p>
          <h1 className="font-heading text-5xl leading-[1.05] tracking-tight text-balance md:text-6xl">Setiap kata punya tempat.</h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">Tulis kosakata barumu, dengarkan berulang-ulang, lalu uji ingatanmu. Sederhana, rapi, dan bisa langsung dicoba.</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 gap-2 px-7 text-sm font-semibold" onClick={() => navigate('/notes')}>Mulai menulis <ArrowRight className="h-4 w-4" /></Button>
            {!user && <Button variant="outline" className="h-12 px-7 text-sm" onClick={() => openAuth()}>Buat akun gratis</Button>}
          </div>
          <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-success" /> Tanpa akun pun bisa menulis dan memutar audio. Masuk hanya saat ingin menyimpan.</p>
        </div>

        {/* Contoh notebook */}
        <div className="vk-rise rounded-2xl border bg-card p-6" style={{ animationDelay: '.1s' }} aria-hidden>
          <p className="mb-1 text-[9px] tracking-widest text-muted-foreground">JERMAN → INDONESIA</p>
          <p className="mb-5 font-heading text-2xl">Dasar Jerman</p>
          <div className="paper space-y-0 rounded-xl border px-4">
            {[['Haus', 'rumah'], ['Buch', 'buku'], ['Wasser', 'air'], ['Freund', 'teman']].map(([a, b], i) => (
              <div key={a} className="flex h-8 items-center gap-2 text-sm">
                <span className="rounded-md border border-primary/20 bg-accent px-2 py-0.5 text-accent-foreground">{a}</span>
                <span className="rounded-md border bg-sand px-2 py-0.5">{b}</span>
                {i === 1 && <SoundWave className="ml-auto" />}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground"><span className="font-semibold">Putar audio</span><span className="text-xs opacity-70">1x · jeda 2s</span></div>
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="border-y bg-card/60">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 md:grid-cols-3 md:px-10">
          {STEPS.map(([n, title, text]) => (
            <article key={n}>
              <p className="font-heading text-4xl text-primary/60">{n}</p>
              <h3 className="mt-3 font-heading text-2xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* TAMU */}
      <section className="mx-auto w-full max-w-6xl px-5 py-16 md:px-10">
        <div className="grid gap-8 rounded-2xl bg-secondary p-8 md:grid-cols-2 md:p-10">
          <div><h2 className="font-heading text-3xl">Coba dulu, tanpa akun.</h2><p className="mt-3 text-sm text-muted-foreground">Kamu bisa merasakan alurnya sebelum mendaftar.</p></div>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Menulis 1 notebook dan memutar audionya</li>
            <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Latihan quiz dari notebook-mu</li>
            <li className="flex gap-3"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /> Simpan ke cloud, folder, quest, dan liga butuh akun gratis</li>
          </ul>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        <div className="flex justify-center gap-5"><a href="/privacy" className="hover:text-foreground">Privasi</a><a href="/terms" className="hover:text-foreground">Syarat</a><Link to="/delete-account" className="hover:text-foreground">Hapus akun</Link><a href="https://instagram.com/notecatus" target="_blank" rel="noreferrer" className="hover:text-foreground">Instagram</a></div>
        <p className="mt-3">© {new Date().getFullYear()} notecatus.</p>
      </footer>
    </div>
  );
}
