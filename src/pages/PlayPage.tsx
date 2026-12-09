import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Crown, Link2, ListMusic, Lock, Moon, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Square, Type, Settings2, NotebookPen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useSpeechPlayer, FREE_DAILY_PLAY_SECONDS } from '@/hooks/useSpeechPlayer';
import { useWakeLock } from '@/hooks/useWakeLock';
import { parseAudioBlocks, type AudioWord } from '@/utils/parseAudioBlocks';
import { Mascot } from '@/components/brand/Mascot';
import { SoundWave, MascotMessage } from '@/components/brand/Illustrations';
import { GuideCard } from '@/components/common/GuideCard';
import LangSelect from '@/components/editor/LangSelect';

type Source = 'notebook' | 'free' | 'external';
interface ExternalSource { title: string; words: AudioWord[] }
const LAST_KEY = 'vokaloop-last-played';
const FREE_TEXT_KEY = 'vokaloop-free-text';
const SPEEDS = [0.5, 0.75, 1, 1.5, 2, 3];
const PAUSES = [0.5, 1, 2, 3, 5];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function PlayPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const external = (location.state as { external?: ExternalSource } | null)?.external ?? null;
  const { user } = useAuth();
  const { openPremium } = usePremiumModal();
  const { notebooks, loading } = useNotebooks();
  const isPremium = !!user?.is_premium;

  const [source, setSource] = useState<Source>(() => (external ? 'external' : params.get('nb') || localStorage.getItem(LAST_KEY) ? 'notebook' : 'free'));
  const [nbId, setNbId] = useState<string>(() => params.get('nb') || localStorage.getItem(LAST_KEY) || '');
  const [freeText, setFreeText] = useState(() => localStorage.getItem(FREE_TEXT_KEY) ?? '');
  const [showSettings, setShowSettings] = useState(false);

  // Pilihan catatan valid: jika id tersimpan tidak ada lagi, pakai yang pertama.
  const selected = useMemo(() => notebooks.find((n) => n.id === nbId) ?? null, [notebooks, nbId]);
  useEffect(() => {
    if (loading) return;
    if (source === 'notebook' && !selected) {
      if (notebooks.length) setNbId(notebooks[0].id);
      else setSource('free');
    }
  }, [loading, source, selected, notebooks]);

  useEffect(() => { try { localStorage.setItem(FREE_TEXT_KEY, freeText); } catch { /* ignore */ } }, [freeText]);

  const words: AudioWord[] = useMemo(() => {
    if (source === 'external') return external?.words ?? [];
    if (source === 'notebook') return selected ? parseAudioBlocks(selected.content) : [];
    return freeText.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((word) => ({ word }));
  }, [source, selected, freeText, external]);

  const player = useSpeechPlayer(words, { isPremium, onLimitReached: openPremium });
  const { settings, updateSettings } = player;
  useWakeLock(player.status === 'playing');
  const playing = player.status === 'playing';
  const paused = player.status === 'paused';
  const idle = player.status === 'idle';

  const choose = (id: string) => {
    setNbId(id);
    try { localStorage.setItem(LAST_KEY, id); } catch { /* ignore */ }
    setParams(id ? { nb: id } : {}, { replace: true });
  };

  const toggle = () => { if (playing) player.pause(); else if (paused) player.resume(); else player.play(); };

  // Pintasan keyboard hanya di halaman ini, dan tidak mengganggu input/tombol.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') player.next();
      else if (e.key === 'ArrowLeft') player.previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });


  const premiumGate = (fn: () => void) => () => { if (isPremium) fn(); else openPremium(); };
  const limitLeft = Math.max(0, FREE_DAILY_PLAY_SECONDS - player.totalPlayTime);

  const empty = words.length === 0;
  const mood = playing ? 'listen' : paused ? 'think' : 'happy';

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="font-heading text-3xl font-extrabold">Putar</h1>
        <p className="text-sm text-muted-foreground">Dengarkan kosakatamu berulang-ulang. Layar boleh dikunci, tinggal santai.</p>
      </div>

      <GuideCard
        id="play"
        title="Cara memutar"
        mood="listen"
        steps={[
          { icon: <ListMusic className="h-4 w-4 text-primary" />, title: 'Pilih bahan', text: 'Ambil dari salah satu catatanmu, atau ketik kata langsung di tab “Ketik bebas”.' },
          { icon: <Play className="h-4 w-4 text-primary" />, title: 'Tekan Putar', text: 'Kata dibacakan satu per satu dengan jeda. Ketuk kata di daftar untuk melompat ke sana.' },
          { icon: <Settings2 className="h-4 w-4 text-primary" />, title: 'Atur sesukamu', text: 'Buka “Pengaturan” untuk kecepatan, jeda antar kata, dan suara.' },
        ]}
      />

      {/* Sumber */}
      <div className="rounded-2xl border bg-card p-3 shadow-soft sm:p-4">
        <div role="tablist" aria-label="Sumber kata" className={cn('grid gap-1 rounded-xl bg-muted p-1', external ? 'grid-cols-3' : 'grid-cols-2')}>
          {([...(external ? [['external', 'Tautan', Link2] as const] : []), ['notebook', 'Dari catatan', NotebookPen] as const, ['free', 'Ketik bebas', Type] as const]).map(([id, label, Icon]) => (
            <button key={id} role="tab" aria-selected={source === id} onClick={() => setSource(id)}
              className={cn('flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition-colors', source === id ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        <div className="mt-3">
          {source === 'external' ? (
            <p className="rounded-xl bg-sky px-3 py-2.5 text-sm">Memutar <b>{external?.title}</b> dari tautan yang dibagikan.</p>
          ) : source === 'notebook' ? (
            notebooks.length === 0 ? (
              <MascotMessage mood="think" size={90} title="Kamu belum punya catatan"
                action={<div className="flex flex-wrap justify-center gap-2"><Button className="h-10" onClick={() => navigate('/notes')}>Buat catatan</Button><Button variant="outline" className="h-10" onClick={() => setSource('free')}>Ketik langsung</Button></div>}>
                Buat catatan dulu, atau langsung ketik kata di tab “Ketik bebas”.
              </MascotMessage>
            ) : (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-muted-foreground">Pilih catatan</span>
                <select value={nbId} onChange={(e) => choose(e.target.value)} className="h-11 w-full rounded-xl border bg-background px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {notebooks.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
                </select>
              </label>
            )
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Satu kata atau kalimat per baris</span>
                <LangSelect label="Bahasa" value={settings.lang} onChange={(l) => updateSettings({ lang: l })} />
              </div>
              <textarea value={freeText} onChange={(e) => setFreeText(e.target.value)} rows={5} disabled={!idle}
                placeholder={'apple\nbanana\ncherry'} aria-label="Kata yang akan diputar"
                className="player-textarea w-full resize-y rounded-xl border px-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" />
              {!idle && <p className="text-xs text-muted-foreground">Hentikan pemutaran untuk mengubah teks.</p>}
            </div>
          )}
        </div>
      </div>

      {/* Pemutar */}
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="rounded-3xl border bg-card p-5 text-center shadow-soft sm:p-7" aria-label="Pemutar">
            <Mascot mood={mood} size={120} float={playing} className="mx-auto" />
            <div className="mt-3 flex min-h-[84px] flex-col items-center justify-center" aria-live="polite">
              {empty ? (
                <p className="text-sm text-muted-foreground">Belum ada kata untuk diputar.</p>
              ) : idle ? (
                <>
                  <p className="font-heading text-xl font-extrabold">{words.length} kata siap diputar</p>
                  <p className="text-sm text-muted-foreground">Tekan tombol Putar di bawah.</p>
                </>
              ) : (
                <>
                  <p className="break-words font-heading text-3xl font-extrabold text-primary sm:text-4xl">{player.currentWord}</p>
                  <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><SoundWave active={playing} /> {player.position + 1} / {player.total}{paused && ' · dijeda'}</div>
                </>
              )}
            </div>

            <div className="mt-4 flex items-center justify-center gap-3">
              <Button variant="outline" size="icon-lg" className="h-12 w-12 rounded-full" onClick={player.previous} disabled={empty} aria-label="Kata sebelumnya"><SkipBack className="h-5 w-5" /></Button>
              <Button className="h-16 w-16 rounded-full shadow-soft" onClick={toggle} disabled={empty || !player.supported} aria-label={playing ? 'Jeda' : 'Putar'}>
                {playing ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
              </Button>
              <Button variant="outline" size="icon-lg" className="h-12 w-12 rounded-full" onClick={player.next} disabled={empty} aria-label="Kata berikutnya"><SkipForward className="h-5 w-5" /></Button>
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              <Button variant="ghost" className="h-9 gap-1.5 text-muted-foreground" onClick={player.stop} disabled={idle}><Square className="h-4 w-4" /> Berhenti</Button>
              <Button variant="ghost" className={cn('h-9 gap-1.5', settings.loop ? 'text-primary' : 'text-muted-foreground')} onClick={() => updateSettings({ loop: !settings.loop })} aria-pressed={settings.loop}>
                {settings.loop ? <Repeat className="h-4 w-4" /> : <Repeat1 className="h-4 w-4" />} {settings.loop ? 'Ulangi daftar' : 'Sekali saja'}
              </Button>
            </div>
            <p className="mt-2 hidden text-[11px] text-muted-foreground md:block">Pintasan: Spasi = putar/jeda · ← → = pindah kata</p>
            {!player.supported && <p className="mt-2 text-sm text-destructive">Browser ini belum mendukung suara. Coba Chrome, Edge, atau Safari.</p>}
          </section>

          {!isPremium && (
            <div className="rounded-xl border bg-card p-3 text-xs">
              <div className="mb-1.5 flex items-center justify-between text-muted-foreground"><span>Waktu putar hari ini</span><span>{fmt(Math.min(player.totalPlayTime, FREE_DAILY_PLAY_SECONDS))} / 60:00</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, (player.totalPlayTime / FREE_DAILY_PLAY_SECONDS) * 100)}%` }} /></div>
              {limitLeft === 0 && <button className="mt-2 font-semibold text-primary hover:underline" onClick={openPremium}>Batas harian tercapai. Buka Premium untuk lanjut</button>}
            </div>
          )}

          {/* Daftar kata */}
          {!empty && (
            <section aria-label="Daftar kata">
              <h2 className="mb-2 font-heading text-lg font-extrabold">Daftar kata <span className="text-sm font-semibold text-muted-foreground">(ketuk untuk lompat)</span></h2>
              <div className="flex flex-wrap gap-2">
                {words.map((w, i) => (
                  <button key={i} onClick={() => player.jumpTo(i)} aria-current={!idle && player.currentWordIndex === i}
                    className={cn('max-w-full truncate rounded-lg border px-3 py-1.5 text-sm font-semibold transition',
                      !idle && player.currentWordIndex === i ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/50')}>
                    {w.word}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Pengaturan */}
        <aside className="space-y-3">
          <button className="flex w-full items-center justify-between rounded-2xl border bg-card px-4 py-3 font-heading text-base font-extrabold lg:hidden" onClick={() => setShowSettings((s) => !s)} aria-expanded={showSettings}>
            <span className="flex items-center gap-2"><Settings2 className="h-4 w-4" /> Pengaturan</span><span className="text-sm text-muted-foreground">{showSettings ? 'Tutup' : 'Buka'}</span>
          </button>
          <div className={cn('space-y-5 rounded-2xl border bg-card p-4 shadow-soft', !showSettings && 'hidden lg:block')}>
            <h2 className="hidden items-center gap-2 font-heading text-base font-extrabold lg:flex"><Settings2 className="h-4 w-4" /> Pengaturan</h2>

            <Field label="Kecepatan suara">
              <div className="grid grid-cols-3 gap-1.5">
                {SPEEDS.map((s) => {
                  const locked = s > 1 && !isPremium;
                  return (
                    <button key={s} onClick={() => (locked ? openPremium() : updateSettings({ rate: s }))} aria-pressed={settings.rate === s && !locked}
                      className={cn('flex items-center justify-center gap-1 rounded-lg border py-1.5 text-sm font-semibold transition', settings.rate === s && !locked ? 'border-primary bg-accent text-accent-foreground' : 'hover:border-primary/40', locked && 'text-muted-foreground')}>
                      {s}x {locked && <Lock className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label="Jeda antar kata">
              <div className="grid grid-cols-5 gap-1.5">
                {PAUSES.map((p) => (
                  <button key={p} onClick={() => updateSettings({ pauseDuration: p * 1000 })} aria-pressed={settings.pauseDuration === p * 1000}
                    className={cn('rounded-lg border py-1.5 text-sm font-semibold transition', settings.pauseDuration === p * 1000 ? 'border-primary bg-accent text-accent-foreground' : 'hover:border-primary/40')}>{p}s</button>
                ))}
              </div>
            </Field>

            <Field label="Suara">
              <select value={settings.voiceURI ?? ''} onChange={(e) => updateSettings({ voiceURI: e.target.value || null })} className="h-10 w-full rounded-lg border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="">Otomatis (sesuai bahasa)</option>
                {player.voices.filter((v) => v.lang.toLowerCase().startsWith((player.currentLang || settings.lang).slice(0, 2).toLowerCase())).map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
              </select>
            </Field>

            <div className="space-y-3 border-t pt-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground"><Crown className="h-3.5 w-3.5 text-warning" /> Premium</p>
              <Toggle icon={<Shuffle className="h-4 w-4" />} label="Acak urutan" on={settings.shuffle && isPremium} onClick={premiumGate(() => updateSettings({ shuffle: !settings.shuffle }))} locked={!isPremium} />
              <Field label="Ulang tiap kata">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 5].map((n) => (
                    <button key={n} onClick={premiumGate(() => updateSettings({ repeatEach: n }))} aria-pressed={(isPremium ? settings.repeatEach : 1) === n}
                      className={cn('rounded-lg border py-1.5 text-sm font-semibold', (isPremium ? settings.repeatEach : 1) === n ? 'border-primary bg-accent text-accent-foreground' : 'hover:border-primary/40', !isPremium && n > 1 && 'text-muted-foreground')}>{n}×</button>
                  ))}
                </div>
              </Field>
              <Field label={<span className="flex items-center gap-1"><Moon className="h-3.5 w-3.5" /> Timer tidur {player.sleepRemaining > 0 && <b className="text-primary">· sisa {fmt(player.sleepRemaining)}</b>}</span>}>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 15, 30, 60].map((m) => (
                    <button key={m} onClick={premiumGate(() => updateSettings({ sleepTimer: m }))} aria-pressed={(isPremium ? settings.sleepTimer : 0) === m}
                      className={cn('rounded-lg border py-1.5 text-sm font-semibold', (isPremium ? settings.sleepTimer : 0) === m ? 'border-primary bg-accent text-accent-foreground' : 'hover:border-primary/40', !isPremium && m > 0 && 'text-muted-foreground')}>{m === 0 ? 'Mati' : `${m}m`}</button>
                  ))}
                </div>
              </Field>
              {!isPremium && <Button variant="outline" className="h-9 w-full gap-1.5" onClick={openPremium}><Crown className="h-4 w-4 text-warning" /> Buka semua fitur</Button>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return <div className="space-y-1.5"><p className="text-sm font-semibold">{label}</p>{children}</div>;
}

function Toggle({ icon, label, on, onClick, locked }: { icon: React.ReactNode; label: string; on: boolean; onClick: () => void; locked?: boolean }) {
  return (
    <button onClick={onClick} role="switch" aria-checked={on} className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm font-semibold hover:border-primary/40">
      <span className="flex items-center gap-2">{icon}{label}{locked && <Lock className="h-3 w-3 text-muted-foreground" />}</span>
      <span className={cn('relative h-5 w-9 rounded-full transition-colors', on ? 'bg-primary' : 'bg-muted')}><span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', on ? 'left-[18px]' : 'left-0.5')} /></span>
    </button>
  );
}
