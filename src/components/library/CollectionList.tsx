import { useState } from 'react';
import { Folder, FolderOpen, Pencil, Trash2, ChevronRight, Check, X, Share2, Globe } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Collection, Notebook } from '@/types';

interface Props {
  collections: Collection[];
  notebooks: Notebook[];
  collectionNotebooks: Record<string, string[]>;
  loading?: boolean;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onDrop: (collectionId: string, notebookId: string) => void;
  onReadNotebook: (id: string) => void;
  onShareCollection: (id: string) => void;
  onTogglePublicCollection: (id: string, isPublic: boolean) => void;
  onRemoveNotebook?: (collectionId: string, notebookId: string) => void;
}

export default function CollectionList({
  collections, notebooks, collectionNotebooks, loading, onRename, onDelete, onDrop,
  onReadNotebook, onShareCollection, onTogglePublicCollection, onRemoveNotebook,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const inCol = (colId: string) =>
    (collectionNotebooks[colId] || []).map((id) => notebooks.find((n) => n.id === id)).filter(Boolean) as Notebook[];

  const saveRename = (id: string) => {
    if (editName.trim()) onRename(id, editName.trim());
    setEditingId(null);
  };

  if (loading) return <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />)}</div>;
  if (!collections.length) return null;

  return (
    <div className="space-y-2">
      {collections.map((col) => {
        const items = inCol(col.id);
        const open = expandedId === col.id;
        return (
          <div key={col.id}
            className={cn('overflow-hidden rounded-xl border bg-card transition-colors', dragOverId === col.id && 'border-primary bg-accent')}
            onDragOver={(e) => { e.preventDefault(); setDragOverId(col.id); }}
            onDragLeave={() => setDragOverId(null)}
            onDrop={(e) => { e.preventDefault(); setDragOverId(null); const id = e.dataTransfer.getData('text/plain'); if (id) onDrop(col.id, id); }}
          >
            <div className="flex items-center gap-1 p-2 pl-3">
              <button className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left" onClick={() => setExpandedId(open ? null : col.id)} aria-expanded={open}>
                <ChevronRight className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-90')} />
                {open ? <FolderOpen className="h-4 w-4 shrink-0 text-primary" /> : <Folder className="h-4 w-4 shrink-0 text-primary" />}
                {editingId === col.id ? null : <span className="truncate font-semibold">{col.name}</span>}
                {editingId !== col.id && <span className="text-xs text-muted-foreground">{items.length}</span>}
              </button>
              {editingId === col.id ? (
                <div className="flex items-center gap-1">
                  <Input value={editName} autoFocus className="h-8 w-36" onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveRename(col.id)} />
                  <Button variant="ghost" size="icon" onClick={() => saveRename(col.id)} aria-label="Simpan nama"><Check className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} aria-label="Batal"><X className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => onDelete(col.id)} aria-label="Hapus koleksi"><Trash2 className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="flex items-center">
                  <Button variant="ghost" size="icon" onClick={() => onShareCollection(col.id)} aria-label="Bagikan koleksi"><Share2 className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className={col.is_published ? 'text-success' : 'text-muted-foreground'}
                    onClick={() => onTogglePublicCollection(col.id, !col.is_published)} aria-label={col.is_published ? 'Jadikan privat' : 'Jadikan publik'} title={col.is_published ? 'Publik. Ketuk untuk privat' : 'Privat. Ketuk untuk publik'}>
                    <Globe className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => { setEditingId(col.id); setEditName(col.name); }} aria-label="Ubah nama"><Pencil className="h-4 w-4" /></Button>
                </div>
              )}
            </div>
            {open && (
              <div className="space-y-1 border-t p-3">
                {items.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Kosong. Pakai menu ⋯ di kartu catatan → “Masukkan ke koleksi” (atau seret kartunya ke sini di komputer).</p>
                ) : items.map((nb) => (
                  <div key={nb.id} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-sm">
                    <button className="min-w-0 flex-1 truncate text-left hover:underline" onClick={() => onReadNotebook(nb.id)}>{nb.title}</button>
                    {onRemoveNotebook && <button className="ml-2 text-muted-foreground hover:text-destructive" aria-label={`Keluarkan ${nb.title}`} onClick={() => onRemoveNotebook(col.id, nb.id)}><X className="h-4 w-4" /></button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
