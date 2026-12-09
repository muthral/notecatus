import { useEffect, useState } from 'react';
import { Crown, ListChecks, Languages, Shapes } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { NotebookMode } from '@/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, mode: NotebookMode) => void;
  onNeedPremium: () => void;
  isPremium?: boolean;
}

const MODES: { id: NotebookMode; icon: typeof ListChecks; name: string; desc: string; example: string; premium: boolean }[] = [
  { id: 'focus', icon: ListChecks, name: 'Daftar kata', desc: 'Satu kata per baris. Paling simpel, cocok untuk mulai.', example: 'apple · banana · cat', premium: false },
  { id: 'translate', icon: Languages, name: 'Kata + arti', desc: 'Pasangan kata dan terjemahannya, dibacakan bergantian.', example: 'apple → apel', premium: true },
  { id: 'custom', icon: Shapes, name: 'Bebas', desc: 'Tulis bebas, sisipkan blok suara di mana saja.', example: 'I eat an [apple]', premium: true },
];

export default function CreateNotebookModal({ isOpen, onClose, onCreate, onNeedPremium, isPremium = false }: Props) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<NotebookMode>('focus');

  useEffect(() => { if (isOpen) { setTitle(''); setMode('focus'); } }, [isOpen]);

  const pick = (m: (typeof MODES)[number]) => {
    if (m.premium && !isPremium) { onNeedPremium(); return; }
    setMode(m.id);
  };

  const submit = () => {
    onCreate(title.trim() || 'Catatan baru', mode);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-extrabold">Catatan baru</DialogTitle>
          <DialogDescription>Beri nama, lalu pilih bentuk catatan. Bisa kamu isi sebentar lagi.</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="nb-title">Judul</Label>
          <Input id="nb-title" className="h-10" autoFocus maxLength={100} value={title} placeholder="mis. Kosakata Unit 3"
            onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">Bentuk catatan</legend>
          {MODES.map((m) => {
            const Icon = m.icon;
            const locked = m.premium && !isPremium;
            return (
              <button key={m.id} type="button" onClick={() => pick(m)} aria-pressed={mode === m.id}
                className={cn('flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition',
                  mode === m.id ? 'border-primary bg-accent' : 'border-border hover:border-primary/40', locked && 'opacity-80')}>
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background"><Icon className="h-5 w-5 text-primary" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-bold">{m.name}{locked && <Crown className="h-3.5 w-3.5 text-warning" />}</span>
                  <span className="block text-xs text-muted-foreground">{m.desc}</span>
                  <span className="mt-1 inline-block rounded-md bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{m.example}</span>
                </span>
              </button>
            );
          })}
        </fieldset>

        <Button className="h-11 w-full text-base font-bold" onClick={submit}>Buat catatan</Button>
      </DialogContent>
    </Dialog>
  );
}
