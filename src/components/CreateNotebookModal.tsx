import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LangSelect from '@/components/editor/LangSelect';
import { useT } from '@/i18n';

interface Props {
  isOpen: boolean; onClose: () => void;
  onCreate: (title: string, langs: { sourceLang: string; targetLang: string }, useTemplate: boolean) => void;
}

export default function CreateNotebookModal({ isOpen, onClose, onCreate }: Props) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [sourceLang, setSourceLang] = useState('en-US');
  const [targetLang, setTargetLang] = useState('id-ID');
  const [useTemplate, setUseTemplate] = useState(false);
  useEffect(() => { if (isOpen) { setTitle(''); setUseTemplate(false); } }, [isOpen]);

  const submit = () => { onCreate(title.trim() || t('Untitled notebook'), { sourceLang, targetLang }, useTemplate); onClose(); };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle className="font-heading text-2xl">{t('New notebook')}</DialogTitle></DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="nb-title">{t('Name')}</Label>
          <Input id="nb-title" className="h-11" autoFocus maxLength={100} value={title} placeholder={t('e.g. German vocabulary')} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label>{t('Language')}</Label><LangSelect label={t('Language')} value={sourceLang} onChange={setSourceLang} className="h-11 w-full" /></div>
          <div className="space-y-1.5"><Label>{t('Translate to')}</Label><LangSelect label={t('Translate to')} value={targetLang} onChange={setTargetLang} className="h-11 w-full" /></div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-primary" checked={useTemplate} onChange={(e) => setUseTemplate(e.target.checked)} /> {t('Use vocabulary template')}
        </label>
        <Button className="h-11 w-full" onClick={submit}>{t('Create')}</Button>
      </DialogContent>
    </Dialog>
  );
}
