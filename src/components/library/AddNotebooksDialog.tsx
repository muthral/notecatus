import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n';
import type { Notebook } from '@/types';

export default function AddNotebooksDialog({ notebooks, onAdd, onClose }: { notebooks: Notebook[]; onAdd: (ids: string[]) => void; onClose: () => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle className="font-heading text-xl">{t('Add notebooks')}</DialogTitle></DialogHeader>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search notebooks')} aria-label={t('Search notebooks')} />
        <div className="max-h-[50vh] overflow-y-auto">
          {notebooks.filter((n) => n.title.toLowerCase().includes(q.toLowerCase())).map((n) => (
            <label key={n.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-muted">
              <input type="checkbox" className="h-4 w-4 accent-primary" checked={ids.includes(n.id)} onChange={() => setIds((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id]))} />
              <span className="truncate">{n.title}</span>
            </label>
          ))}
        </div>
        <Button className="h-10" disabled={!ids.length} onClick={() => { onAdd(ids); onClose(); }}>{t('Add')} ({ids.length})</Button>
      </DialogContent>
    </Dialog>
  );
}
