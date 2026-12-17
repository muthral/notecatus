// src/components/editor/AudioBlock.ts
import { Node } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { ReactNodeViewRenderer } from '@tiptap/react';
import AudioBlockView from './AudioBlockView';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    audioBlock: {
      insertAudioBlock: (audioType?: string, lang?: string) => ReturnType;
      deleteAudioBlock: () => ReturnType;
    };
  }
}

export const AudioBlock = Node.create({
  name: 'audioBlock',
  group: 'inline',
  inline: true,
  selectable: true,
  atom: true,

  addOptions() {
    return { getTargetLang: (() => 'id-ID') as () => string };
  },

  addAttributes() {
    return {
      word: { default: '' },
      audioType: { default: 'vocabulary' },
      lang: { default: '' },
      pairId: { default: '' },
    };
  },

  parseHTML() { return [{ tag: 'audio-block' }]; },
  renderHTML({ HTMLAttributes }) { return ['audio-block', HTMLAttributes]; },
  addNodeView() { return ReactNodeViewRenderer(AudioBlockView); },

  addCommands() {
    return {
      insertAudioBlock:
        (audioType = 'vocabulary', lang = '') =>
        ({ commands }) =>
          commands.insertContent({ type: 'audioBlock', attrs: { word: '', audioType, lang, pairId: '' } }),

      // Hapus HANYA blok yang dipilih (atau yang tepat di kiri kursor). Pasangannya tidak ikut terhapus.
      deleteAudioBlock:
        () =>
        ({ state, dispatch }) => {
          const { selection } = state;
          let range: [number, number] | null = null;
          if (selection instanceof NodeSelection && selection.node.type.name === 'audioBlock') {
            range = [selection.from, selection.to];
          } else {
            const before = selection.$from.nodeBefore;
            if (selection.empty && before?.type.name === 'audioBlock') range = [selection.from - before.nodeSize, selection.from];
          }
          if (!range) return false;
          if (dispatch) dispatch(state.tr.delete(range[0], range[1]).scrollIntoView());
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () => this.editor.commands.deleteAudioBlock(),
      Delete: () => {
        const { selection } = this.editor.state;
        return selection instanceof NodeSelection && selection.node.type.name === 'audioBlock'
          ? this.editor.commands.deleteAudioBlock()
          : false;
      },
    };
  },
});
