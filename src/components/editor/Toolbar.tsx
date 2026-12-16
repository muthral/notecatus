import { useState } from 'react';
import { ClipboardPaste, Languages, Plus } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { Button } from '@/components/ui/button';
import LangSelect from './LangSelect';
import BulkAddModal from './BulkAddModal';
import { useT } from '@/i18n';

interface Props {
  editor: Editor | null;
  sourceLang: string;
  targetLang: string;
  onSourceLangChange: (l: string) => void;
  onTargetLangChange: (l: string) => void;
}

const space = { type: 'text', text: ' ' };
const isEmptyRow = (p: any) =>
  p.type === 'paragraph' && (p.content ?? []).every((c: any) => (c.type === 'text' && !c.text.trim()) || (c.type === 'audioBlock' && !(c.attrs?.word || '').trim()));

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

export default function Toolbar({ editor, sourceLang, targetLang, onSourceLangChange, onTargetLangChange }: Props) {
  const t = useT();
  const [bulk, setBulk] = useState(false);
  if (!editor) return null;

  const row = (word: string, translation: string | undefined, pid: string) => ({
    type: 'paragraph',
    content: [
      space, { type: 'audioBlock', attrs: { word, audioType: 'vocabulary', lang: sourceLang, pairId: pid } }, space,
      ...(translation !== undefined ? [{ type: 'audioBlock', attrs: { word: translation, audioType: 'translation', lang: targetLang, pairId: pid } }, space] : []),
    ],
  });

  const addOne = () => {
    editor.chain().focus('end').insertContent([row('', undefined, `pair-${Date.now()}`)]).run();
    requestAnimationFrame(() => {
      let last = -1;
      editor.state.doc.descendants((n, pos) => { if (n.type.name === 'audioBlock' && n.attrs.audioType !== 'translation') last = pos; });
      if (last >= 0) editor.chain().setNodeSelection(last).run();
    });
  };

  const bulkAdd = (rows: string[][]) => {
    const kept = (editor.getJSON().content ?? []).filter((p: any) => !isEmptyRow(p));
    const stamp = Date.now();
    editor.commands.setContent({ type: 'doc', content: [...kept, ...rows.map((r, i) => row(r[0], r[1], `pair-${stamp}-${i}`))] }, { emitUpdate: true });
  };

  // Tambahkan blok terjemahan kosong ke semua kata yang belum punya.
  const addTranslationToAll = () => {
    const have = new Set<string>();
    editor.state.doc.descendants((n) => { if (n.type.name === 'audioBlock' && n.attrs.audioType === 'translation') have.add(n.attrs.pairId); });
    const targets: { pos: number; size: number; pid: string; fix: boolean }[] = [];
    let i = 0;
    editor.state.doc.descendants((n, pos) => {
      if (n.type.name !== 'audioBlock' || n.attrs.audioType === 'translation') return;
      const pid = n.attrs.pairId || `pair-${Date.now()}-${i++}`;
      if (!have.has(pid)) targets.push({ pos, size: n.nodeSize, pid, fix: !n.attrs.pairId });
    });
    if (!targets.length) return;
    const tr = editor.state.tr;
    targets.sort((a, b) => b.pos - a.pos).forEach((t) => {
      const { schema } = editor;
      tr.insert(t.pos + t.size, [schema.text(' '), schema.nodes.audioBlock.create({ word: '', audioType: 'translation', lang: targetLang, pairId: t.pid })]);
      if (t.fix) tr.setNodeAttribute(t.pos, 'pairId', t.pid);
    });
    editor.view.dispatch(tr);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-card p-3">
      <Button className="h-9 gap-1.5 font-semibold" onClick={addOne}><Plus className="h-4 w-4" /> {t('Add word')}</Button>
      <Button variant="outline" className="h-9 gap-1.5" onClick={() => setBulk(true)}><ClipboardPaste className="h-4 w-4" /> {t('Paste list')}</Button>
      <Button variant="outline" className="h-9 gap-1.5" onClick={addTranslationToAll} title={t('Add a translation box to every row')}><Languages className="h-4 w-4" /> {t('Add translations')}</Button>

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
