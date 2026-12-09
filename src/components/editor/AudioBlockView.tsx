// src/components/editor/AudioBlockView.tsx
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { speakOnce } from '@/utils/speak';

const FLAGS: Record<string, string> = {
  'en-US': '🇺🇸', 'de-DE': '🇩🇪', 'zh-CN': '🇨🇳', 'ja-JP': '🇯🇵', 'id-ID': '🇮🇩', 'es-ES': '🇪🇸',
  'fr-FR': '🇫🇷', 'it-IT': '🇮🇹', 'ru-RU': '🇷🇺', 'ar-SA': '🇸🇦', 'ko-KR': '🇰🇷', 'pt-BR': '🇧🇷',
};

const COLORS: Record<string, string> = {
  vocabulary: 'bg-accent text-accent-foreground border-primary/30',
  translation: 'bg-peach/40 text-foreground border-peach',
  custom: 'bg-sand text-foreground border-border',
};

/** Posisi semua blok audio di dokumen (berurutan). */
function blockPositions(editor: NodeViewProps['editor']) {
  const list: { pos: number; node: any }[] = [];
  editor.state.doc.descendants((node, pos) => { if (node.type.name === 'audioBlock') list.push({ pos, node }); });
  return list;
}

export default function AudioBlockView({ node, updateAttributes, editor, getPos, selected }: NodeViewProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState<string>(node.attrs.word || '');
  const inputRef = useRef<HTMLInputElement>(null);
  const editable = editor.isEditable;

  const type: string = node.attrs.audioType || 'vocabulary';
  const lang: string = node.attrs.lang || '';
  const word: string = node.attrs.word || '';

  useEffect(() => { if (!editing) setText(word); }, [word, editing]);

  const preview = useCallback((e?: React.SyntheticEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    const w = (editing ? text : word).trim();
    if (w) speakOnce(w, lang);
  }, [editing, text, word, lang]);

  const startEdit = useCallback(() => {
    if (!editable) return;
    setEditing(true);
    setText(word);
    requestAnimationFrame(() => { inputRef.current?.focus(); inputRef.current?.select(); });
  }, [editable, word]);

  // Blok kosong yang terpilih (mis. dari Enter di blok sebelumnya) langsung siap diketik.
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
    // Lanjut ke blok berikutnya; jika sudah di ujung dan kata terisi, tambah baris baru.
    requestAnimationFrame(() => {
      const list = blockPositions(editor);
      const idx = list.findIndex((b) => b.pos === pos);
      const next = list[idx + 1];
      if (next) { editor.chain().setNodeSelection(next.pos).run(); return; }
      if (!v) return;
      const isPair = type === 'translation';
      const mk = (t: string, pid: string) => ({ type: 'audioBlock', attrs: { word: '', audioType: t, lang: t === 'translation' ? lang : lang, pairId: pid } });
      const pid = `pair-${Date.now()}`;
      const nodes = isPair
        ? [{ type: 'text', text: ' ' }, { ...mk('vocabulary', pid), attrs: { word: '', audioType: 'vocabulary', lang: '', pairId: pid } }, { type: 'text', text: ' ' }, mk('translation', pid), { type: 'text', text: ' ' }]
        : [{ type: 'text', text: ' ' }, mk(type, ''), { type: 'text', text: ' ' }];
      editor.chain().insertContentAt(editor.state.doc.content.size, { type: 'paragraph', content: nodes }).run();
      requestAnimationFrame(() => {
        const after = blockPositions(editor);
        const target = isPair ? after[after.length - 2] : after[after.length - 1];
        if (target) editor.chain().setNodeSelection(target.pos).run();
      });
    });
  }, [commit, editor, getPos, lang, type]);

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
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => commit(text)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); goNext(text); }
            else if (e.key === 'Escape') { e.preventDefault(); setText(word); setEditing(false); editor.commands.focus(); }
            e.stopPropagation();
          }}
          className="m-0 h-[22px] w-auto min-w-[56px] border-none bg-transparent p-0 text-sm text-inherit outline-none"
          style={{ width: `${Math.max(text.length + 1, 6)}ch`, maxWidth: 220 }}
          aria-label="Ketik kata"
          placeholder="ketik kata"
          maxLength={200}
        />
      ) : (
        <span className={cn('min-w-[40px] max-w-[220px] truncate', !word && 'italic opacity-60')}>{word || 'ketik kata'}</span>
      )}
      {lang && <span className="text-xs leading-none" aria-hidden>{FLAGS[lang] || '🌐'}</span>}
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={preview} title="Dengarkan" aria-label={`Dengarkan ${word || 'kata'}`}
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded opacity-60 hover:opacity-100">
        <Volume2 className="h-3 w-3" />
      </button>
    </NodeViewWrapper>
  );
}
