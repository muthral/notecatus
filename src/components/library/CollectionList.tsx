import AddNotebooksDialog from './AddNotebooksDialog';
import { useState } from 'react';
import { Folder, FolderOpen, Pencil, Trash2, ChevronRight, Check, X, Share2, SquarePlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n';
import type { Collection, Notebook } from '@/types';

interface Props {
  collections: Collection[]; notebooks: Notebook[]; collectionNotebooks: Record<string, string[]>; loading?: boolean;
  onRename: (id: string, name: string) => void; onDelete: (id: string) => void; onDrop: (collectionId: string, notebookId: string) => void;
  onReadNotebook: (id: string) => void; onShareCollection: (id: string) => void; onTogglePublicCollection: (id: string, isPublic: boolean) => void;
  onRemoveNotebook?: (collectionId: string, notebookId: string) => void;
  onAddMany: (collectionId: string, notebookIds: string[]) => void;
}

export default function CollectionList({ collections, notebooks, collectionNotebooks, loading, onRename, onDelete, onDrop, onReadNotebook, onShareCollection, onTogglePublicCollection, onRemoveNotebook, onAddMany }: Props) {
  const t = useT();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const inCol = (colId: string) => (collectionNotebooks[colId] || []).map((id) => notebooks.find((n) => n.id === id)).filter(Boolean) as Notebook[];
  const saveRename = (id: string) => { if (editName.trim()) onRename(id, editName.trim()); setEditingId(null); };

  if (loading) return <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />)}</div>;
  if (!collections.length) return null;

  return (
    <div className="space-y-2">
      {collections.map((col) => {
        const items = inCol(col.id);
        const open = expandedId === col.id;
        return (
          <div key={col.id} className={cn('overflow-hidden rounded-xl border bg-card transition-colors', dragOverId === col.id && 'border-primary bg-accent')}
            onDragOver={(e) => { e.preventDefault(); setDragOverId(col.id); }} onDragLeave={() => setDragOverId(null)}
            onDrop={(e) => { e.preventDefault(); setDragOverId(null); const id = e.dataTransfer.getData('text/plain'); if (id) onDrop(col.id, id); }}>
            <div className="flex items-center gap-1 p-2 pl-3">
              <button className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left" onClick={() => setExpandedId(open ? null : col.id)} aria-expanded={open}>
                <ChevronRight className={cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-90')} />
                {open ? <FolderOpen className="h-4 w-4 shrink-0 text-primary" /> : <Folder className="h-4 w-4 shrink-0 text-primary" />}
                {editingId !== col.id && <><span className="truncate font-semibold">{col.name}</span><span className="text-xs text-muted-foreground">{items.length}</span></>}
              </button>
              {editingId === col.id ? (
                <div className="flex items-center gap-1">
                  <Input value={editName} autoFocus className="h-8 w-36" onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveRename(col.id)} />
                  <Button variant="ghost" size="icon" onClick={() => saveRename(col.id)} aria-label={t('Save')}><Check className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} aria-label={t('Cancel')}><X className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => onDelete(col.id)} aria-label={t('Delete folder')}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="flex items-center">
                  <Button variant="ghost" size="icon" onClick={() => onShareCollection(col.id)} aria-label={t('Share folder')}><Share2 className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className={col.show_on_profile ? 'text-success' : 'text-muted-foreground'} onClick={() => onTogglePublicCollection(col.id, !col.show_on_profile)}
                    aria-label={col.show_on_profile ? t('Hide from profile') : t('Show on profile')} title={col.show_on_profile ? t('Hide from profile') : t('Show on profile')}><SquarePlus className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => { setEditingId(col.id); setEditName(col.name); }} aria-label={t('Rename')}><Pencil className="h-4 w-4" /></Button>
                </div>
              )}
            </div>
            {open && (
              <div className="space-y-1 border-t p-3">
                {items.length === 0 ? <p className="text-xs text-muted-foreground">{t('This folder has no notebooks yet.')}</p> : items.map((nb) => (
                  <div key={nb.id} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-sm">
                    <button className="min-w-0 flex-1 truncate text-left hover:underline" onClick={() => onReadNotebook(nb.id)}>{nb.title}</button>
                    {onRemoveNotebook && <button className="ml-2 text-muted-foreground hover:text-destructive" aria-label={t('Remove {title}', { title: nb.title })} onClick={() => onRemoveNotebook(col.id, nb.id)}><X className="h-4 w-4" /></button>}
                  </div>
                ))}
                <Button variant="outline" className="mt-2 h-9 w-full text-xs" onClick={() => setAddingTo(col.id)}>+ {t('Add notebooks')}</Button>
              </div>
            )}
          </div>
        );
      })}
      {addingTo && <AddNotebooksDialog notebooks={notebooks.filter((n) => !(collectionNotebooks[addingTo] || []).includes(n.id))} onAdd={(ids) => onAddMany(addingTo, ids)} onClose={() => setAddingTo(null)} />}
    </div>
  );
}
