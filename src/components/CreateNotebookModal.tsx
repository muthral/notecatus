import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LangSelect from '@/components/editor/LangSelect';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, langs: { sourceLang: string; targetLang: string }) => void;
}

export default function CreateNotebookModal({ isOpen, onClose, onCreate }: Props) {
  const [title, setTitle] = useState('');
  const [sourceLang, setSourceLang] = useState('en-US');
  const [targetLang, setTargetLang] = useState('id-ID');

  useEffect(() => { if (isOpen) setTitle(''); }, [isOpen]);

  const submit = () => { onCreate(title.trim() || 'Notebook baru', { sourceLang, targetLang }); onClose(); };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Notebook baru</DialogTitle>
          <DialogDescription>Beri nama dan pilih bahasanya. Semuanya bisa diubah nanti.</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="nb-title">Nama notebook</Label>
          <Input id="nb-title" className="h-11" autoFocus maxLength={100} value={title} placeholder="mis. Kosakata Jerman"
            onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Bahasa kata</Label>
            <LangSelect label="Bahasa kata" value={sourceLang} onChange={setSourceLang} className="h-11 w-full" />
          </div>
          <div className="space-y-1.5">
            <Label>Terjemahan ke</Label>
            <LangSelect label="Bahasa terjemahan" value={targetLang} onChange={setTargetLang} className="h-11 w-full" />
          </div>
        </div>
        <p className="-mt-1 text-xs text-muted-foreground">Terjemahan opsional. Kamu bisa menambahkannya per kata atau ke semua baris kapan saja.</p>

        <Button className="h-11 w-full font-semibold" onClick={submit}>Buat notebook</Button>
      </DialogContent>
    </Dialog>
  );
}
