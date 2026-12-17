// Mengubah hasil OCR menjadi daftar kosakata.
export interface OcrWord { text: string; confidence: number }
export interface OcrLine { text: string; confidence: number; words: OcrWord[] }
export interface ScanWord { word: string; context: string }

const STOP: Record<string, string> = {
  en: 'the and for are but not you all any can had her was our out has him his how who did its she too with that this from they have been were said each which their will would there what about when your them these than then into more some could other after first well also only over such here just like very even most made many much must where those through before because while should being between both under again still never every might another',
  id: 'yang dan di ke dari itu ini dengan untuk pada adalah dalam tidak akan juga atau saya kamu dia kami kita mereka ada oleh sudah telah bisa dapat lebih sangat seperti karena sebagai namun tetapi jika maka hanya masih belum sedang harus agar saat ketika setelah sebelum antara tentang bahwa serta lalu pun lah kah nya',
  de: 'der die das und ist nicht ein eine einen einem einer eines mit auf für von zu den dem des im in an als auch sich war sind aber wie wir sie ich er es du ihr nur noch dann wenn oder bei nach aus über um mehr schon wird wurde hat haben hatte kann dass dass diese dieser dieses',
  es: 'que los las del por con una uno unos unas para como pero sus más fue son era está este esta esto ese esa eso muy sin sobre también hasta donde cuando entre todo todos ella ellos nos les',
  fr: 'les des une que qui dans pour pas sur avec par mais plus est sont était cette ces son ses aux ils elle elles nous vous leur leurs comme tout tous fait être avoir très aussi sans sous entre',
  it: 'che non per una con del della dei delle gli nel nella sono come più anche era questo questa suo sua loro ma se tutto tutti essere avere molto senza tra fra sul sulla',
  pt: 'que não uma para com por mais dos das como mas foi são era está este esta isso muito sem sobre também até onde quando entre todo todos ela eles nos seu sua',
};
const stopSets: Record<string, Set<string>> = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v.split(/\s+/))]));

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const WORD = /^\p{L}[\p{L}'’-]*\p{L}$/u;

const trimEdges = (s: string) => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const clip = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function extractVocabulary(lines: OcrLine[], langCode: string, opts: { minConfidence?: number; max?: number } = {}): ScanWord[] {
  const lang = langCode.split('-')[0].toLowerCase();
  const minConf = opts.minConfidence ?? 55;
  const max = opts.max ?? 200;
  const seen = new Set<string>();
  const out: ScanWord[] = [];
  const push = (word: string, line: string) => {
    const key = word.toLowerCase();
    if (seen.has(key) || out.length >= max) return;
    seen.add(key);
    out.push({ word, context: clip(line.trim()) });
  };

  // Bahasa tanpa spasi antar kata: pakai Intl.Segmenter.
  if (['ja', 'zh', 'ko'].includes(lang) && typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new (Intl as any).Segmenter(lang, { granularity: 'word' });
    for (const line of lines) {
      if (line.confidence < 50) continue;
      for (const s of seg.segment(line.text) as Iterable<{ segment: string; isWordLike?: boolean }>) {
        const w = s.segment.trim();
        if (s.isWordLike && CJK.test(w) && !/\d/.test(w)) push(w, line.text);
      }
    }
    return out;
  }

  const stop = stopSets[lang] ?? new Set<string>();
  // Tokenisasi per baris, sambungkan kata yang terpotong tanda hubung di akhir baris.
  const tokens: { text: string; conf: number; line: string; lineStart: boolean }[] = [];
  lines.forEach((line) => {
    const words = line.words.filter((w) => w.text.trim());
    words.forEach((w, i) => tokens.push({ text: w.text.trim(), conf: w.confidence, line: line.text, lineStart: i === 0 }));
  });
  for (let i = 0; i < tokens.length; i++) {
    let tk = tokens[i];
    if (/[A-Za-z\p{L}]-$/u.test(tk.text) && tokens[i + 1] && tokens[i + 1].lineStart) {
      tk = { ...tk, text: tk.text.slice(0, -1) + tokens[i + 1].text, conf: Math.min(tk.conf, tokens[i + 1].conf) };
      i++;
    }
    const prev = tokens[i - 1];
    const sentenceStart = tk.lineStart || !prev || /[.!?…"”»]$/.test(prev.text);
    const w = trimEdges(tk.text);
    if (tk.conf < minConf || !WORD.test(w) || /\d/.test(w) || w.length < 3) continue;
    const isCapital = w[0] !== w[0].toLowerCase() && w.slice(1) === w.slice(1).toLowerCase();
    if (lang !== 'de' && isCapital && !sentenceStart) continue; // nama diri di tengah kalimat
    const display = lang === 'de' ? (w === w.toUpperCase() ? w.toLowerCase() : w) : w.toLowerCase();
    if (stop.has(display.toLowerCase())) continue;
    push(display, tk.line);
  }
  return out;
}
