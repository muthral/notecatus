// src/utils/parseAudioBlocks.ts

export interface AudioWord {
  word: string;
  lang?: string;
}

/** Kata diputar sesuai urutan di dokumen (pasangan kata→arti otomatis bergantian, tidak bisa tergeser). */
export function parseAudioBlocks(content: any): AudioWord[] {
  const out: AudioWord[] = [];
  const walk = (node: any) => {
    if (!node) return;
    if (node.type === 'audioBlock') {
      const word = (node.attrs?.word || '').trim();
      if (word) out.push({ word, lang: node.attrs?.lang || undefined });
    }
    node.content?.forEach(walk);
  };
  walk(content);
  return out;
}

/** Jumlah blok yang dijadikan soal quiz: kata (vocabulary) dan blok bebas (custom); terjemahan hanya jadi petunjuk. */
export function countQuestions(content: any): number {
  let n = 0;
  const walk = (node: any) => {
    if (!node) return;
    if (node.type === 'audioBlock' && node.attrs?.audioType !== 'translation' && (node.attrs?.word || '').trim()) n++;
    node.content?.forEach(walk);
  };
  walk(content);
  return n;
}

export const MIN_QUIZ_QUESTIONS = 5;
