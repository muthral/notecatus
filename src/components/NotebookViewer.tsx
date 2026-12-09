import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookmarkPlus, Check, Headphones, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useToast } from '@/components/ui/toast';
import NotebookEditor from '@/components/editor/NotebookEditor';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { notebookRepository } from '@/services/notebookRepository';
import type { Notebook } from '@/types';

const MODE_LABEL = { focus: 'Daftar kata', translate: 'Kata + arti', custom: 'Bebas' } as const;

interface Props {
  notebook: Notebook;
  originUsername?: string | null;
  onBack: () => void;
  backLabel?: string;
  onSaved?: (id: string) => void;
}

/** Tampilan baca-saja untuk catatan milik orang lain (tautan bagikan, publik, isi koleksi). */
export default function NotebookViewer({ notebook, originUsername, onBack, backLabel = 'Kembali', onSaved }: Props) {
  const { user, openAuth } = useAuth();
  const { canCreate, refresh } = useNotebooks();
  const { openPremium } = usePremiumModal();
  const toast = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const words = parseAudioBlocks(notebook.content);

  const save = async () => {
    if (!user) { openAuth('Masuk untuk menyimpan catatan ini ke akunmu.'); return; }
    const check = canCreate(notebook.mode);
    if (!check.ok) { openPremium(); return; }
    setSaving(true);
    try {
      const nb = await notebookRepository.createWithContent(user.id, {
        title: notebook.title, mode: notebook.mode, content: notebook.content,
        sourceLang: notebook.sourceLang || 'en-US', targetLang: notebook.targetLang || 'id-ID', globalLang: notebook.globalLang || 'en-US',
        origin_user_id: notebook.origin_user_id ?? notebook.user_id,
        origin_notebook_id: notebook.origin_notebook_id ?? notebook.id,
      });
      await refresh();
      setSaved(true);
      toast('Tersimpan di catatanmu');
      onSaved?.(nb.id);
    } catch (e) {
      console.error(e);
      toast('Gagal menyimpan. Coba lagi.', 'error');
    } finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon-lg" onClick={onBack} aria-label={backLabel}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          <h1 className="break-words font-heading text-2xl font-extrabold leading-tight">{notebook.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{MODE_LABEL[notebook.mode] ?? 'Catatan'}</span>
            <span>· {words.length} kata</span>
            {originUsername && <Link to={`/u/${originUsername}`} className="hover:underline">· Disalin dari @{originUsername}</Link>}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="h-11 gap-2 px-5 font-bold shadow-soft" disabled={!words.length}
          onClick={() => navigate('/play', { state: { external: { title: notebook.title, words } } })}><Headphones className="h-5 w-5" /> Putar</Button>
        {saved ? (
          <span className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-success/15 px-4 text-sm font-bold text-success"><Check className="h-4 w-4" /> Tersimpan</span>
        ) : (
          <Button variant="outline" className="h-11 gap-2 px-5 font-bold" onClick={save} disabled={saving}><BookmarkPlus className="h-5 w-5" /> {saving ? 'Menyimpan…' : user ? 'Simpan ke catatanku' : 'Masuk untuk menyimpan'}</Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Ketuk kata mana pun untuk mendengarnya.</p>
      <NotebookEditor content={notebook.content} editable={false} />
    </div>
  );
}
