// Terjemahan otomatis GRATIS (tanpa API berbayar): MyMemory sebagai utama, Lingva (Google Translate open-source) sebagai cadangan.
// Hasil dicache di perangkat agar hemat kuota dan cepat.
const CACHE_KEY = 'vk-translate-cache';
const CACHE_MAX = 3000;
const TIMEOUT_MS = 8000;
const MYMEMORY_EMAIL = (import.meta.env.VITE_MYMEMORY_EMAIL as string | undefined) || ''; // opsional: menaikkan kuota harian MyMemory
const LINGVA_HOSTS = ['https://lingva.ml', 'https://lingva.thedaviddelta.com'];

type Cache = Record<string, string>;
function readCache(): Cache { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { return {}; } }
function writeCache(c: Cache) {
  try {
    const keys = Object.keys(c);
    if (keys.length > CACHE_MAX) keys.slice(0, keys.length - CACHE_MAX).forEach((k) => delete c[k]);
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch { /* penuh / mode privat */ }
}

const base = (code: string) => code.split('-')[0].toLowerCase();
/** Kode bahasa untuk MyMemory (menerima ISO / RFC3066). */
const myMemoryCode = (code: string) => (code === 'zh-CN' ? 'zh-CN' : base(code));
/** Kode bahasa untuk Lingva. */
const lingvaCode = (code: string) => (base(code) === 'zh' ? 'zh' : base(code));

const decode = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&apos;/g, "'").trim();

async function fetchJson(url: string): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

async function viaMyMemory(text: string, from: string, to: string): Promise<string | null> {
  const q = encodeURIComponent(text);
  const de = MYMEMORY_EMAIL ? `&de=${encodeURIComponent(MYMEMORY_EMAIL)}` : '';
  const data = await fetchJson(`https://api.mymemory.translated.net/get?q=${q}&langpair=${myMemoryCode(from)}|${myMemoryCode(to)}${de}`);
  const status = Number(data?.responseStatus);
  const out = data?.responseData?.translatedText;
  if (status !== 200 || typeof out !== 'string' || !out.trim()) return null;
  if (/MYMEMORY WARNING|INVALID|QUERY LENGTH|PLEASE SELECT/i.test(out)) return null; // kuota habis / permintaan ditolak
  return decode(out);
}

async function viaLingva(text: string, from: string, to: string): Promise<string | null> {
  for (const host of LINGVA_HOSTS) {
    try {
      const data = await fetchJson(`${host}/api/v1/${lingvaCode(from)}/${lingvaCode(to)}/${encodeURIComponent(text)}`);
      if (typeof data?.translation === 'string' && data.translation.trim()) return decode(data.translation);
    } catch { /* coba host berikutnya */ }
  }
  return null;
}

/** Terjemahkan satu kata/frasa. Mengembalikan null bila semua layanan gagal. */
export async function translateText(text: string, from: string, to: string): Promise<string | null> {
  const t = text.trim();
  if (!t || base(from) === base(to)) return null;
  const key = `${base(from)}|${base(to)}|${t.toLowerCase()}`;
  const cache = readCache();
  if (cache[key]) return cache[key];
  let out: string | null = await viaMyMemory(t, from, to).catch(() => null);
  if (!out) out = await viaLingva(t, from, to);
  if (out) { cache[key] = out; writeCache(cache); }
  return out;
}

export interface TranslateItem { key: string; text: string }
export interface TranslateBatchResult { results: Record<string, string>; failed: string[] }

/** Terjemahkan banyak kata dengan konkurensi terbatas. onProgress(selesai, total). */
export async function translateMany(items: TranslateItem[], from: string, to: string, onProgress?: (done: number, total: number) => void, concurrency = 3): Promise<TranslateBatchResult> {
  const results: Record<string, string> = {};
  const failed: string[] = [];
  let next = 0; let done = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      const out = await translateText(item.text, from, to);
      if (out) results[item.key] = out; else failed.push(item.key);
      onProgress?.(++done, items.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return { results, failed };
}
