import { newPairId } from './notebookDoc';

/** Template kosakata: judul, lalu 5 nomor berisi blok kata, contoh, dan arti contoh. */
export function vocabTemplate(lang: string) {
  const text = (t: string, mark?: 'bold' | 'italic') => ({ type: 'text', text: t, ...(mark ? { marks: [{ type: mark }] } : {}) });
  const br = { type: 'hardBreak' };
  const p = (...content: object[]) => (content.length ? { type: 'paragraph', content } : { type: 'paragraph' });
  const entry = (n: number) => [
    p(text(`${n}. `), { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang, pairId: newPairId() } },
      text(' = translation'), br, text('ex: '), text('write an example here.', 'bold')),
    p(text('→ write the meaning of the example here.', 'italic'), ...(n === 2 ? [br] : [])),
    ...(n === 1 || n === 3 || n === 4 ? [p()] : []),
  ];
  return { type: 'doc', content: [p(br, text('⭐ '), text('Title', 'bold'), br), ...[1, 2, 3, 4, 5].flatMap(entry), p(br, br), p(br, br, br, br)] };
}
