import { vi } from 'vitest';

// Supabase palsu: semua query berhasil dengan data kosong, auth = tamu.
vi.mock('@/lib/supabase', () => {
  const result = { data: null, error: null, count: 0 };
  const chain: any = new Proxy(function () {}, {
    get: (_t, prop) => (prop === 'then' ? (res: any) => Promise.resolve(result).then(res) : chain),
    apply: () => chain,
  });
  return {
    supabase: {
      from: () => chain,
      rpc: () => chain,
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        signInWithPassword: async () => ({ data: {}, error: null }),
        signOut: async () => ({ error: null }),
      },
    },
  };
});

// Web Speech API palsu yang bisa dikendalikan test.
export const spoken: { text: string; lang: string; rate: number; end: () => void }[] = [];
class FakeUtterance {
  text: string; lang = ''; rate = 1; voice: unknown = null;
  onend: (() => void) | null = null; onerror: ((e: unknown) => void) | null = null;
  constructor(t: string) { this.text = t; }
}
(globalThis as any).SpeechSynthesisUtterance = FakeUtterance;
(window as any).speechSynthesis = {
  speak: (u: FakeUtterance) => spoken.push({ text: u.text, lang: u.lang, rate: u.rate, end: () => u.onend?.() }),
  cancel: () => {},
  getVoices: () => [],
  addEventListener: () => {},
  removeEventListener: () => {},
};
window.scrollTo = (() => {}) as any;
(window as any).matchMedia = (window as any).matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
