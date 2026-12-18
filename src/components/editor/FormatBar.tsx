import { useEditorState, type Editor } from '@tiptap/react';
import { Bold, Italic, Underline, List, ListOrdered, Undo2, Redo2, AudioLines } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useT } from '@/i18n';
import { MAX_WORD_BLOCKS } from '@/lib/limits';
import { countBlocks, newPairId } from '@/utils/notebookDoc';
import { cn } from '@/lib/utils';

export default function FormatBar({ editor, lang }: { editor: Editor; lang: string }) {
  const t = useT();
  const toast = useToast();
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const { from, to, $from, $to } = e.state.selection;
      return {
        bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'),
        ul: e.isActive('bulletList'), ol: e.isActive('orderedList'),
        undo: e.can().undo(), redo: e.can().redo(),
        text: $from.sameParent($to) ? e.state.doc.textBetween(from, to).trim() : '',
      };
    },
  });
  const run = () => editor.chain().focus();

  /** Teks yang diseleksi (satu baris) menjadi blok kata berbunyi. */
  const toBlock = () => {
    if (countBlocks(editor.getJSON()).words >= MAX_WORD_BLOCKS) { toast(t('Limit reached: a notebook can have at most {n} word blocks.', { n: MAX_WORD_BLOCKS }), 'error'); return; }
    const { from, to } = editor.state.selection;
    const raw = editor.state.doc.textBetween(from, to);
    const start = from + raw.length - raw.trimStart().length; // spasi di tepi seleksi dipertahankan
    const end = to - (raw.length - raw.trimEnd().length);
    run().insertContentAt({ from: start, to: end }, { type: 'audioBlock', attrs: { word: raw.trim(), audioType: 'vocabulary', lang, pairId: newPairId() } }).run();
  };

  const btn = (label: string, icon: React.ReactNode, onClick: () => void, active = false, disabled = false) => (
    <button type="button" key={label} title={label} aria-label={label} aria-pressed={active} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={cn('flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg hover:bg-muted disabled:opacity-35', active && 'bg-muted text-primary')}>{icon}</button>
  );
  const icon = 'h-4 w-4';

  return (
    <div className="flex items-center gap-0.5 overflow-x-auto border-b bg-card px-2 py-1.5">
      {btn(t('Undo'), <Undo2 className={icon} />, () => run().undo().run(), false, !s.undo)}
      {btn(t('Redo'), <Redo2 className={icon} />, () => run().redo().run(), false, !s.redo)}
      <span className="mx-1 h-5 w-px shrink-0 bg-border" />
      {btn(t('Bold'), <Bold className={icon} />, () => run().toggleBold().run(), s.bold)}
      {btn(t('Italic'), <Italic className={icon} />, () => run().toggleItalic().run(), s.italic)}
      {btn(t('Underline'), <Underline className={icon} />, () => run().toggleUnderline().run(), s.underline)}
      {['1', '2', '3'].map((c) => btn(`${t('Highlight')} ${c}`, <span className={`hl-${c} h-5 w-5 rounded border`} />,
        () => (editor.isActive('highlight', { color: c }) ? run().unsetMark('highlight').run() : run().setMark('highlight', { color: c }).run())))}
      <span className="mx-1 h-5 w-px shrink-0 bg-border" />
      {btn(t('Bullet list'), <List className={icon} />, () => run().toggleBulletList().run(), s.ul)}
      {btn(t('Numbered list'), <ListOrdered className={icon} />, () => run().toggleOrderedList().run(), s.ol)}
      {s.text && (
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={toBlock}
          className="ml-1 flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"><AudioLines className={icon} /> {t('Make word block')}</button>
      )}
    </div>
  );
}
