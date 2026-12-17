// Operasi murni pada dokumen notebook (JSON ProseMirror/Tiptap). Mudah diuji tanpa editor.
type N = any;

const space = (): N => ({ type: 'text', text: ' ' });
export const newPairId = () => `pair-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const isBlock = (n: N) => n?.type === 'audioBlock';
const wordOf = (n: N): string => (n.attrs?.word || '').trim();

/** Baris kosong = hanya spasi dan blok tanpa kata. */
export function isEmptyRow(p: N): boolean {
  return p.type === 'paragraph' && (p.content ?? []).every((c: N) => (c.type === 'text' && !c.text.trim()) || (isBlock(c) && !wordOf(c)));
}

function mapBlocks(doc: N, fn: (b: N) => N): N {
  const walk = (node: N): N => {
    if (isBlock(node)) return fn(node);
    if (!node.content) return node;
    return { ...node, content: node.content.map(walk) };
  };
  return walk(doc);
}

/** Pastikan setiap blok kata (bukan terjemahan) punya pairId. */
export function ensurePairIds(doc: N): N {
  return mapBlocks(doc, (b) => (b.attrs?.audioType !== 'translation' && !b.attrs?.pairId ? { ...b, attrs: { ...b.attrs, pairId: newPairId() } } : b));
}

function translationPairIds(doc: N): Set<string> {
  const ids = new Set<string>();
  mapBlocks(doc, (b) => { if (b.attrs?.audioType === 'translation' && b.attrs?.pairId) ids.add(b.attrs.pairId); return b; });
  return ids;
}

export interface Untranslated { pairId: string; word: string; lang: string }

/** Blok kata berisi yang BELUM punya blok terjemahan. (Doc harus sudah lewat ensurePairIds.) */
export function findUntranslated(doc: N): Untranslated[] {
  const have = translationPairIds(doc);
  const out: Untranslated[] = [];
  mapBlocks(doc, (b) => {
    const a = b.attrs ?? {};
    if (a.audioType === 'vocabulary' && wordOf(b) && a.pairId && !have.has(a.pairId)) out.push({ pairId: a.pairId, word: wordOf(b), lang: a.lang || '' });
    return b;
  });
  return out;
}

/** Sisipkan blok terjemahan tepat setelah blok kata (di baris yang sama). Yang sudah punya terjemahan tidak disentuh. */
export function applyTranslations(doc: N, byPair: Record<string, string>, targetLang: string): N {
  const have = translationPairIds(doc);
  const walk = (node: N): N => {
    if (!node.content) return node;
    const content: N[] = [];
    for (const child of node.content) {
      if (isBlock(child)) {
        content.push(child);
        const a = child.attrs ?? {};
        const t = a.pairId ? byPair[a.pairId] : undefined;
        if (a.audioType === 'vocabulary' && t && !have.has(a.pairId)) {
          content.push(space(), { type: 'audioBlock', attrs: { word: t, audioType: 'translation', lang: targetLang, pairId: a.pairId } });
          have.add(a.pairId);
        }
      } else content.push(walk(child));
    }
    return { ...node, content };
  };
  return walk(doc);
}

/** Tukar isi (kata + bahasa) tiap pasangan kata↔terjemahan. Posisi blok tetap, jadi "book = buku" menjadi "buku = book". */
export function swapPairs(doc: N): { doc: N; swapped: number } {
  const vocab = new Map<string, N>();
  const trans = new Map<string, N>();
  mapBlocks(doc, (b) => {
    const { pairId, audioType } = b.attrs ?? {};
    if (pairId) { if (audioType === 'translation' && !trans.has(pairId)) trans.set(pairId, b); else if (audioType === 'vocabulary' && !vocab.has(pairId)) vocab.set(pairId, b); }
    return b;
  });
  const pairs = [...vocab.keys()].filter((id) => trans.has(id));
  const done = new Set<string>();
  const out = mapBlocks(doc, (b) => {
    const { pairId, audioType } = b.attrs ?? {};
    if (!pairId || !pairs.includes(pairId)) return b;
    const isV = audioType === 'vocabulary' && vocab.get(pairId) === b;
    const isT = audioType === 'translation' && trans.get(pairId) === b;
    if (!isV && !isT) return b;
    const other = isV ? trans.get(pairId)! : vocab.get(pairId)!;
    done.add(pairId);
    return { ...b, attrs: { ...b.attrs, word: other.attrs.word, lang: other.attrs.lang } };
  });
  return { doc: out, swapped: pairs.length };
}

export interface NewWord { word: string; translation?: string }

/** Tambahkan kata sebagai baris baru; baris kosong bawaan dibuang lebih dulu. */
export function appendWords(doc: N, words: NewWord[], sourceLang: string, targetLang?: string): N {
  const kept = (doc?.content ?? []).filter((p: N) => !isEmptyRow(p));
  const rows = words.map((w) => {
    const pid = newPairId();
    const content: N[] = [space(), { type: 'audioBlock', attrs: { word: w.word, audioType: 'vocabulary', lang: sourceLang, pairId: pid } }, space()];
    if (w.translation) content.push({ type: 'audioBlock', attrs: { word: w.translation, audioType: 'translation', lang: targetLang || '', pairId: pid } }, space());
    return { type: 'paragraph', content };
  });
  return { type: 'doc', content: [...kept, ...rows] };
}
