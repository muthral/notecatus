export const SIZES = [
  { id: '1:1', label: 'Post 1:1', w: 540, h: 540, pad: 48 },
  { id: '4:5', label: 'Post 4:5', w: 540, h: 675, pad: 52 },
  { id: '9:16', label: 'Story 9:16', w: 540, h: 960, pad: 110 },
  { id: '16:9', label: 'Landscape 16:9', w: 960, h: 540, pad: 48 },
];
export type Theme = 'light' | 'dark' | 'pink';
export type Look = 'plain' | 'lined' | 'paper';
const PAL = {
  light: { bg: '#F6F3EC', ink: '#2E3A33', line: 'rgba(46,58,51,.13)', chip: '#FFFFFF', chipLine: '#D9D3C6', hl: ['#fff1a8', '#cdebc5', '#cfe3fa'], logoBg: '#30483B', logoFg: '#F7F5EF' },
  dark: { bg: '#121214', ink: '#ECECEE', line: 'rgba(236,236,238,.13)', chip: '#232327', chipLine: '#3A3A42', hl: ['#5a4e14', '#234a2c', '#1f3a5c'], logoBg: '#F1F5F1', logoFg: '#30483B' },
  pink: { bg: '#FBF4F3', ink: '#5A3E43', line: 'rgba(90,62,67,.14)', chip: '#FFFFFF', chipLine: '#EBCFD0', hl: ['#ffd3dc', '#ffe2c4', '#e6d9fb'], logoBg: '#DB8A94', logoFg: '#FFFFFF' },
};
export const currentTheme = (): Theme => (document.documentElement.classList.contains('pink') ? 'pink' : document.documentElement.classList.contains('dark') ? 'dark' : 'light');

const LH = 32.4; // tinggi baris (18px x 1.8), dipakai juga untuk garis kertas
const el = (tag: string, css = '', text = '') => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; return e; };

/** Ubah dokumen jadi baris; blok audio digambar sebagai kotak tanpa ikon speaker. */
function toLines(doc: any, p: (typeof PAL)['light']): HTMLElement[] {
  const lines: HTMLElement[] = [];
  const row = (prefix = '') => el('div', `min-height:${LH}px`, prefix);
  const walk = (node: any, prefix = '') => {
    if (node.type !== 'paragraph' && node.type !== 'heading') {
      (node.content ?? []).forEach((c: any, i: number) => walk(c, node.type === 'bulletList' ? '• ' : node.type === 'orderedList' ? `${i + 1}. ` : prefix));
      return;
    }
    let line = row(prefix);
    for (const n of node.content ?? []) {
      if (n.type === 'hardBreak') { lines.push(line); line = row(); continue; }
      const isBlock = n.type === 'audioBlock';
      const span = el('span', isBlock ? `display:inline-block;line-height:24px;padding:0 10px;margin:0 2px;border-radius:8px;border:1px solid ${p.chipLine};background:${p.chip}` : '', isBlock ? n.attrs?.word ?? '' : n.text ?? '');
      for (const m of n.marks ?? []) {
        if (m.type === 'bold') span.style.fontWeight = '700';
        if (m.type === 'italic') span.style.fontStyle = 'italic';
        if (m.type === 'underline') span.style.textDecoration = 'underline';
        if (m.type === 'highlight') span.style.background = p.hl[Number(m.attrs?.color ?? 1) - 1] ?? p.hl[0];
      }
      line.append(span);
    }
    lines.push(line);
  };
  walk(doc);
  return lines;
}

/** Logo notecatus: kotak sudut membulat berisi "n." tanpa tulisan lain. */
function logo(p: (typeof PAL)['light']) {
  return el('div', `position:absolute;right:20px;bottom:16px;width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:${p.logoBg};color:${p.logoFg};font:700 17px Georgia,serif;padding-bottom:2px;box-sizing:border-box`, 'n.');
}

/** Susun halaman; margin atas dan bawah selalu kosong. */
export function buildPages(doc: any, title: string, size: (typeof SIZES)[number], host: HTMLElement, look: Look, theme: Theme): HTMLElement[] {
  // Kertas selalu terang: dark mode memakai warna light, pink tetap pink.
  const p = PAL[look === 'paper' && theme === 'dark' ? 'light' : theme];
  const bg = look === 'paper' ? '#F3E7CC' : p.bg;
  const lineColor = look === 'paper' ? 'rgba(120,90,50,.24)' : p.line;
  const font = getComputedStyle(document.body).fontFamily;
  const pages: HTMLElement[] = [];
  let body!: HTMLElement;
  const newPage = () => {
    const page = el('div', `position:relative;width:${size.w}px;height:${size.h}px;box-sizing:border-box;padding:${size.pad}px 48px;background:${bg};color:${p.ink};font-family:${font};font-size:18px;line-height:${LH}px;overflow:hidden`);
    const lined = look !== 'plain' ? `background-image:repeating-linear-gradient(to bottom,transparent 0,transparent ${LH - 1}px,${lineColor} ${LH - 1}px,${lineColor} ${LH}px);` : '';
    body = el('div', `height:100%;overflow:hidden;white-space:pre-wrap;overflow-wrap:break-word;${lined}`);
    page.append(body, logo(p)); host.append(page); pages.push(page);
  };
  const over = () => body.scrollHeight > body.clientHeight + 1;
  newPage();
  body.append(el('div', `font-size:28px;font-weight:700;line-height:${LH * 2}px;height:${LH * 2}px;overflow:hidden`, title));
  const queue = toLines(doc, p);
  while (queue.length) {
    const line = queue.shift()!;
    if (body.childElementCount === 0 && !line.textContent) continue;
    body.append(line);
    if (!over()) continue;
    if (body.childElementCount > 1) { line.remove(); queue.unshift(line); newPage(); continue; }
    const words = Array.from(line.children).flatMap((s) => (s.textContent ?? '').split(/(?<=\s)/).map((w) => { const c = s.cloneNode() as HTMLElement; c.textContent = w; return c; }));
    line.replaceChildren();
    let i = 0;
    for (; i < words.length; i++) { line.append(words[i]); if (over() && i > 0) { words[i].remove(); break; } }
    if (i < words.length) { const rest = el('div'); rest.append(...words.slice(i)); queue.unshift(rest); newPage(); }
  }
  return pages.filter((pg) => (pg.firstElementChild as HTMLElement).textContent?.trim());
}
