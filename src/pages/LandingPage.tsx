import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Headphones, PencilLine, Sparkles, Star, Check, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/Logo';
import { Mascot } from '@/components/brand/Mascot';
import { NotebookArt, QuestArt, SoundWave, Fish, Paw } from '@/components/brand/Illustrations';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import { Moon, Sun } from 'lucide-react';

const STEPS = [
  { n: 1, icon: PencilLine, title: 'Tulis', text: 'Catat kata-kata yang mau kamu hafal. Setiap kata jadi blok suara kecil.', art: <NotebookArt size={150} /> },
  { n: 2, icon: Headphones, title: 'Dengarkan', text: 'Putar berulang-ulang sambil santai, jalan kaki, atau mau tidur. Telinga yang menghafal.', art: <div className="flex flex-col items-center gap-2"><Mascot mood="listen" size={96} /><SoundWave className="h-7" /></div> },
  { n: 3, icon: Compass, title: 'Uji', text: 'Isi kata yang hilang dari catatanmu. Jawab benar, dapat poin, naik liga.', art: <div className="flex items-center gap-3"><Mascot mood="cheer" size={92} /><Fish size={44} className="vk-float" /></div> },
];

export default function LandingPage() {
  const [params] = useSearchParams();
  const { user, openAuth } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const navigate = useNavigate();

  // Tautan lama: /?share=ID dan /?folder=ID
  const share = params.get('share');
  const folder = params.get('folder');
  if (share) return <Navigate to={`/s/${share}`} replace />;
  if (folder) return <Navigate to={`/folder/${folder}`} replace />;

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon-lg" onClick={toggleDarkMode} aria-label={darkMode ? 'Mode terang' : 'Mode gelap'}>
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          {user ? (
            <Button size="lg" className="px-4" onClick={() => navigate('/notes')}>Buka catatanku</Button>
          ) : (
            <Button variant="outline" size="lg" className="px-4" onClick={() => openAuth()}>Masuk</Button>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-16 pt-6 sm:px-6 md:grid-cols-2 md:pb-24 md:pt-12">
        <div aria-hidden className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-peach/50 blur-3xl" />

        <div className="relative vk-rise">
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Belajar kosakata, versi telinga
          </span>
          <h1 className="mt-4 font-heading text-4xl font-extrabold leading-[1.1] text-balance sm:text-5xl lg:text-6xl">
            Dengarkan kosakatamu sampai <span className="text-primary">nempel</span>.
          </h1>
          <p className="mt-4 max-w-lg text-base text-muted-foreground text-balance sm:text-lg">
            Catat kata-kata barumu, putar berulang-ulang, lalu uji ingatanmu bersama Loop si kucing. Tanpa ribet, bisa langsung dicoba.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button className="h-12 gap-2 px-6 text-base font-bold shadow-soft" onClick={() => navigate('/notes')}>
              <PencilLine className="h-5 w-5" /> Mulai tulis catatan <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" className="h-12 gap-2 px-6 text-base font-semibold" onClick={() => navigate('/play')}>
              <Headphones className="h-5 w-5" /> Coba putar dulu
            </Button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Check className="h-4 w-4 text-success" /> Tanpa akun pun bisa menulis dan memutar. Masuk hanya saat mau menyimpan.
          </p>
        </div>

        {/* Ilustrasi hero */}
        <div className="relative mx-auto flex w-full max-w-md items-center justify-center vk-rise" style={{ animationDelay: '.1s' }}>
          <div className="relative w-full rounded-[2rem] border bg-card p-6 shadow-soft">
            <div className="flex justify-center"><Mascot mood="listen" size={210} float /></div>
            <div className="mt-2 rounded-2xl border bg-paper p-3 paper">
              {['apple', 'banana', 'cherry'].map((w, i) => (
                <div key={w} className="flex h-8 items-center gap-2 text-sm">
                  <span className="rounded-md border bg-accent px-2 py-0.5 font-semibold text-accent-foreground">{w}</span>
                  {i === 1 && <SoundWave className="h-4" />}
                </div>
              ))}
            </div>
            <div className="vk-pop absolute -right-3 -top-3 flex items-center gap-1 rounded-full bg-warning px-3 py-1.5 text-xs font-extrabold text-black shadow-soft" style={{ animationDelay: '.6s' }}>
              <Star className="h-3.5 w-3.5" /> +500 poin
            </div>
            <Paw className="absolute -bottom-3 -left-3 h-9 w-9 -rotate-12 text-peach" />
          </div>
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="border-y bg-card/60">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center font-heading text-3xl font-extrabold">Tiga langkah, selesai</h2>
          <p className="mx-auto mt-2 max-w-md text-center text-muted-foreground">Mulai dari catatan. Sisanya mengikuti.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <article key={s.n} className="flex flex-col items-center rounded-3xl border bg-background p-6 text-center shadow-soft">
                <div className="flex h-40 items-center justify-center">{s.art}</div>
                <span className="mt-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">{s.n}</span>
                <h3 className="mt-2 font-heading text-xl font-extrabold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground text-balance">{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* QUEST + TAMU */}
      <section className="mx-auto grid w-full max-w-6xl gap-5 px-4 py-16 sm:px-6 md:grid-cols-2">
        <div className="flex items-center gap-5 rounded-3xl bg-sky p-6">
          <QuestArt size={130} className="shrink-0" />
          <div>
            <h3 className="font-heading text-xl font-extrabold">Quest harian ×5 poin</h3>
            <p className="mt-1 text-sm text-muted-foreground">Pilih koleksi, Loop memilihkan satu catatan acak. Jawab benar untuk poin lima kali lipat dan jaga streak-mu.</p>
          </div>
        </div>
        <div className="rounded-3xl border bg-card p-6">
          <h3 className="flex items-center gap-2 font-heading text-xl font-extrabold"><BookOpen className="h-5 w-5 text-primary" /> Boleh coba tanpa akun</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Menulis satu catatan dan memutarnya</li>
            <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Latihan quiz dari catatanmu</li>
            <li className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /> <span>Simpan ke cloud, banyak catatan, koleksi, quest, dan liga butuh akun gratis</span></li>
          </ul>
        </div>
      </section>

      {/* CTA akhir */}
      <section className="mx-auto w-full max-w-3xl px-4 pb-20 text-center sm:px-6">
        <Mascot mood="cheer" size={110} float className="mx-auto" />
        <h2 className="mt-3 font-heading text-3xl font-extrabold text-balance">Siap bikin catatan pertamamu?</h2>
        <Button className="mt-5 h-12 gap-2 px-8 text-base font-bold shadow-soft" onClick={() => navigate('/notes')}>Mulai sekarang <ArrowRight className="h-4 w-4" /></Button>
      </section>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        <div className="flex justify-center gap-4">
          <a href="/privacy" className="hover:text-foreground">Privasi</a>
          <a href="/terms" className="hover:text-foreground">Syarat</a>
          <Link to="/delete-account" className="hover:text-foreground">Hapus akun</Link>
        </div>
        <p className="mt-2">© {new Date().getFullYear()} Vokaloop</p>
      </footer>
    </div>
  );
}
