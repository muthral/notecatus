import { useState } from 'react';
import { Bold, ClipboardPaste, Italic, Plus } from 'lucide-react';
import type { Editor } from '@tiptap/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import LangSelect from './LangSelect';
import BulkAddModal from './BulkAddModal';
import type { NotebookMode } from '@/types';

interface Props {
  editor: Editor | null;
  mode: NotebookMode;
  sourceLang: string; targetLang: string; globalLang: string;
  onSourceLangChange?: (l: string) => void;
  onTargetLangChange?: (l: string) => void;
  onGlobalLangChange?: (l: string) => void;
}

/** Ubah atribut lang semua blok yang cocok dalam satu transaksi. */
function setLang(editor: Editor, lang: string, only?: 'vocabulary' | 'translation') {
  const { state, view } = editor;
  const tr = state.tr;
  let changed = false;
  state.doc.descendants((node, pos) => {
    if (node.type.name === 'audioBlock' && (!only || node.attrs.audioType === only)) { tr.setNodeAttribute(pos, 'lang', lang); changed = true; }
  });
  if (changed) view.dispatch(tr);
}

const space = { type: 'text', text: ' ' };
const isEmptyRow = (p: any) =>
  p.type === 'paragraph' && (p.content ?? []).every((c: any) => (c.type === 'text' && !c.text.trim()) || (c.type === 'audioBlock' && !(c.attrs?.word || '').trim()));

export default function Toolbar({ editor, mode, sourceLang, targetLang, globalLang, onSourceLangChange, onTargetLangChange, onGlobalLangChange }: Props) {
  const [bulk, setBulk] = useState(false);
  const [customLang, setCustomLang] = useState(globalLang || 'en-US');
  if (!editor) return null;

  const addOne = () => {
    if (mode === 'translate') {
      const pairId = `pair-${Date.now()}`;
      editor.chain().focus('end').insertContent([
        { type: 'paragraph', content: [space, { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: sourceLang, pairId } }, space, { type: 'audioBlock', attrs: { word: '', audioType: 'translation', lang: targetLang, pairId } }, space] },
      ]).run();
    } else if (mode === 'custom') {
      editor.chain().focus().insertAudioBlock('custom', customLang).run();
    } else {
      editor.chain().focus('end').insertContent([{ type: 'paragraph', content: [space, { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: globalLang, pairId: '' } }, space] }]).run();
    }
  };

  const bulkAdd = (rows: string[][]) => {
    const doc = editor.getJSON();
    const kept = (doc.content ?? []).filter((p: any) => !isEmptyRow(p));
    const stamp = Date.now();
    const made = rows.map((r, i) => {
      if (mode === 'translate') {
        const pairId = `pair-${stamp}-${i}`;
        return { type: 'paragraph', content: [space, { type: 'audioBlock', attrs: { word: r[0], audioType: 'vocabulary', lang: sourceLang, pairId } }, space, { type: 'audioBlock', attrs: { word: r[1] ?? '', audioType: 'translation', lang: targetLang, pairId } }, space] };
      }
      return { type: 'paragraph', content: [space, { type: 'audioBlock', attrs: { word: r[0], audioType: mode === 'custom' ? 'custom' : 'vocabulary', lang: mode === 'custom' ? customLang : globalLang, pairId: '' } }, space] };
    });
    editor.commands.setContent({ type: 'doc', content: [...kept, ...made] }, { emitUpdate: true });
  };

  const addLabel = mode === 'translate' ? 'Tambah pasangan' : mode === 'custom' ? 'Sisipkan blok suara' : 'Tambah kata';
  const fmt = (active: boolean) => cn('h-9 w-9', active && 'bg-accent text-accent-foreground');

  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-card p-2.5">
      <Button className="h-9 gap-1.5 font-bold" onClick={addOne}><Plus className="h-4 w-4" /> {addLabel}</Button>
      {mode !== 'custom' && <Button variant="outline" className="h-9 gap-1.5" onClick={() => setBulk(true)}><ClipboardPaste className="h-4 w-4" /> Tempel banyak</Button>}

      <span className="mx-1 hidden h-6 w-px bg-border sm:block" />

      {mode === 'focus' && (
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Bahasa
          <LangSelect label="Bahasa kata" value={globalLang} onChange={(l) => { onGlobalLangChange?.(l); setLang(editor, l); }} />
        </label>
      )}
      {mode === 'translate' && (
        <>
          <LangSelect label="Bahasa kata" value={sourceLang} onChange={(l) => { onSourceLangChange?.(l); setLang(editor, l, 'vocabulary'); }} />
          <span className="text-muted-foreground">→</span>
          <LangSelect label="Bahasa arti" value={targetLang} onChange={(l) => { onTargetLangChange?.(l); setLang(editor, l, 'translation'); }} />
        </>
      )}
      {mode === 'custom' && (
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Bahasa blok berikutnya
          <LangSelect label="Bahasa blok" value={customLang} onChange={setCustomLang} />
        </label>
      )}

      <div className="ml-auto flex items-center">
        <Button variant="ghost" size="icon" className={fmt(editor.isActive('bold'))} aria-label="Tebal" onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className={fmt(editor.isActive('italic'))} aria-label="Miring" onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></Button>
      </div>

      <BulkAddModal isOpen={bulk} mode={mode} onClose={() => setBulk(false)} onAdd={bulkAdd} />
    </div>
  );
}
