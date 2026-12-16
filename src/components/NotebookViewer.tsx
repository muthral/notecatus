import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookmarkPlus, Check, ListChecks } from 'lucide-react';
import NotebookPlayer from '@/components/editor/NotebookPlayer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useToast } from '@/components/ui/toast';
import { useT } from '@/i18n';
import NotebookEditor from '@/components/editor/NotebookEditor';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { notebookRepository } from '@/services/notebookRepository';
import type { Notebook } from '@/types';

interface Props {
  notebook: Notebook;
  originUsername?: string | null;
  onBack: () => void;
  backLabel?: string;
  onSaved?: (id: string) => void;
}

/** Tampilan baca-saja untuk notebook milik orang lain (tautan bagikan, publik, isi folder). */
export default function NotebookViewer({ notebook, originUsername, onBack, backLabel, onSaved }: Props) {
  const t = useT();
  const { user, openAuth } = useAuth();
  const { canCreate, refresh } = useNotebooks();
  const { openPremium } = usePremiumModal();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const words = parseAudioBlocks(notebook.content);

  const save = async () => {
    if (!user) { openAuth(t('Sign in to save this notebook to your account.')); return; }
    const check = canCreate();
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
      toast(t('Saved to your notebooks'));
      onSaved?.(nb.id);
    } catch (e) {
      console.error(e);
      toast(t('Could not save. Please try again.'), 'error');
    } finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon-lg" onClick={onBack} aria-label={backLabel ?? t('Back')}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          <h1 className="break-words font-heading text-3xl leading-tight">{notebook.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{t('{n} words', { n: words.length })}</span>
            {originUsername && <Link to={`/u/${originUsername}`} className="hover:underline">· {t('Copied from @{name}', { name: originUsername })}</Link>}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {saved ? (
          <span className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-success/15 px-4 text-sm font-bold text-success"><Check className="h-4 w-4" /> {t('Saved')}</span>
        ) : (
          <Button variant="outline" className="h-11 gap-2 px-5 font-bold" onClick={save} disabled={saving}><BookmarkPlus className="h-5 w-5" /> {saving ? t('Saving…') : user ? t('Save to my notebooks') : t('Sign in to save')}</Button>
        )}
      </div>
      <NotebookPlayer words={words} />
      <p className="text-xs text-muted-foreground">{t('Click a word to hear it.')}</p>
      <NotebookEditor content={notebook.content} editable={false} />
    </div>
  );
}
