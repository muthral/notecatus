import { useState } from 'react';
import { Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n';
import { MAX_TRANSLATION_BLOCKS, MAX_WORD_BLOCKS } from '@/lib/limits';
import { countBlocks } from '@/utils/notebookDoc';
import type { NotebookDraft } from '@/services/notebookRepository';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImport: (notebooks: NotebookDraft[], skipped: number) => Promise<void> | void;
}

const MODES = ['focus', 'translate', 'custom'];

export default function ImportModal({ isOpen, onClose, onImport }: Props) {
  const t = useT();
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const parseFile = async (file: File) => {
    setError('');
    if (!file.name.toLowerCase().endsWith('.json')) { setError(t('Choose a .json file exported from notecatus.')); return; }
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
      if (!items.length) { setError(t('This file does not contain valid notebooks.')); return; }
      const ok = items.filter((it) => { const c = countBlocks(it.content); return c.words <= MAX_WORD_BLOCKS && c.translations <= MAX_TRANSLATION_BLOCKS; });
      if (!ok.length) { setError(t('These notebooks exceed the limit of {a} word blocks or {b} translation blocks.', { a: MAX_WORD_BLOCKS, b: MAX_TRANSLATION_BLOCKS })); return; }
      await onImport(ok, items.length - ok.length);
      onClose();
    } catch {
      setError(t('Could not read the file. Make sure it is a JSON export from notecatus.'));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">{t('Import notebooks')}</DialogTitle>
          <DialogDescription>{t('Upload a .json file exported from notecatus.')}</DialogDescription>
        </DialogHeader>
        <label
          className={cn('block cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors', dragOver ? 'border-primary bg-accent' : 'border-border hover:border-primary/50')}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) parseFile(f); }}
        >
          <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">{t('Drop a file here, or')} <span className="text-primary underline">{t('browse')}</span></p>
          <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) parseFile(f); e.target.value = ''; }} />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
