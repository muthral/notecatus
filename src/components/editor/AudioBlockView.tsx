// src/components/editor/AudioBlockView.tsx
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Languages, Loader2, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { speakOnce } from '@/utils/speak';
import { useT } from '@/i18n';
import { useToast } from '@/components/ui/toast';
import { translateText } from '@/services/translate';
import { MAX_TRANSLATION_BLOCKS, MAX_WORD_BLOCKS } from '@/lib/limits';
import { countBlocks } from '@/utils/notebookDoc';

const COLORS: Record<string, string> = {
  vocabulary: 'bg-accent text-accent-foreground border-primary/20',
  translation: 'bg-sand text-foreground border-border',
  custom: 'bg-muted text-foreground border-border',
};

/** Posisi semua blok audio di dokumen (berurutan). */
function blockPositions(editor: NodeViewProps['editor']) {
  const list: { pos: number; node: any }[] = [];
  editor.state.doc.descendants((node, pos) => { if (node.type.name === 'audioBlock') list.push({ pos, node }); });
  return list;
}

export default function AudioBlockView({ node, updateAttributes, editor, getPos, selected, extension }: NodeViewProps) {
  const t = useT();
  const toast = useToast();
  const [translating, setTranslating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState<string>(node.attrs.word || '');
  const inputRef = useRef<HTMLInputElement>(null);
  const editable = editor.isEditable;

  const type: string = node.attrs.audioType || 'vocabulary';
  const lang: string = node.attrs.lang || '';
  const word: string = node.attrs.word || '';
  const pairId: string = node.attrs.pairId || '';

  // Bahasa terjemahan notebook diberikan editor lewat opsi extension.
  const targetLang: string = (extension.options as any)?.getTargetLang?.() || 'id-ID';

  useEffect(() => { if (!editing) setText(word); }, [word, editing]);

  const preview = useCallback((e?: React.SyntheticEvent) => {
    e?.stopPropagation(); e?.preventDefault();
    const w = (editing ? text : word).trim();
    if (w) speakOnce(w, lang);
  }, [editing, text, word, lang]);

  const startEdit = useCallback(() => {
    if (!editable) return;
    setEditing(true);
    setText(word);
    requestAnimationFrame(() => { inputRef.current?.focus(); inputRef.current?.select(); });
  }, [editable, word]);

  useEffect(() => { if (selected && editable && !editing && !word) startEdit(); }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = useCallback((value: string) => {
    const v = value.replace(/\s+/g, ' ').trim();
    setEditing(false);
    if (v !== word) updateAttributes({ word: v });
    return v;
  }, [word, updateAttributes]);

  const goNext = useCallback((value: string) => {
    const v = commit(value);
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (pos === undefined) return;
    requestAnimationFrame(() => {
      const list = blockPositions(editor);
      const idx = list.findIndex((b) => b.pos === pos);
      const next = list[idx + 1];
      if (next) { editor.chain().setNodeSelection(next.pos).run(); return; }
      if (!v) return;
      if (countBlocks(editor.getJSON()).words >= MAX_WORD_BLOCKS) { toast(t('Limit reached: a notebook can have at most {n} word blocks.', { n: MAX_WORD_BLOCKS }), 'error'); return; }
      const pid = `pair-${Date.now()}`;
      editor.chain().insertContentAt(editor.state.doc.content.size, {
        type: 'paragraph',
        content: [{ type: 'text', text: ' ' }, { type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary', lang: type === 'translation' ? '' : lang, pairId: pid } }, { type: 'text', text: ' ' }],
      }).run();
      requestAnimationFrame(() => {
        const after = blockPositions(editor);
        const last = after[after.length - 1];
        if (last) editor.chain().setNodeSelection(last.pos).run();
      });
    });
  }, [commit, editor, getPos, lang, type]);

  // Apakah kata ini sudah punya terjemahan? Jika belum, tampilkan tombol "tambah terjemahan".
  const hasTranslation = (() => {
    if (type !== 'vocabulary' || !pairId) return true;
    let found = false;
    editor.state.doc.descendants((n) => { if (n.type.name === 'audioBlock' && n.attrs.audioType === 'translation' && n.attrs.pairId === pairId) found = true; });
    return found;
  })();

  /** Tambah terjemahan otomatis (gratis) untuk blok ini; bisa diedit setelahnya. Gagal → blok kosong untuk diketik manual. */
  const addTranslation = async (e: React.MouseEvent) => {
    e.stopPropagation(); e.preventDefault();
    if (translating) return;
    if (countBlocks(editor.getJSON()).translations >= MAX_TRANSLATION_BLOCKS) { toast(t('Limit reached: a notebook can have at most {n} translation blocks.', { n: MAX_TRANSLATION_BLOCKS }), 'error'); return; }
    const pid = pairId || `pair-${Date.now()}`;
    setTranslating(true);
    const out = word ? await translateText(word, lang || 'en-US', targetLang) : null;
    setTranslating(false);
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (pos === undefined) return;
    const chain = editor.chain();
    if (!pairId) chain.command(({ tr }) => { tr.setNodeAttribute(pos, 'pairId', pid); return true; });
    chain.insertContentAt(pos + node.nodeSize, [{ type: 'text', text: ' ' }, { type: 'audioBlock', attrs: { word: out ?? '', audioType: 'translation', lang: targetLang, pairId: pid } }]).run();
    if (!out) {
      if (word) toast(t('Could not translate. You can type it manually.'), 'error');
      requestAnimationFrame(() => {
        const tr = blockPositions(editor).find((b) => b.node.attrs.audioType === 'translation' && b.node.attrs.pairId === pid);
        if (tr) editor.chain().setNodeSelection(tr.pos).run();
      });
    }
  };

  return (
    <NodeViewWrapper
      as="span"
      data-selected={selected ? 'true' : undefined}
      className={cn(
        'audio-block-wrapper relative mx-0.5 inline-flex h-[26px] select-none items-center gap-1 rounded-md border px-2 align-middle text-sm',
        COLORS[type] ?? COLORS.vocabulary,
        selected && !editing && 'ring-2 ring-ring',
        editable ? 'cursor-text' : 'cursor-pointer'
      )}
      style={{ top: -2 }}
      onClick={() => (editable ? startEdit() : preview())}
    >
      {editing ? (
        <input
          ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => commit(text)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); goNext(text); }
            else if (e.key === 'Escape') { e.preventDefault(); setText(word); setEditing(false); editor.commands.focus(); }
            e.stopPropagation();
          }}
          className="m-0 h-[22px] w-auto min-w-[56px] border-none bg-transparent p-0 text-sm text-inherit outline-none"
          style={{ width: `${Math.max(text.length + 1, 6)}ch`, maxWidth: 220 }}
          aria-label={type === 'translation' ? t('Type translation') : t('Type word')}
          placeholder={type === 'translation' ? t('translation') : t('word')}
          maxLength={200}
        />
      ) : (
        <span className={cn('min-w-[40px] max-w-[220px] truncate', !word && 'italic opacity-60')}>{word || (type === 'translation' ? t('translation') : t('word'))}</span>
      )}
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={preview} title={t('Listen')} aria-label={`${t('Listen')} ${word}`}
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded opacity-60 hover:opacity-100"><Volume2 className="h-3 w-3" /></button>
      {editable && !hasTranslation && (
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={addTranslation} title={t('Add translation')} aria-label={t('Add translation')}
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded opacity-50 hover:opacity-100">{translating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Languages className="h-3 w-3" />}</button>
      )}
    </NodeViewWrapper>
  );
}
