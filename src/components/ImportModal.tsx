import { strFromU8, unzipSync } from 'fflate';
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
  onImport: (items: NotebookDraft[], skipped: number, groups: (string | undefined)[]) => Promise<void> | void;
}

const MODES = ['focus', 'translate', 'custom'];

export default function ImportModal({ isOpen, onClose, onImport }: Props) {
  const t = useT();
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const groupOf = new WeakMap<File, string>();
  const parseFiles = async (files: File[]) => {
    setError('');
    const texts: { text: string; group?: string }[] = [];
    try {
      for (const file of files) {
        if (/\.zip$/i.test(file.name)) {
          const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => /\.json$/i.test(f.name) && !f.name.startsWith('__MACOSX') && f.originalSize < 2_000_000 });
          Object.values(entries).forEach((d) => texts.push({ text: strFromU8(d), group: file.name.replace(/\.zip$/i, '') }));
        } else if (/\.json$/i.test(file.name)) texts.push({ text: await file.text(), group: groupOf.get(file) ?? (file.webkitRelativePath ? file.webkitRelativePath.split('/')[0] : undefined) });
      }
      const raw = texts.flatMap((x) => { try { const d = JSON.parse(x.text); return (Array.isArray(d) ? d : [d]).map((it: any) => ({ it, group: x.group })); } catch { return []; } });
      const valid = raw.filter(({ it }: any) => it && it.content?.type === 'doc');
      const items = valid.map(({ it }: any): NotebookDraft => ({
        title: String(it.title || 'Tanpa judul').slice(0, 100),
        mode: MODES.includes(it.mode) ? it.mode : 'focus',
        content: it.content,
        sourceLang: it.sourceLang || 'en-US',
        targetLang: it.targetLang || 'id-ID',
        globalLang: it.globalLang || 'en-US',
      }));
      if (!items.length) { setError(t('This file does not contain valid notebooks.')); return; }
      const fits = items.map((it) => { const c = countBlocks(it.content); return c.words <= MAX_WORD_BLOCKS && c.translations <= MAX_TRANSLATION_BLOCKS; });
      const ok = items.filter((_, i) => fits[i]);
      const groups = valid.filter((_, i) => fits[i]).map((v: any) => v.group as string | undefined);
      if (!ok.length) { setError(t('These notebooks exceed the limit of {a} word blocks or {b} translation blocks.', { a: MAX_WORD_BLOCKS, b: MAX_TRANSLATION_BLOCKS })); return; }
      await onImport(ok, items.length - ok.length, groups);
      onClose();
    } catch {
      setError(t('Could not read the file. Make sure it is a JSON export from notecatus.'));
    }
  };

  /** Folder yang diseret harus ditelusuri sendiri. */
  const drop = async (dt: DataTransfer) => {
    const entries = Array.from(dt.items ?? []).map((i) => i.webkitGetAsEntry?.()).filter(Boolean) as any[];
    if (!entries.length) return parseFiles(Array.from(dt.files));
    const out: File[] = [];
    let top: string | undefined;
    const walk = async (e: any, depth = 0): Promise<void> => {
      if (depth === 0) top = e.isDirectory ? e.name : undefined;
      if (e.isFile) { const f = await new Promise<File>((ok, no) => e.file(ok, no)); if (top) groupOf.set(f, top); out.push(f); return; }
      const reader = e.createReader();
      for (;;) {
        const batch: any[] = await new Promise((ok, no) => reader.readEntries(ok, no));
        if (!batch.length) return;
        for (const c of batch) await walk(c, depth + 1);
      }
    };
    for (const e of entries) await walk(e);
    return parseFiles(out);
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) parseFiles(f); };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">{t('Import notebooks')}</DialogTitle>
          <DialogDescription>{t('Upload .json files exported from notecatus, or a zip of them.')}</DialogDescription>
        </DialogHeader>
        <label
          className={cn('block cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors', dragOver ? 'border-primary bg-accent' : 'border-border hover:border-primary/50')}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); drop(e.dataTransfer); }}
        >
          <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">{t('Drop files, a folder or a zip here, or')} <span className="text-primary underline">{t('browse')}</span></p>
          <input type="file" multiple accept=".json,.zip,application/json,application/zip" className="hidden" onChange={pick} />
        </label>
        <label className="cursor-pointer text-center text-sm text-primary underline">
          {t('Choose a folder')}
          <input type="file" multiple className="hidden" onChange={pick} {...({ webkitdirectory: '' } as object)} />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
