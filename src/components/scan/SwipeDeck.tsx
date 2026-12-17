import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { Check, Pointer, Undo2, Volume2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { speakOnce } from '@/utils/speak';
import { useT } from '@/i18n';
import type { ScanWord } from '@/utils/wordExtract';

const TUTORIAL_KEY = 'vk-scan-tutorial';
const THRESHOLD = 110;

type Dir = 'save' | 'skip';

function SwipeCard({ item, lang, command, onDecide, interactive }: { item: ScanWord; lang: string; command: Dir | null; onDecide: (d: Dir) => void; interactive: boolean }) {
  const t = useT();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-14, 14]);
  const saveOpacity = useTransform(x, [20, 120], [0, 1]);
  const skipOpacity = useTransform(x, [-120, -20], [1, 0]);
  const decided = useRef(false);

  const fly = useCallback((dir: Dir) => {
    if (decided.current) return;
    decided.current = true;
    animate(x, dir === 'save' ? 700 : -700, { duration: 0.22, ease: 'easeIn', onComplete: () => onDecide(dir) });
  }, [x, onDecide]);

  useEffect(() => { if (command && interactive) fly(command); }, [command, interactive, fly]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > THRESHOLD || info.velocity.x > 600) fly('save');
    else if (info.offset.x < -THRESHOLD || info.velocity.x < -600) fly('skip');
    else animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
  };

  return (
    <motion.div
      drag={interactive ? 'x' : false} dragMomentum={false} dragElastic={0.9} onDragEnd={onDragEnd}
      style={{ x, rotate, touchAction: 'pan-y' }}
      className="absolute inset-0 flex cursor-grab touch-pan-y select-none flex-col items-center justify-center rounded-3xl border bg-card p-6 text-center shadow-soft active:cursor-grabbing"
    >
      <motion.span style={{ opacity: saveOpacity }} className="absolute left-5 top-5 -rotate-12 rounded-md border-2 border-success px-2.5 py-1 text-sm font-bold tracking-wider text-success">{t('SAVE')}</motion.span>
      <motion.span style={{ opacity: skipOpacity }} className="absolute right-5 top-5 rotate-12 rounded-md border-2 border-destructive px-2.5 py-1 text-sm font-bold tracking-wider text-destructive">{t('SKIP')}</motion.span>
      <p className="max-w-full break-words font-heading text-4xl sm:text-5xl">{item.word}</p>
      <button onClick={() => speakOnce(item.word, lang)} onPointerDown={(e) => e.stopPropagation()} aria-label={`${t('Listen')} ${item.word}`} className="mt-4 flex h-10 w-10 items-center justify-center rounded-full border text-muted-foreground transition hover:text-foreground"><Volume2 className="h-4 w-4" /></button>
      {item.context && <p className="mt-6 line-clamp-3 max-w-xs text-xs leading-relaxed text-muted-foreground">“{item.context}”</p>}
    </motion.div>
  );
}

function SwipeTutorial({ onClose }: { onClose: () => void }) {
  const t = useT();
  const times = [0, 0.15, 0.55, 0.75, 1];
  const tr = { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const, times };
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-3xl bg-background/90 p-6 text-center backdrop-blur-sm" role="dialog" aria-label={t('How to swipe')}>
      <div className="relative mb-6 h-36 w-56">
        <motion.div animate={{ x: [0, 0, 70, 70, 0], rotate: [0, 0, 8, 8, 0] }} transition={tr} className="absolute inset-0 flex items-center justify-center rounded-2xl border bg-card shadow-soft">
          <span className="font-heading text-2xl">example</span>
          <motion.span animate={{ opacity: [0, 0, 1, 1, 0] }} transition={tr} className="absolute left-3 top-3 -rotate-12 rounded-md border-2 border-success px-2 py-0.5 text-xs font-bold tracking-wider text-success">{t('SAVE')}</motion.span>
        </motion.div>
        <motion.div animate={{ x: [-6, -6, 64, 64, -6], y: [0, 4, 4, 0, 0], scale: [1, 0.92, 0.92, 1, 1] }} transition={tr} className="absolute bottom-0 left-1/2 text-primary">
          <Pointer className="h-12 w-12 drop-shadow" fill="currentColor" fillOpacity={0.15} />
        </motion.div>
      </div>
      <p className="font-heading text-xl">{t('Swipe right to keep a word')}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t('Swipe left to skip it.')}</p>
      <Button className="mt-5 h-11 px-8" onClick={onClose}>{t('Got it')}</Button>
    </div>
  );
}

interface Props { words: ScanWord[]; lang: string; onFinish: (selected: ScanWord[]) => void }

export default function SwipeDeck({ words, lang, onFinish }: Props) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState<Dir[]>([]);
  const [command, setCommand] = useState<Dir | null>(null);
  const [tutorial, setTutorial] = useState(() => { try { return localStorage.getItem(TUTORIAL_KEY) !== 'done'; } catch { return true; } });

  const saved = decisions.map((d, i) => (d === 'save' ? words[i] : null)).filter(Boolean) as ScanWord[];
  const finished = index >= words.length;

  const closeTutorial = () => { setTutorial(false); try { localStorage.setItem(TUTORIAL_KEY, 'done'); } catch { /* ignore */ } };

  const decide = useCallback((d: Dir) => {
    setCommand(null);
    setDecisions((prev) => [...prev, d]);
    setIndex((i) => i + 1);
    closeTutorial();
  }, []);

  const undo = () => { if (index === 0) return; setDecisions((p) => p.slice(0, -1)); setIndex((i) => i - 1); setCommand(null); };

  useEffect(() => {
    if (finished) onFinish(words.filter((_, i) => decisions[i] === 'save'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tutorial || finished) return;
      if (e.key === 'ArrowRight') setCommand('save');
      else if (e.key === 'ArrowLeft') setCommand('skip');
      else if (e.key === 'Backspace') undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) return null;
  const next = words[index + 1];

  return (
    <div className="mx-auto w-full max-w-sm space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{index + 1} / {words.length}</span>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{t('{n} selected', { n: saved.length })}</span>
      </div>

      <div className="relative h-[22rem] sm:h-96">
        {next && <div className="absolute inset-0 scale-95 rounded-3xl border bg-card/70" aria-hidden />}
        <SwipeCard key={index} item={words[index]} lang={lang} command={command} onDecide={decide} interactive={!tutorial} />
        {tutorial && <SwipeTutorial onClose={closeTutorial} />}
      </div>

      <div className="flex items-center justify-center gap-4">
        <Button variant="outline" className="h-14 w-14 rounded-full" onClick={() => setCommand('skip')} disabled={tutorial} aria-label={t('Skip')}><X className="h-6 w-6 text-destructive" /></Button>
        <Button variant="ghost" className="h-11 w-11 rounded-full" onClick={undo} disabled={index === 0 || tutorial} aria-label={t('Undo')}><Undo2 className="h-5 w-5" /></Button>
        <Button className="h-14 w-14 rounded-full bg-success text-white hover:bg-success/90" onClick={() => setCommand('save')} disabled={tutorial} aria-label={t('Keep')}><Check className="h-6 w-6" /></Button>
      </div>

      <div className="flex justify-center"><Button variant="ghost" className="h-9 text-xs text-muted-foreground" onClick={() => onFinish(saved)}>{t('Finish now')}</Button></div>
    </div>
  );
}
