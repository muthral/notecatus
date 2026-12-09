import { useState } from 'react';
import { Check, Folder, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Collection } from '@/types';

interface Props {
  isOpen: boolean;
  notebookTitle: string;
  collections: Collection[];
  /** koleksi yang sudah berisi catatan ini */
  memberOf: string[];
  canCreate: boolean;
  onToggle: (collectionId: string, add: boolean) => void;
  onCreate: (name: string) => void;
  onUpgrade: () => void;
  onClose: () => void;
}

/** Alternatif drag-and-drop yang juga jalan di layar sentuh. */
export default function AddToCollectionModal({ isOpen, notebookTitle, collections, memberOf, canCreate, onToggle, onCreate, onUpgrade, onClose }: Props) {
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);

  const create = () => { if (name.trim()) { onCreate(name.trim()); setName(''); setCreating(false); } };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold">Masukkan ke koleksi</DialogTitle>
          <DialogDescription className="truncate">{notebookTitle}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {collections.map((c) => {
            const on = memberOf.includes(c.id);
            return (
              <button key={c.id} onClick={() => onToggle(c.id, !on)} aria-pressed={on}
                className={cn('flex w-full items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-sm font-semibold transition', on ? 'border-primary bg-accent' : 'border-border hover:border-primary/40')}>
                <Folder className="h-4 w-4 text-primary" /> <span className="min-w-0 flex-1 truncate">{c.name}</span>
                {on && <Check className="h-4 w-4 text-primary" />}
              </button>
            );
          })}
          {collections.length === 0 && <p className="text-sm text-muted-foreground">Belum ada koleksi. Koleksi mengelompokkan catatan, dan dipakai untuk Quest.</p>}
        </div>
        {creating ? (
          <div className="flex gap-2">
            <Input autoFocus className="h-10" value={name} placeholder="Nama koleksi" maxLength={60} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} />
            <Button className="h-10" onClick={create} disabled={!name.trim()}>Buat</Button>
          </div>
        ) : (
          <Button variant="outline" className="h-10 gap-1.5" onClick={() => (canCreate ? setCreating(true) : onUpgrade())}>
            <Plus className="h-4 w-4" /> Koleksi baru {!canCreate && <span className="text-xs text-muted-foreground">(Premium)</span>}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
