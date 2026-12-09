import { useState } from 'react';
import { Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { NotebookDraft } from '@/services/notebookRepository';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImport: (notebooks: NotebookDraft[]) => Promise<void> | void;
}

const MODES = ['focus', 'translate', 'custom'];

export default function ImportModal({ isOpen, onClose, onImport }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const parseFile = async (file: File) => {
    setError('');
    if (!file.name.toLowerCase().endsWith('.json')) { setError('Pilih file berformat .json (hasil Ekspor dari Vokaloop).'); return; }
    try {
      const data = JSON.parse(await file.text());
      const items = (Array.isArray(data) ? data : [data])
        .filter((it: any) => it && it.content?.type === 'doc')
        .slice(0, 50)
        .map((it: any): NotebookDraft => ({
          title: String(it.title || 'Tanpa judul').slice(0, 100),
          mode: MODES.includes(it.mode) ? it.mode : 'focus',
          content: it.content,
          sourceLang: it.sourceLang || 'en-US',
          targetLang: it.targetLang || 'id-ID',
          globalLang: it.globalLang || 'en-US',
        }));
      if (!items.length) { setError('File ini tidak berisi catatan Vokaloop yang valid.'); return; }
      await onImport(items);
      onClose();
    } catch {
      setError('File tidak bisa dibaca. Pastikan itu file JSON dari Vokaloop.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold">Impor catatan</DialogTitle>
          <DialogDescription>Unggah file .json yang pernah kamu ekspor dari Vokaloop.</DialogDescription>
        </DialogHeader>
        <label
          className={cn('block cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors', dragOver ? 'border-primary bg-accent' : 'border-border hover:border-primary/50')}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) parseFile(f); }}
        >
          <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">Seret file ke sini, atau <span className="text-primary underline">pilih file</span></p>
          <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) parseFile(f); e.target.value = ''; }} />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
