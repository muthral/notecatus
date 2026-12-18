import { Mark, mergeAttributes } from '@tiptap/core';

/** Stabilo: warnanya mengikuti tema lewat CSS (.hl-1, .hl-2, .hl-3). */
export const Highlight = Mark.create({
  name: 'highlight',
  addAttributes() {
    return { color: { default: '1', parseHTML: (el) => el.getAttribute('data-hl') || '1', renderHTML: (a) => ({ 'data-hl': a.color, class: `hl-${a.color}` }) } };
  },
  parseHTML() { return [{ tag: 'mark' }]; },
  renderHTML({ HTMLAttributes }) { return ['mark', mergeAttributes(HTMLAttributes), 0]; },
});
