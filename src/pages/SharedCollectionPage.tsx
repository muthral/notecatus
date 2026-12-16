import { useEffect, useState } from 'react';
import { ArrowLeft, BookmarkPlus, Check, ChevronRight, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useToast } from '@/components/ui/toast';
import { notebookRepository } from '@/services/notebookRepository';
import { getCollectionByShareId } from '@/services/collection';
import { getProfileByUserId } from '@/services/profile';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { supabase } from '@/lib/supabase';
import NotebookViewer from '@/components/NotebookViewer';
import { useT } from '@/i18n';
import { Loading, EmptyState } from '@/components/brand/Illustrations';
import type { Collection, Notebook } from '@/types';

interface Props { shareId: string; onClose: () => void; onBack: () => void }

export default function SharedCollectionPage({ shareId, onBack }: Props) {
  const t = useT();
  const { user, openAuth } = useAuth();
  const { notebooks: mine } = useNotebooks();
  const { openPremium } = usePremiumModal();
  const toast = useToast();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState<Notebook | null>(null);
  const [origin, setOrigin] = useState<string | null>(null);

  useEffect(() => {
    getCollectionByShareId(shareId).then((d) => { if (d) { setCollection(d.collection); setNotebooks(d.notebooks); } }).finally(() => setLoading(false));
  }, [shareId]);

  const saveAll = async () => {
    if (!user) { openAuth(t('Sign in to save this folder to your account.')); return; }
    if (!user.is_premium && mine.length + notebooks.length > 50) { openPremium(); return; }
    setSaving(true);
    try {
      const { data: col, error } = await supabase.from('collections').insert({ user_id: user.id, name: `${(collection?.name || t('Folder')).slice(0, 48)} (${t('copy')})` }).select().single();
      if (error || !col) throw error;
      const created: string[] = [];
      for (const nb of notebooks) {
        const n = await notebookRepository.createWithContent(user.id, {
          title: nb.title, mode: nb.mode, content: nb.content,
          sourceLang: nb.sourceLang || 'en-US', targetLang: nb.targetLang || 'id-ID', globalLang: nb.globalLang || 'en-US',
          origin_user_id: nb.origin_user_id ?? nb.user_id, origin_notebook_id: nb.origin_notebook_id ?? nb.id,
        });
        created.push(n.id);
      }
      if (created.length) await supabase.from('collection_notebooks').insert(created.map((id) => ({ collection_id: col.id, notebook_id: id })));
      setSaved(true);
      toast(t('Folder saved to your account'));
    } catch (e) { console.error(e); toast(t('Could not save the folder.'), 'error'); }
    finally { setSaving(false); }
  };

  const openOne = async (nb: Notebook) => {
    setOpen(nb);
    setOrigin(nb.origin_notebook_id && nb.origin_user_id ? (await getProfileByUserId(nb.origin_user_id))?.username || null : null);
  };

  if (loading) return <Loading label={t('Loading…')} />;
  if (!collection) return <EmptyState title={t('Folder not found')} action={<Button className="h-10" onClick={onBack}>{t('Back')}</Button>}>{t('This link is no longer shared, or it was mistyped.')}</EmptyState>;
  if (open) return <NotebookViewer notebook={open} originUsername={origin} onBack={() => setOpen(null)} backLabel={t('Back to folder')} />;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon-lg" onClick={onBack} aria-label={t('Back')}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 break-words font-heading text-2xl"><FolderOpen className="h-6 w-6 shrink-0 text-primary" />{collection.name}</h1>
          <p className="text-xs text-muted-foreground">{t('{n} notebooks', { n: notebooks.length })} · {t('shared folder')}</p>
        </div>
      </div>
      {saved ? (
        <span className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-success/15 px-4 text-sm font-bold text-success"><Check className="h-4 w-4" /> {t('Saved to your account')}</span>
      ) : (
        <Button className="h-11 gap-2 px-5 font-bold shadow-soft" onClick={saveAll} disabled={saving || !notebooks.length}><BookmarkPlus className="h-5 w-5" /> {saving ? t('Saving…') : user ? t('Save all to my account') : t('Sign in to save')}</Button>
      )}
      <ul className="space-y-2">
        {notebooks.length === 0 && <li className="py-8 text-center text-muted-foreground">{t('This folder is empty.')}</li>}
        {notebooks.map((nb) => (
          <li key={nb.id}>
            <button onClick={() => openOne(nb)} className="flex w-full items-center justify-between gap-3 rounded-2xl border bg-card p-4 text-left shadow-soft transition hover:border-primary/50">
              <span className="min-w-0"><span className="block truncate font-heading text-base">{nb.title}</span><span className="text-xs text-muted-foreground">{t('{n} words', { n: parseAudioBlocks(nb.content).length })}</span></span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
