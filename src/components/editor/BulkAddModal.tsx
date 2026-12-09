import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { NotebookMode } from '@/types';

interface Props {
  isOpen: boolean;
  mode: NotebookMode;
  onClose: () => void;
  /** Baris yang sudah di-parse: [kata] atau [kata, arti] */
  onAdd: (rows: string[][]) => void;
}

const SPLIT = /\s*(?:=|\t|→|->|\s-\s|\s–\s)\s*/;

export function parseBulk(text: string, mode: NotebookMode): string[][] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '').trim())
    .filter(Boolean)
    .map((l) => (mode === 'translate' ? l.split(SPLIT).slice(0, 2) : [l]))
    .filter((r) => r[0]);
}

export default function BulkAddModal({ isOpen, mode, onClose, onAdd }: Props) {
  const [text, setText] = useState('');
  useEffect(() => { if (isOpen) setText(''); }, [isOpen]);
  const rows = parseBulk(text, mode);
  const translate = mode === 'translate';

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold">Tempel banyak kata</DialogTitle>
          <DialogDescription>
            {translate ? 'Satu pasangan per baris, pisahkan kata dan arti dengan “=” atau tab. Contoh: apple = apel' : 'Satu kata (atau frasa) per baris. Nomor di depan baris otomatis dibuang.'}
          </DialogDescription>
        </DialogHeader>
        <textarea
          autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={8}
          placeholder={translate ? 'apple = apel\nbanana = pisang\ncherry = ceri' : 'apple\nbanana\ncherry'}
          className="w-full resize-y rounded-xl border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{rows.length ? `${rows.length} ${translate ? 'pasangan' : 'kata'} siap ditambahkan` : 'Belum ada isi'}</p>
          <div className="flex gap-2">
            <Button variant="outline" className="h-10" onClick={onClose}>Batal</Button>
            <Button className="h-10 font-bold" disabled={!rows.length} onClick={() => { onAdd(rows); onClose(); }}>Tambahkan</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
