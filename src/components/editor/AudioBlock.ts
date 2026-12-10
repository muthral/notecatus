// src/components/editor/AudioBlock.ts
import { Node } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { ReactNodeViewRenderer } from '@tiptap/react';
import AudioBlockView from './AudioBlockView';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    audioBlock: {
      insertAudioBlock: (audioType?: string, lang?: string) => ReturnType;
      deleteAudioBlockWithPair: () => ReturnType;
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

      // Hapus blok yang dipilih (atau tepat di kiri kursor) beserta pasangannya pada mode terjemahan.
      deleteAudioBlockWithPair:
        () =>
        ({ state, dispatch }) => {
          const { selection, doc } = state;
          let target: { pos: number; pairId: string } | null = null;

          if (selection instanceof NodeSelection && selection.node.type.name === 'audioBlock') {
            target = { pos: selection.from, pairId: selection.node.attrs.pairId };
          } else {
            const before = selection.$from.nodeBefore;
            if (selection.empty && before?.type.name === 'audioBlock') {
              target = { pos: selection.from - before.nodeSize, pairId: before.attrs.pairId };
            }
          }
          if (!target) return false;

          const ranges: [number, number][] = [[target.pos, target.pos + 1]];
          if (target.pairId) {
            doc.descendants((n, p) => {
              if (n.type.name === 'audioBlock' && n.attrs.pairId === target!.pairId && p !== target!.pos) ranges.push([p, p + n.nodeSize]);
            });
          }
          if (dispatch) {
            const tr = state.tr;
            ranges.sort((a, b) => b[0] - a[0]).forEach(([from, to]) => tr.delete(from, to));
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () => this.editor.commands.deleteAudioBlockWithPair(),
      Delete: () => {
        const { selection } = this.editor.state;
        return selection instanceof NodeSelection && selection.node.type.name === 'audioBlock'
          ? this.editor.commands.deleteAudioBlockWithPair()
          : false;
      },
    };
  },
});
