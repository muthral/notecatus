import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Baris yang sudah di-parse: [kata] atau [kata, terjemahan] */
  onAdd: (rows: string[][]) => void;
}

const SPLIT = /\s*(?:=|\t|→|->|\s-\s|\s–\s)\s*/;

export function parseBulk(text: string): string[][] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '').trim())
    .filter(Boolean)
    .map((l) => l.split(SPLIT).slice(0, 2))
    .filter((r) => r[0]);
}

export default function BulkAddModal({ isOpen, onClose, onAdd }: Props) {
  const t = useT();
  const [text, setText] = useState('');
  useEffect(() => { if (isOpen) setText(''); }, [isOpen]);
  const rows = parseBulk(text);

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{t('Paste list')}</DialogTitle>
          <DialogDescription>{t('One word per line. Use word = translation to add both.')}</DialogDescription>
        </DialogHeader>
        <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={8}
          placeholder={'Haus = house\nBuch = book\nWasser'}
          className="w-full resize-y rounded-xl border bg-card p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{rows.length ? t('{n} rows', { n: rows.length }) : ''}</p>
          <div className="flex gap-2">
            <Button variant="outline" className="h-10" onClick={onClose}>{t('Cancel')}</Button>
            <Button className="h-10 font-semibold" disabled={!rows.length} onClick={() => { onAdd(rows); onClose(); }}>{t('Add')}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
