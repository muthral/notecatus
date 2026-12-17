// OCR di browser dengan Tesseract.js (gratis, tanpa server). Mesin & data bahasa diunduh otomatis saat pertama dipakai.
import type { OcrLine } from '@/utils/wordExtract';

const TESS_LANG: Record<string, string> = { en: 'eng', id: 'ind', de: 'deu', es: 'spa', fr: 'fra', it: 'ita', pt: 'por', ru: 'rus', ja: 'jpn', ko: 'kor', zh: 'chi_sim', ar: 'ara' };
export const tesseractLang = (code: string) => TESS_LANG[code.split('-')[0].toLowerCase()] ?? 'eng';

export type OcrStage = 'engine' | 'language' | 'reading';
export interface OcrProgress { stage: OcrStage; progress: number }

/** Perkecil (maks 2000px), ubah ke abu-abu, dan regangkan kontras agar OCR lebih akurat. */
export async function prepareImage(blob: Blob, maxSide = 2000): Promise<HTMLCanvasElement> {
  const bmp = 'createImageBitmap' in window
    ? await createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions)
    : await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); });
  const w0 = 'width' in bmp ? bmp.width : (bmp as any).naturalWidth;
  const h0 = 'height' in bmp ? bmp.height : (bmp as any).naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w0 * scale); canvas.height = Math.round(h0 * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp as CanvasImageSource, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0; d[i] = d[i + 1] = d[i + 2] = g; if (g < lo) lo = g; if (g > hi) hi = g; }
  const range = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) { const v = ((d[i] - lo) * 255) / range; d[i] = d[i + 1] = d[i + 2] = v; }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

const stageOf = (status: string): OcrStage => (/recogniz/i.test(status) ? 'reading' : /language|traineddata/i.test(status) ? 'language' : 'engine');

export async function recognize(image: Blob, langCode: string, onProgress?: (p: OcrProgress) => void): Promise<OcrLine[]> {
  const canvas = await prepareImage(image);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(tesseractLang(langCode), 1, {
    logger: (m: { status: string; progress: number }) => onProgress?.({ stage: stageOf(m.status), progress: m.progress }),
  });
  try {
    const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
    const lines: OcrLine[] = [];
    (data.blocks ?? []).forEach((b) => b.paragraphs.forEach((p) => p.lines.forEach((l) => {
      lines.push({ text: l.text.replace(/\s+/g, ' ').trim(), confidence: l.confidence, words: l.words.map((w) => ({ text: w.text, confidence: w.confidence })) });
    })));
    return lines.filter((l) => l.text);
  } finally { await worker.terminate(); }
}
