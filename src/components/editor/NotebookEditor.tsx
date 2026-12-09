// src/components/editor/NotebookEditor.tsx
import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { AudioBlock } from './AudioBlock';
import Toolbar from './Toolbar';
import type { NotebookMode } from '@/types';

interface Props {
  content: any;
  onChange?: (json: any) => void;
  editable?: boolean;
  mode?: NotebookMode;
  sourceLang?: string; targetLang?: string; globalLang?: string;
  onSourceLangChange?: (l: string) => void;
  onTargetLangChange?: (l: string) => void;
  onGlobalLangChange?: (l: string) => void;
  maxHeight?: string;
}

export default function NotebookEditor({
  content, onChange, editable = true, mode = 'focus',
  sourceLang = 'en-US', targetLang = 'id-ID', globalLang = 'en-US',
  onSourceLangChange, onTargetLangChange, onGlobalLangChange, maxHeight = '62vh',
}: Props) {
  const editor = useEditor({
    extensions: [StarterKit, Placeholder.configure({ placeholder: 'Mulai menulis…' }), AudioBlock],
    content,
    editable,
    onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
    editorProps: { attributes: { class: 'min-h-[260px] pb-16 pt-0 text-[15px] leading-8 focus:outline-none', spellcheck: 'false' } },
  });

  // Ganti mode baca/edit tanpa membuat ulang editor (posisi scroll & kursor tetap).
  useEffect(() => { editor?.setEditable(editable); }, [editor, editable]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
      {editable && (
        <Toolbar editor={editor} mode={mode} sourceLang={sourceLang} targetLang={targetLang} globalLang={globalLang}
          onSourceLangChange={onSourceLangChange} onTargetLangChange={onTargetLangChange} onGlobalLangChange={onGlobalLangChange} />
      )}
      <div className="paper overflow-y-auto px-4 sm:px-6" style={{ maxHeight }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
