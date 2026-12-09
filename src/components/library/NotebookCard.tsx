import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, EllipsisVertical, Pencil, Share2, Trash2, Globe, HelpCircle, FolderPlus, Languages, ListChecks, Shapes } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { parseAudioBlocks, countQuestions } from '@/utils/parseAudioBlocks';
import type { Notebook } from '@/types';

interface Props {
  notebook: Notebook;
  isLoggedIn: boolean;
  onOpen: (id: string) => void;
  onPlay: (id: string) => void;
  onQuiz: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (id: string) => void;
  onTogglePublic: (id: string, isPublic: boolean) => void;
  onAddToCollection: (id: string) => void;
}

const MODE = {
  focus: { label: 'Daftar kata', icon: ListChecks },
  translate: { label: 'Kata + arti', icon: Languages },
  custom: { label: 'Bebas', icon: Shapes },
} as const;

const TINTS = ['bg-sky', 'bg-sand', 'bg-peach/40'];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export default function NotebookCard({ notebook, isLoggedIn, onOpen, onPlay, onQuiz, onEdit, onDelete, onShare, onTogglePublic, onAddToCollection }: Props) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mode = MODE[notebook.mode] ?? MODE.focus;
  const ModeIcon = mode.icon;

  const { preview, total, questions } = useMemo(() => {
    const w = parseAudioBlocks(notebook.content);
    return { preview: w.slice(0, 4).map((x) => x.word), total: w.length, questions: countQuestions(notebook.content) };
  }, [notebook.content]);

  const score = (() => { try { return localStorage.getItem(`quiz-score-${notebook.id}`); } catch { return null; } })();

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
    <article
      className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5 hover:shadow-md"
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', notebook.id); e.dataTransfer.effectAllowed = 'move'; }}
    >
      <button onClick={() => onOpen(notebook.id)} className="text-left" aria-label={`Buka ${notebook.title}`}>
        <div className={cn('flex min-h-[72px] flex-wrap content-start gap-1.5 p-3', tint)}>
          {preview.length ? preview.map((w, i) => (
            <span key={i} className="max-w-full truncate rounded-md bg-background/80 px-2 py-0.5 text-xs font-semibold">{w}</span>
          )) : <span className="text-xs italic text-muted-foreground">Belum ada kata. Ketuk untuk mulai mengisi.</span>}
          {total > 4 && <span className="px-1 py-0.5 text-xs text-muted-foreground">+{total - 4}</span>}
        </div>
        <div className="space-y-1 p-3 pb-2">
          <h3 className="line-clamp-2 break-words font-heading text-base font-extrabold leading-snug">{notebook.title}</h3>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><ModeIcon className="h-3 w-3" />{mode.label}</span>
            <span>· {total} kata</span>
            {score && <span>· skor {score}</span>}
            {notebook.is_public && <span className="inline-flex items-center gap-0.5 font-semibold text-success"><Globe className="h-3 w-3" />Publik</span>}
          </p>
        </div>
      </button>

      <div className="mt-auto flex items-center gap-2 p-3 pt-1">
        <Button className="h-9 flex-1 gap-1.5 font-bold" onClick={() => onPlay(notebook.id)} disabled={total === 0}><Play className="h-4 w-4" /> Putar</Button>
        <Button variant="outline" className="h-9 gap-1.5 font-bold" onClick={() => onQuiz(notebook.id)} disabled={questions === 0} title={questions === 0 ? 'Isi kata dulu' : questions < 5 ? 'Quiz bisa dicoba, poin butuh minimal 5 kata' : 'Mulai quiz'}>
          <HelpCircle className="h-4 w-4" /> Quiz
        </Button>
        <div className="relative" ref={ref}>
          <Button variant="ghost" size="icon-lg" aria-label="Opsi lainnya" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><EllipsisVertical className="h-4 w-4" /></Button>
          {menu && (
            <div className="vk-pop absolute bottom-full right-0 z-30 mb-1 w-52 origin-bottom-right rounded-xl border bg-popover p-1.5 shadow-soft" role="menu">
              <button className={item} role="menuitem" onClick={() => { setMenu(false); onEdit(notebook.id); }}><Pencil className="h-4 w-4" /> Edit catatan</button>
              {isLoggedIn && <button className={item} role="menuitem" onClick={() => { setMenu(false); onAddToCollection(notebook.id); }}><FolderPlus className="h-4 w-4" /> Masukkan ke koleksi</button>}
              {isLoggedIn && <button className={item} role="menuitem" onClick={() => { setMenu(false); onShare(notebook.id); }}><Share2 className="h-4 w-4" /> Bagikan tautan</button>}
              {isLoggedIn && (
                <button className={cn(item, notebook.is_public && 'text-success')} role="menuitem" onClick={() => { setMenu(false); onTogglePublic(notebook.id, !notebook.is_public); }}>
                  <Globe className="h-4 w-4" /> {notebook.is_public ? 'Jadikan privat' : 'Jadikan publik'}
                </button>
              )}
              <button className={cn(item, 'mt-1 border-t text-destructive')} role="menuitem" onClick={() => { setMenu(false); onDelete(notebook.id); }}><Trash2 className="h-4 w-4" /> Hapus</button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
