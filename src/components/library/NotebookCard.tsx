import { useEffect, useMemo, useRef, useState } from 'react';
import { EllipsisVertical, Pencil, Share2, Trash2, SquarePlus, HelpCircle, FolderPlus, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { parseAudioBlocks, countQuestions } from '@/utils/parseAudioBlocks';
import { languageName } from '@/components/editor/LangSelect';
import { useLang, translate as tr, dateLocale } from '@/i18n';
import type { Notebook } from '@/types';

interface Props {
  notebook: Notebook;
  isLoggedIn: boolean;
  onOpen: (id: string) => void;
  onQuiz: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (id: string) => void;
  onTogglePublic: (id: string, isPublic: boolean) => void;
  onAddToCollection: (id: string) => void;
}

const TINTS = ['bg-tint1', 'bg-tint2', 'bg-tint3', 'bg-tint4'];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function timeAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return tr('Today');
  if (days === 1) return tr('Yesterday');
  if (days < 7) return tr('{n} days ago', { n: days });
  if (days < 30) return tr('{n} weeks ago', { n: Math.floor(days / 7) });
  return new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function NotebookCard({ notebook, isLoggedIn, onOpen, onQuiz, onEdit, onDelete, onShare, onTogglePublic, onAddToCollection }: Props) {
  const [menu, setMenu] = useState(false);
  const [up, setUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { total, questions } = useMemo(() => ({ total: parseAudioBlocks(notebook.content).length, questions: countQuestions(notebook.content) }), [notebook.content]);
  const { lang } = useLang();
  const langName = languageName(notebook.sourceLang || notebook.globalLang || 'en-US', lang);
  const target = notebook.targetLang ? languageName(notebook.targetLang, lang) : '';

  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [menu]);

  const item = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted';
  const tint = TINTS[hash(notebook.id) % TINTS.length];

  return (
    <article className={cn('group relative flex min-h-44 flex-col justify-between rounded-2xl p-5 transition duration-200 hover:-translate-y-1', tint, menu && 'z-30')}
      draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', notebook.id); e.dataTransfer.effectAllowed = 'move'; }}>
      <button onClick={() => onOpen(notebook.id)} className="absolute inset-0 rounded-2xl" aria-label={tr('Open {title}', { title: notebook.title })} />

      <div className="relative flex items-center justify-between">
        <ArrowUpRight className="pointer-events-none h-4 w-4 text-muted-foreground" />
        <div ref={ref} className="relative">
          <button className="rounded-lg p-1 text-muted-foreground hover:bg-background/50 hover:text-foreground" aria-label={tr('More options')} aria-expanded={menu} onClick={() => { const r = ref.current?.getBoundingClientRect(); setUp(!!r && window.innerHeight - r.bottom < 300); setMenu((m) => !m); }}><EllipsisVertical className="h-4 w-4" /></button>
          {menu && (
            <div className={cn('vk-pop absolute right-0 z-30 w-52 rounded-xl border bg-popover p-1.5 shadow-soft', up ? 'bottom-full mb-1' : 'top-full mt-1')} role="menu">
              <button className={item} role="menuitem" onClick={() => { setMenu(false); onEdit(notebook.id); }}><Pencil className="h-4 w-4" /> {tr('Edit')}</button>
              <button className={item} role="menuitem" disabled={questions === 0} onClick={() => { setMenu(false); onQuiz(notebook.id); }}><HelpCircle className="h-4 w-4" /> {tr('Start quiz')}</button>
              {isLoggedIn && <button className={item} role="menuitem" onClick={() => { setMenu(false); onAddToCollection(notebook.id); }}><FolderPlus className="h-4 w-4" /> {tr('Add to folder')}</button>}
              {isLoggedIn && <button className={item} role="menuitem" onClick={() => { setMenu(false); onShare(notebook.id); }}><Share2 className="h-4 w-4" /> {tr('Share link')}</button>}
              {isLoggedIn && <button className={cn(item, notebook.is_public && 'text-success')} role="menuitem" onClick={() => { setMenu(false); onTogglePublic(notebook.id, !notebook.is_public); }}><SquarePlus className="h-4 w-4" /> {notebook.is_public ? tr('Hide from profile') : tr('Show on profile')}</button>}
              <button className={cn(item, 'mt-1 border-t text-destructive')} role="menuitem" onClick={() => { setMenu(false); onDelete(notebook.id); }}><Trash2 className="h-4 w-4" /> {tr('Delete')}</button>
            </div>
          )}
        </div>
      </div>

      <div className="pointer-events-none relative">
        <p className="mb-2 text-[9px] tracking-widest text-muted-foreground">{langName.toUpperCase()}{target ? ` → ${target.toUpperCase()}` : ''}{notebook.is_public ? ` · ${tr('PUBLIC')}` : ''}</p>
        <h3 className="mb-2 line-clamp-2 break-words font-heading text-xl leading-snug">{notebook.title}</h3>
        <p className="text-[11px] text-muted-foreground">{tr('{n} words', { n: total })} · {timeAgo(notebook.updated_at)}</p>
      </div>
    </article>
  );
}
