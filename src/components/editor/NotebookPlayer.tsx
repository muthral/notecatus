import { useState } from 'react';
import { Pause, Play, Settings2, SkipBack, SkipForward, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSpeechPlayer, type PlayerWord } from '@/hooks/useSpeechPlayer';
import { SoundWave } from '@/components/brand/Illustrations';
import { useT } from '@/i18n';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const PAUSES = [0.5, 1, 2, 3, 5];
const TIMERS = [0, 2, 5, 15, 30, 45];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Pemutar audio di dalam notebook: tombol Putar + ikon pengaturan kecil (kecepatan, jeda, timer). */
export default function NotebookPlayer({ words }: { words: PlayerWord[] }) {
  const t = useT();
  const p = useSpeechPlayer(words, { isPremium: true });
  const [open, setOpen] = useState(false);
  const playing = p.status === 'playing';
  const paused = p.status === 'paused';
  const idle = p.status === 'idle';
  const empty = words.length === 0;
  const toggle = () => (playing ? p.pause() : paused ? p.resume() : p.play());

  const chip = (active: boolean) => cn('rounded-lg border px-2.5 py-1.5 text-sm transition', active ? 'border-primary bg-accent font-semibold text-accent-foreground' : 'hover:bg-muted');

  return (
    <div className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 p-2.5 sm:gap-3 sm:p-3">
        <Button className="h-10 gap-2 px-4 font-semibold" onClick={toggle} disabled={empty || !p.supported} aria-label={t('Play audio')}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {playing ? t('Pause') : paused ? t('Resume') : t('Play audio')}
        </Button>
        <Button variant="ghost" size="icon-lg" className="text-muted-foreground" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('Audio settings')} title={t('Audio settings')}><Settings2 className="h-5 w-5" /></Button>

        <div className="order-last min-w-0 basis-full px-1 sm:order-none sm:basis-0 sm:flex-1" aria-live="polite">
          {empty ? <p className="truncate text-sm text-muted-foreground">{t('Add words to play audio')}</p>
            : idle ? <p className="truncate text-sm text-muted-foreground">{t('{n} words', { n: words.length })}</p>
            : <p className="flex items-center gap-2 truncate text-sm"><SoundWave active={playing} /><span className="truncate font-semibold">{p.currentWord}</span><span className="shrink-0 text-xs text-muted-foreground">{p.position + 1}/{p.total}</span></p>}
        </div>

        {!idle && (
          <div className="ml-auto flex items-center sm:ml-0">
            {p.sleepRemaining > 0 && <span className="mr-1 text-xs text-muted-foreground">{fmt(p.sleepRemaining)}</span>}
            <Button variant="ghost" size="icon" onClick={p.previous} aria-label={t('Previous')}><SkipBack className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={p.next} aria-label={t('Next')}><SkipForward className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={p.stop} aria-label={t('Stop')}><Square className="h-4 w-4" /></Button>
          </div>
        )}
      </div>

      {open && (
        <div className="grid gap-4 border-t p-4 sm:grid-cols-3">
          <div><p className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground">{t('SPEED')}</p>
            <div className="flex flex-wrap gap-1.5">{SPEEDS.map((s) => <button key={s} className={chip(p.settings.rate === s)} onClick={() => p.updateSettings({ rate: s })}>{s}x</button>)}</div></div>
          <div><p className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground">{t('PAUSE BETWEEN WORDS')}</p>
            <div className="flex flex-wrap gap-1.5">{PAUSES.map((s) => <button key={s} className={chip(p.settings.pauseDuration === s * 1000)} onClick={() => p.updateSettings({ pauseDuration: s * 1000 })}>{s}s</button>)}</div></div>
          <div><p className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground">{t('STOP TIMER')}</p>
            <div className="flex flex-wrap gap-1.5">{TIMERS.map((m) => <button key={m} className={chip(p.settings.sleepTimer === m)} onClick={() => p.updateSettings({ sleepTimer: m })}>{m === 0 ? t('Off') : t('{n} min', { n: m })}</button>)}</div></div>
          {!idle && <p className="text-xs text-muted-foreground sm:col-span-3">{t('Speed changes apply from the next word. The timer applies when audio is restarted.')}</p>}
        </div>
      )}
    </div>
  );
}
