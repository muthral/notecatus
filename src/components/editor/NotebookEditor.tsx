// src/components/editor/NotebookEditor.tsx
import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { AudioBlock } from './AudioBlock';
import Toolbar from './Toolbar';
import FormatBar from './FormatBar';
import { Highlight } from './Highlight';
import { useT } from '@/i18n';

interface Props {
  content: any;
  onChange?: (json: any) => void;
  editable?: boolean;
  sourceLang?: string;
  targetLang?: string;
  onSourceLangChange?: (l: string) => void;
  onTargetLangChange?: (l: string) => void;
  onSwapLangs?: () => void;
  maxHeight?: string;
}

export default function NotebookEditor({
  content, onChange, editable = true, sourceLang = 'en-US', targetLang = 'id-ID',
  onSourceLangChange, onTargetLangChange, onSwapLangs, maxHeight = '62vh',
}: Props) {
  const t = useT();
  const targetRef = useRef(targetLang);
  useEffect(() => { targetRef.current = targetLang; }, [targetLang]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight,
      Placeholder.configure({ placeholder: t('Start typing…') }),
      // eslint-disable-next-line react-hooks/refs
      AudioBlock.configure({ getTargetLang: () => targetRef.current }),
    ],
    content,
    editable,
    onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
    editorProps: { attributes: { class: 'min-h-[260px] pb-16 pt-0 text-[15px] leading-8 focus:outline-none', spellcheck: 'false' } },
  });

  useEffect(() => { editor?.setEditable(editable); }, [editor, editable]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {editable && (
        <Toolbar editor={editor} sourceLang={sourceLang} targetLang={targetLang}
          onSourceLangChange={onSourceLangChange ?? (() => {})} onTargetLangChange={onTargetLangChange ?? (() => {})} onSwapLangs={onSwapLangs ?? (() => {})} />
      )}
      {editable && editor && <FormatBar editor={editor} lang={sourceLang} />}
      <div className="paper overflow-y-auto px-4 sm:px-6" style={{ maxHeight }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
