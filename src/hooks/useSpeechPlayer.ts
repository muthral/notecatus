// src/hooks/useSpeechPlayer.ts
// Pemutar kosakata berbasis Web Speech API.
// Ditulis ulang: tanpa closure basi, setiap putaran punya "session" sehingga callback lama diabaikan,
// pause = berhenti di kata yang sama (lebih andal di Android/Chrome daripada speechSynthesis.pause()).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PlaybackSettings, PlaybackStatus } from '@/types';

export interface PlayerWord {
  word: string;
  lang?: string;
}

const SETTINGS_KEY = 'vokaloop-player-settings';
const PLAY_TIME_KEY = 'vokaloop-play-time';
export const FREE_DAILY_PLAY_SECONDS = 3600;

export const DEFAULT_SETTINGS: PlaybackSettings = {
  rate: 1,
  pauseDuration: 1000,
  voiceURI: null,
  loop: true,
  lang: 'en-US',
  sleepTimer: 0,
  shuffle: false,
  repeatEach: 1,
};

function loadSettings(): PlaybackSettings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const todayKey = () => new Date().toLocaleDateString('en-CA');

function readPlayTime(): number {
  try {
    return JSON.parse(localStorage.getItem(PLAY_TIME_KEY) || '{}')[todayKey()] || 0;
  } catch {
    return 0;
  }
}

function writePlayTime(seconds: number) {
  try {
    // hanya simpan hari ini (data lama tidak berguna)
    localStorage.setItem(PLAY_TIME_KEY, JSON.stringify({ [todayKey()]: seconds }));
  } catch { /* ignore */ }
}

function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Options {
  isPremium: boolean;
  onLimitReached?: () => void;
}

