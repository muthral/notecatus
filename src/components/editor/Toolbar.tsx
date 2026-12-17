import { useState } from 'react';
import { ArrowLeftRight, ClipboardPaste, Languages, Loader2, Plus } from 'lucide-react';
import { NodeSelection } from '@tiptap/pm/state';
import type { Editor } from '@tiptap/react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useT } from '@/i18n';
import { translateMany } from '@/services/translate';
import { appendWords, applyTranslations, ensurePairIds, findUntranslated, isEmptyRow, newPairId, swapPairs } from '@/utils/notebookDoc';
import LangSelect from './LangSelect';
import BulkAddModal from './BulkAddModal';

interface Props {
  editor: Editor | null;
  sourceLang: string;
  targetLang: string;
  onSourceLangChange: (l: string) => void;
  onTargetLangChange: (l: string) => void;
  onSwapLangs: () => void;
}

/** Ubah bahasa semua blok dengan jenis tertentu dalam satu transaksi. */
function setLang(editor: Editor, lang: string, kind: 'vocabulary' | 'translation') {
  const tr = editor.state.tr;
  let changed = false;
  editor.state.doc.descendants((node, pos) => {
    const isKind = kind === 'translation' ? node.attrs.audioType === 'translation' : node.attrs.audioType !== 'translation';
    if (node.type.name === 'audioBlock' && isKind) { tr.setNodeAttribute(pos, 'lang', lang); changed = true; }
  });
  if (changed) editor.view.dispatch(tr);
}

const space = { type: 'text', text: ' ' };
const keepFocus = (e: React.MouseEvent) => e.preventDefault(); // tombol toolbar tidak boleh mencuri fokus/kursor dari editor

export default function Toolbar({ editor, sourceLang, targetLang, onSourceLangChange, onTargetLangChange, onSwapLangs }: Props) {
  const t = useT();
  const toast = useToast();
  const [bulk, setBulk] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  if (!editor) return null;

  const block = (word = '') => ({ type: 'audioBlock', attrs: { word, audioType: 'vocabulary', lang: sourceLang, pairId: newPairId() } });

  /** Tambah blok kata tepat di posisi kursor (satu baris boleh berisi beberapa blok). Tanpa kursor: baris baru di akhir. */
  const addOne = () => {
    if (editor.isFocused) {
      const sel = editor.state.selection;
      const at = sel instanceof NodeSelection ? sel.to : sel.to;
      editor.chain().focus().insertContentAt(at, [block(), space]).run();
      requestAnimationFrame(() => editor.chain().setNodeSelection(at).run());
      return;
    }
    editor.chain().focus('end').insertContent([{ type: 'paragraph', content: [space, block(), space] }]).run();
    requestAnimationFrame(() => {
      let last = -1;
      editor.state.doc.descendants((n, pos) => { if (n.type.name === 'audioBlock' && n.attrs.audioType !== 'translation') last = pos; });
      if (last >= 0) editor.chain().setNodeSelection(last).run();
    });
  };

  const bulkAdd = (rows: string[][]) => {
    const kept = (editor.getJSON().content ?? []).filter((p: any) => !isEmptyRow(p));
    const added = appendWords({ type: 'doc', content: [] }, rows.map((r) => ({ word: r[0], translation: r[1] })), sourceLang, targetLang);
    editor.commands.setContent({ type: 'doc', content: [...kept, ...added.content] }, { emitUpdate: true });
  };

  /** Tambah terjemahan otomatis (gratis) hanya untuk kata yang belum punya terjemahan. Hasilnya bisa diedit. */
  const addTranslations = async () => {
    if (progress) return;
    const pending = findUntranslated(ensurePairIds(editor.getJSON()));
    if (!pending.length) { toast(t('All words already have translations.'), 'info'); return; }
    setProgress({ done: 0, total: pending.length });
    try {
      const byLang = new Map<string, typeof pending>();
      pending.forEach((p) => { const k = p.lang || sourceLang; byLang.set(k, [...(byLang.get(k) ?? []), p]); });
      const results: Record<string, string> = {};
      let failed = 0; let doneBefore = 0;
      for (const [from, items] of byLang) {
        const r = await translateMany(items.map((i) => ({ key: i.pairId, text: i.word })), from, targetLang, (d) => setProgress({ done: doneBefore + d, total: pending.length }));
        Object.assign(results, r.results); failed += r.failed.length; doneBefore += items.length;
      }
      // Terapkan ke dokumen TERBARU (pengguna mungkin masih mengetik saat menunggu).
      const fresh = ensurePairIds(editor.getJSON());
      const wanted = new Set(findUntranslated(fresh).map((p) => p.pairId));
      const usable = Object.fromEntries(Object.entries(results).filter(([k]) => wanted.has(k)));
      const n = Object.keys(usable).length;
      if (n) editor.commands.setContent(applyTranslations(fresh, usable, targetLang), { emitUpdate: true });
      if (n) toast(t('{n} translations added', { n }));
      if (failed) toast(t('{n} words could not be translated. Check your connection and try again.', { n: failed }), 'error');
    } finally { setProgress(null); }
  };

  const swap = () => {
    const { doc, swapped } = swapPairs(editor.getJSON());
    if (!swapped) { toast(t('No word and translation pairs to swap.'), 'info'); return; }
    editor.commands.setContent(doc, { emitUpdate: true });
    onSwapLangs();
    toast(t('Swapped {n} pairs', { n: swapped }));
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-card p-3">
      <Button className="h-9 gap-1.5" onMouseDown={keepFocus} onClick={addOne}><Plus className="h-4 w-4" /> {t('Add word')}</Button>
      <Button variant="outline" className="h-9 gap-1.5" onMouseDown={keepFocus} onClick={() => setBulk(true)}><ClipboardPaste className="h-4 w-4" /> {t('Paste list')}</Button>
      <Button variant="outline" className="h-9 gap-1.5" onMouseDown={keepFocus} onClick={addTranslations} disabled={!!progress} title={t('Translate words that have no translation yet')}>
        {progress ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
        {progress ? t('Translating {a}/{b}', { a: progress.done, b: progress.total }) : t('Add translations')}
      </Button>
      <Button variant="outline" className="h-9 gap-1.5" onMouseDown={keepFocus} onClick={swap} title={t('Swap each word with its translation')}><ArrowLeftRight className="h-4 w-4" /> {t('Swap')}</Button>

      <div className="ml-auto flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t('Word language')}
          <LangSelect label={t('Word language')} value={sourceLang} onChange={(l) => { onSourceLangChange(l); setLang(editor, l, 'vocabulary'); }} />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t('Translation language')}
          <LangSelect label={t('Translation language')} value={targetLang} onChange={(l) => { onTargetLangChange(l); setLang(editor, l, 'translation'); }} />
        </label>
      </div>
      <BulkAddModal isOpen={bulk} onClose={() => setBulk(false)} onAdd={bulkAdd} />
    </div>
  );
}