export function useSpeechPlayer(words: PlayerWord[], { isPremium, onLimitReached }: Options) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [position, setPosition] = useState(0);
  const [order, setOrder] = useState<number[]>([]);
  const [rawSettings, setRawSettings] = useState<PlaybackSettings>(loadSettings);
  const [sleepRemaining, setSleepRemaining] = useState(0);
  const [totalPlayTime, setTotalPlayTime] = useState(readPlayTime);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Fitur premium dipaksa mati untuk akun gratis (tidak peduli isi localStorage).
  const settings = useMemo<PlaybackSettings>(
    () => (isPremium ? rawSettings : { ...rawSettings, rate: Math.min(rawSettings.rate, 1), shuffle: false, sleepTimer: 0, repeatEach: 1 }),
    [rawSettings, isPremium]
  );

  const eng = useRef({
    words, settings, order: [] as number[], pos: 0, repeat: 0, session: 0, timer: 0 as number | undefined,
    status: 'idle' as PlaybackStatus, voices: [] as SpeechSynthesisVoice[], isPremium, onLimitReached,
  });
  // Sinkronkan nilai terbaru ke ref (sebelum paint, sebelum event apa pun sempat terjadi).
  useLayoutEffect(() => {
    eng.current.words = words;
    eng.current.settings = settings;
    eng.current.voices = voices;
    eng.current.isPremium = isPremium;
    eng.current.onLimitReached = onLimitReached;
  });
  const speakRef = useRef<(pos: number) => void>(() => {});

  const setStat = (s: PlaybackStatus) => { eng.current.status = s; setStatus(s); };

  const cancelAll = useCallback(() => {
    const e = eng.current;
    e.session++;
    if (e.timer) { clearTimeout(e.timer); e.timer = undefined; }
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  const buildOrder = useCallback(() => {
    const e = eng.current;
    const o = e.settings.shuffle ? shuffled(e.words.length) : Array.from({ length: e.words.length }, (_, i) => i);
    e.order = o;
    setOrder(o);
  }, []);

  const stopInternal = useCallback((resetPos = true) => {
    cancelAll();
    eng.current.repeat = 0;
    if (resetPos) { eng.current.pos = 0; setPosition(0); }
    setStat('idle');
  }, [cancelAll]);

  const speakAt = useCallback((pos: number) => {
    const e = eng.current;
    const item = e.words[e.order[pos]];
    if (!item) { stopInternal(); return; }
    e.pos = pos;
    setPosition(pos);

    const session = ++e.session;
    const u = new SpeechSynthesisUtterance(item.word);
    const lang = item.lang || e.settings.lang;
    u.lang = lang;
    u.rate = e.settings.rate;
    const voice = e.voices.find((v) => v.voiceURI === e.settings.voiceURI);
    if (voice && voice.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase())) u.voice = voice;

    const after = (fn: () => void) => {
      e.timer = window.setTimeout(() => { e.timer = undefined; if (e.session === session && e.status === 'playing') fn(); }, e.settings.pauseDuration);
    };

    u.onend = () => {
      if (e.session !== session || e.status !== 'playing') return;
      e.repeat++;
      if (e.repeat < (e.settings.repeatEach || 1)) { after(() => speakRef.current(pos)); return; }
      e.repeat = 0;
      after(() => {
        const nextPos = pos + 1;
        if (nextPos < e.order.length) { speakRef.current(nextPos); return; }
        if (!e.settings.loop) { stopInternal(); return; }
        if (e.settings.shuffle) buildOrder();
        speakRef.current(0);
      });
    };
    u.onerror = (ev) => {
      if (e.session !== session) return;
      if (ev.error === 'interrupted' || ev.error === 'canceled') return;
      stopInternal(false);
    };
    window.speechSynthesis.speak(u);
  }, [buildOrder, stopInternal]);
  useLayoutEffect(() => { speakRef.current = speakAt; }, [speakAt]);

  /** Mulai bicara di posisi tertentu (jeda singkat agar cancel() sebelumnya tuntas — quirk Chrome). */
  const startAt = useCallback((pos: number) => {
    const e = eng.current;
    if (!supported || e.words.length === 0) return;
    if (!e.isPremium && readPlayTime() >= FREE_DAILY_PLAY_SECONDS) { e.onLimitReached?.(); return; }
    cancelAll();
    e.repeat = 0;
    setStat('playing');
    const session = e.session;
    e.timer = window.setTimeout(() => { e.timer = undefined; if (e.session === session) speakAt(pos); }, 40);
  }, [cancelAll, speakAt, supported]);

  const play = useCallback(() => {
    buildOrder();
    startAt(0);
  }, [buildOrder, startAt]);

  const pause = useCallback(() => {
    if (eng.current.status !== 'playing') return;
    cancelAll();
    setStat('paused');
  }, [cancelAll]);

  const resume = useCallback(() => {
    if (eng.current.status !== 'paused') return;
    startAt(eng.current.pos);
  }, [startAt]);

  const stop = useCallback(() => stopInternal(), [stopInternal]);

  const next = useCallback(() => {
    const e = eng.current;
    if (!e.words.length) return;
    if (e.order.length !== e.words.length) buildOrder();
    let p = e.pos + 1;
    if (p >= e.order.length) { if (!e.settings.loop && e.status !== 'idle') { stopInternal(); return; } p = 0; }
    setPosition(p); e.pos = p;
    if (e.status === 'idle') { startAt(p); return; }
    if (e.status === 'paused') { setStat('paused'); return; }
    startAt(p);
  }, [buildOrder, startAt, stopInternal]);

  const previous = useCallback(() => {
    const e = eng.current;
    if (!e.words.length) return;
    if (e.order.length !== e.words.length) buildOrder();
    const p = e.pos - 1 < 0 ? (e.settings.loop ? e.order.length - 1 : 0) : e.pos - 1;
    setPosition(p); e.pos = p;
    if (e.status === 'paused') return;
    startAt(p);
  }, [buildOrder, startAt]);

  /** Lompat ke kata tertentu (berdasarkan indeks di daftar asli). */
  const jumpTo = useCallback((wordIndex: number) => {
    const e = eng.current;
    if (e.order.length !== e.words.length) buildOrder();
    const p = Math.max(0, e.order.indexOf(wordIndex));
    e.pos = p; setPosition(p);
    startAt(p);
  }, [buildOrder, startAt]);

  const updateSettings = useCallback((patch: Partial<PlaybackSettings>) => {
    setRawSettings((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  // Daftar kata berubah → hentikan & susun ulang.
  const wordsKey = useMemo(() => words.map((w) => `${w.lang ?? ''}|${w.word}`).join('\n'), [words]);
  useEffect(() => {
    stopInternal();
    const o = Array.from({ length: words.length }, (_, i) => i);
    eng.current.order = o;
    setOrder(o);
  }, [wordsKey]);

  // Suara tersedia
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener('voiceschanged', update);
    return () => synth.removeEventListener('voiceschanged', update);
  }, [supported]);

  // Pencatat durasi main + batas harian (akun gratis) + sleep timer
  useEffect(() => {
    if (status !== 'playing') return;
    let last = Date.now();
    let acc = 0;
    let sleepLeft = eng.current.settings.sleepTimer > 0 ? eng.current.settings.sleepTimer * 60 : 0;
    if (sleepLeft) setSleepRemaining(sleepLeft);
    const id = window.setInterval(() => {
      const now = Date.now();
      const dt = (now - last) / 1000;
      last = now;
      acc += dt;
      if (acc >= 1) {
        const whole = Math.floor(acc);
        acc -= whole;
        const total = readPlayTime() + whole;
        writePlayTime(total);
        setTotalPlayTime(total);
        if (!eng.current.isPremium && total >= FREE_DAILY_PLAY_SECONDS) {
          stopInternal(false);
          eng.current.onLimitReached?.();
          return;
        }
      }
      if (sleepLeft) {
        sleepLeft = Math.max(0, sleepLeft - dt);
        setSleepRemaining(Math.ceil(sleepLeft));
        if (sleepLeft <= 0) { stopInternal(); setSleepRemaining(0); }
      }
    }, 500);
    return () => { clearInterval(id); if (!sleepLeft) setSleepRemaining(0); };
  }, [status, stopInternal]);

  useEffect(() => () => { cancelAll(); }, [cancelAll]);

  const currentWordIndex = order.length ? order[position] ?? 0 : 0;
  const current = status !== 'idle' ? words[currentWordIndex] ?? null : null;

  return {
    supported, status, settings, updateSettings, voices, sleepRemaining, totalPlayTime,
    position, total: words.length, currentWordIndex, currentWord: current?.word ?? null, currentLang: current?.lang,
    play, pause, resume, stop, next, previous, jumpTo,
  };
}
