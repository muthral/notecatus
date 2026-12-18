import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { vocabTemplate } from '@/utils/template';
import { ArrowLeft, Cloud, FolderPlus, ScanLine, Upload } from 'lucide-react';
import { useT } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useCollection';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useUserStats } from '@/hooks/useUserStats';
import { notebookRepository } from '@/services/notebookRepository';
import { publishCollection, unpublishCollection } from '@/services/collection';
import { limitsFor } from '@/lib/limits';
import { parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { useToast } from '@/components/ui/toast';
import NotebookCard from '@/components/library/NotebookCard';
import CollectionList from '@/components/library/CollectionList';
import ShareModal from '@/components/library/ShareModal';
import AddToCollectionModal from '@/components/library/AddToCollectionModal';
import ConfirmModal from '@/components/ConfirmModal';
import ImportModal from '@/components/ImportModal';
import CreateNotebookModal from '@/components/CreateNotebookModal';
import { EmptyState, Loading } from '@/components/brand/Illustrations';
import type { Collection, Notebook } from '@/types';

const PREVIEW_COUNT = 8;
const PAGE_SIZE = 24;

export default function NotesPage({ mode = 'home' }: { mode?: 'home' | 'all' }) {
  const t = useT();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { openPremium } = usePremiumModal();
  const nbs = useNotebooks();
  const col = useCollection(user?.id);
  const { stats } = useUserStats(user?.id);
  const limits = limitsFor(user?.is_premium);

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'recent' | 'name'>('recent');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [showNewCol, setShowNewCol] = useState(false);
  const [shareNb, setShareNb] = useState<Notebook | null>(null);
  const [shareCol, setShareCol] = useState<Collection | null>(null);
  const [addTo, setAddTo] = useState<Notebook | null>(null);
  const [del, setDel] = useState<{ type: 'notebook' | 'collection'; id: string; name: string } | null>(null);

  const { loadCollections } = col;
  useEffect(() => { loadCollections(); }, [loadCollections]);
  // Saat menyeret kartu ke tepi atas/bawah layar, halaman ikut bergulir.
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      const edge = 110;
      if (e.clientY < edge) window.scrollBy(0, -18);
      else if (e.clientY > window.innerHeight - edge) window.scrollBy(0, 18);
    };
    window.addEventListener('dragover', onDragOver);
    return () => window.removeEventListener('dragover', onDragOver);
  }, []);

  const isLoggedIn = !!user;

  const startNew = () => {
    const check = nbs.canCreate();
    if (!check.ok) {
      if (check.reason === 'guest-limit') openAuth(t('Guests can keep 3 notebooks on this device. Sign in to create more. Your notebooks will be moved to your account.'));
      else openPremium();
      return;
    }
    setShowCreate(true);
  };

  const [picked, setPicked] = useState<string[] | null>(null); // null = tidak sedang memilih
  const [askBulk, setAskBulk] = useState(false);
  const bulkDelete = async () => {
    const ids = (picked ?? []).filter((id) => filtered.some((n) => n.id === id));
    setAskBulk(false); setPicked(null);
    try { for (const id of ids) await nbs.remove(id); await loadCollections(); }
    catch { toast(t('Something went wrong. Please try again.'), 'error'); }
  };

  /** Import zip/folder: otomatis dibuatkan folder bernama sama, lalu notebook-nya dimasukkan. */
  const importToFolders = async (made: Notebook[], groups: (string | undefined)[]) => {
    const names = [...new Set(groups.filter(Boolean))] as string[];
    if (!names.length) return;
    if (!isLoggedIn) { toast(t('Sign in to create folders.'), 'error'); return; }
    let count = col.collections.length;
    for (const name of names) {
      if (count >= limits.folders) { toast(t('Folder limit reached.'), 'error'); openPremium(); return; }
      try {
        const folder = await col.createCollection(name.slice(0, 100));
        if (!folder) continue;
        count++;
        for (const [i, nb] of made.entries()) if (groups[i] === name) await col.addToCollection(folder.id, nb.id);
      } catch { toast(t('Could not create the folder.'), 'error'); }
    }
  };

  const create = async (title: string, langs: { sourceLang: string; targetLang: string }, useTemplate: boolean) => {
    try {
      const nb = await nbs.create(title, langs);
      if (useTemplate) await nbs.save(nb.id, { content: vocabTemplate(langs.sourceLang) });
      navigate(`/notes/${nb.id}/edit`);
    } catch (e) { console.error(e); toast(t('Could not create the notebook. Check your connection.'), 'error'); }
  };

  const newCollection = async () => {
    const n = newColName.trim();
    if (!n) return;
    try { await col.createCollection(n); setNewColName(''); setShowNewCol(false); toast(t('Folder created')); }
    catch { toast(t('Could not create the folder.'), 'error'); }
  };

  const askNewCollection = () => {
    if (!isLoggedIn) { openAuth(t('Sign in to create folders.')); return; }
    if (col.collections.length >= limits.folders) { openPremium(); return; }
    setShowNewCol(true);
  };

  const confirmDelete = async () => {
    if (!del) return;
    try {
      if (del.type === 'notebook') await nbs.remove(del.id); else await col.removeCollection(del.id);
      toast(del.type === 'notebook' ? t('Notebook deleted') : t('Folder deleted'));
    } catch { toast(t('Could not delete.'), 'error'); }
  };

  const togglePublicNb = async (id: string, isPublic: boolean) => {
    try { await nbs.setPublic(id, isPublic); toast(isPublic ? t('Notebook is now public') : t('Notebook is now private')); }
    catch { toast(t('Could not change visibility.'), 'error'); }
  };

  const togglePublicCol = async (id: string, isPublic: boolean) => {
    try { await col.setPublic(id, isPublic); await nbs.refresh(); toast(isPublic ? t('Folder is shown on your profile') : t('Folder is hidden from your profile')); }
    catch { toast(t('Could not change visibility.'), 'error'); }
  };

  const memberOf = useMemo(
    () => (addTo ? col.collections.filter((c) => (col.collectionNotebooks[c.id] || []).includes(addTo.id)).map((c) => c.id) : []),
    [addTo, col.collections, col.collectionNotebooks]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = nbs.notebooks.filter((n) => n.title.toLowerCase().includes(q));
    return sort === 'name' ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  }, [nbs.notebooks, search, sort]);
  const isAll = mode === 'all';
  const shown = isAll ? filtered.slice(0, visible) : nbs.notebooks.slice(0, PREVIEW_COUNT);
  const totalWords = useMemo(() => nbs.notebooks.reduce((sum, n) => sum + parseAudioBlocks(n.content).length, 0), [nbs.notebooks]);
  const origin = window.location.origin;

  return (
    <div className="space-y-11">
      <section className="flex items-start gap-2">
        {isAll && <Button variant="ghost" size="icon-lg" className="mt-1" onClick={() => navigate('/notes')} aria-label={t('Back')}><ArrowLeft className="h-5 w-5" /></Button>}
        <div>
          <h1 className="font-heading text-4xl tracking-tight">{isAll ? t('All notebooks') : t('Notebooks')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('{n} notebooks', { n: nbs.notebooks.length })} · {t('{n} words', { n: totalWords })}</p>
        </div>
      </section>

      {!isLoggedIn && !isAll && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
          <Cloud className="h-5 w-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm">{t('You are not signed in. Notebooks are stored on this device only.')}</p>
          <Button className="h-9" onClick={() => openAuth(t('Sign in to save your notebooks to the cloud.'))}>{t('Sign in')}</Button>
        </div>
      )}

      {/* Kartu aksi utama dengan latar tema */}
      {!isAll && (
      <section className="overflow-hidden rounded-2xl border bg-card md:grid md:grid-cols-[1.3fr_1fr]">
        <div className="p-7 md:p-9">
          <h2 className="font-heading text-3xl">{t('Create a notebook')}</h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">{t('Pick a language, add words, then play audio or take a quiz.')}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button className="h-11 px-6" onClick={startNew}>{t('New notebook')}</Button>
            <Button variant="outline" className="h-11 gap-2 px-5" onClick={() => navigate('/scan')}><ScanLine className="h-4 w-4" /> {t('Scan a book page')}</Button>
          </div>
        </div>
        <div className="art min-h-32" aria-hidden />
      </section>
      )}

      {/* NOTEBOOK */}
      <section aria-labelledby="nb-h">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 id="nb-h" className="font-heading text-2xl">{t('Your notebooks')}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{nbs.notebooks.length} / {limits.notebooks}</p>
          </div>
          {isLoggedIn && <Button variant="ghost" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={() => setShowImport(true)}><Upload className="h-3.5 w-3.5" /> {t('Import')}</Button>}
        </div>

        {isAll && nbs.notebooks.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setVisible(PAGE_SIZE); }} placeholder={t('Search notebooks')} aria-label={t('Search notebooks')} className="h-11 min-w-0 flex-1 bg-card sm:max-w-xs" />
            <select value={sort} onChange={(e) => setSort(e.target.value as 'recent' | 'name')} aria-label={t('Sort by')} className="h-11 rounded-lg border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="recent">{t('Recently updated')}</option><option value="name">{t('Name (A–Z)')}</option>
            </select>
          </div>
        )}

        {nbs.notebooks.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
            {picked === null ? <Button variant="ghost" className="h-8 text-xs" onClick={() => setPicked([])}>{t('Select')}</Button> : (
              <>
                <span className="mr-auto text-sm font-semibold">{t('{n} selected', { n: filtered.filter((x) => picked.includes(x.id)).length })}</span>
                <Button variant="outline" className="h-9" onClick={() => setPicked(filtered.every((x) => picked.includes(x.id)) ? [] : filtered.map((x) => x.id))}>{t('Select all')}</Button>
                <Button variant="outline" className="h-9 text-destructive" disabled={!filtered.some((x) => picked.includes(x.id))} onClick={() => setAskBulk(true)}>{t('Delete')}</Button>
                <Button variant="ghost" className="h-9" onClick={() => setPicked(null)}>{t('Cancel')}</Button>
              </>
            )}
          </div>
        )}

        {nbs.loading ? <Loading label={t('Loading…')} /> : nbs.notebooks.length === 0 ? (
          <EmptyState title={t('No notebooks yet')} action={<Button className="h-11 px-6" onClick={startNew}>{t('Create notebook')}</Button>} />
        ) : isAll && filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t('No notebooks match “{q}”.', { q: search })}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(picked ? filtered : shown).map((nb) => (
                <div key={nb.id} className="relative grid min-w-0">
                <NotebookCard notebook={nb} isLoggedIn={isLoggedIn}
                  onOpen={(id) => navigate(`/notes/${id}`)} onQuiz={(id) => navigate(`/quiz/${id}`)} onEdit={(id) => navigate(`/notes/${id}/edit`)}
                  onDelete={(id) => setDel({ type: 'notebook', id, name: nbs.get(id)?.title || t('this notebook') })}
                  onShare={(id) => setShareNb(nbs.get(id))} onTogglePublic={togglePublicNb} onAddToCollection={(id) => setAddTo(nbs.get(id))} />
                  {picked && (
                    <button type="button" aria-pressed={picked.includes(nb.id)} aria-label={nb.title}
                      className={`absolute inset-0 z-20 rounded-2xl border-2 ${picked.includes(nb.id) ? 'border-primary bg-primary/10' : 'border-transparent'}`}
                      onClick={() => setPicked((p) => (p!.includes(nb.id) ? p!.filter((x) => x !== nb.id) : [...p!, nb.id]))}>
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border bg-card text-sm font-bold text-primary">{picked.includes(nb.id) ? '✓' : ''}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!picked && !isAll && nbs.notebooks.length > PREVIEW_COUNT && (
              <div className="mt-5 flex justify-center"><Button variant="outline" className="h-10 px-6" onClick={() => navigate('/notebooks')}>{t('View all {n} notebooks', { n: nbs.notebooks.length })}</Button></div>
            )}
            {!picked && isAll && filtered.length > visible && (
              <div className="mt-5 flex flex-col items-center gap-2">
                <p className="text-xs text-muted-foreground">{t('Showing {a} of {b}', { a: visible, b: filtered.length })}</p>
                <Button variant="outline" className="h-10 px-6" onClick={() => setVisible((v) => v + PAGE_SIZE)}>{t('Load more')}</Button>
              </div>
            )}
          </>
        )}
      </section>

      {/* FOLDER */}
      {isLoggedIn && !isAll && (
        <section aria-labelledby="col-h">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 id="col-h" className="font-heading text-2xl">{t('Folders')}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{col.collections.length} / {limits.folders}</p>
            </div>
            {!showNewCol && <Button variant="ghost" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={askNewCollection}><FolderPlus className="h-3.5 w-3.5" /> {t('New folder')}</Button>}
          </div>
          {showNewCol && (
            <div className="mb-3 flex gap-2">
              <Input autoFocus className="h-10 bg-card" placeholder={t('Folder name')} maxLength={60} value={newColName} onChange={(e) => setNewColName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && newCollection()} />
              <Button className="h-10" onClick={newCollection} disabled={!newColName.trim()}>{t('Create')}</Button>
              <Button variant="outline" className="h-10" onClick={() => setShowNewCol(false)}>{t('Cancel')}</Button>
            </div>
          )}
          <CollectionList
            collections={col.collections} notebooks={nbs.notebooks} collectionNotebooks={col.collectionNotebooks} loading={col.loading}
            onRename={(id, n) => col.renameCollection(id, n).catch(() => toast(t('Could not rename.'), 'error'))}
            onDelete={(id) => setDel({ type: 'collection', id, name: col.collections.find((c) => c.id === id)?.name || t('this folder') })}
            onDrop={(c, n) => col.addToCollection(c, n).then(() => toast(t('Added to folder'))).catch(() => toast(t('Could not add to folder.'), 'error'))}
            onReadNotebook={(id) => navigate(`/notes/${id}`)}
            onShareCollection={(id) => setShareCol(col.collections.find((c) => c.id === id) ?? null)}
            onTogglePublicCollection={togglePublicCol}
            onAddMany={async (c, ids) => { try { for (const id of ids) await col.addToCollection(c, id); toast(t('Added to folder')); } catch { toast(t('Could not add to folder.'), 'error'); } }}
            onRemoveNotebook={(c, n) => col.removeFromCollection(c, n).catch(() => toast(t('Could not remove from folder.'), 'error'))}
          />
          {!col.loading && col.collections.length === 0 && !showNewCol && <p className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">{t('No folders yet.')}</p>}
        </section>
      )}

      {/* PROGRESS */}
      {!isAll && (
      <section>
        <h2 className="mb-5 font-heading text-2xl">{t('Progress')}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [String(nbs.notebooks.length), t('Notebooks'), 'bg-tint1'],
            [String(totalWords), t('Words'), 'bg-tint2'],
            [isLoggedIn ? String(stats?.streak_days ?? 0) : '–', t('Day streak'), 'bg-tint3'],
            [isLoggedIn ? String(stats?.total_quizzes ?? 0) : '–', t('Quizzes'), 'bg-tint4'],
          ].map(([value, label, tint]) => (
            <div key={label} className={`rounded-2xl p-5 ${tint}`}><p className="mb-1 font-heading text-3xl">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div>
          ))}
        </div>
      </section>
      )}

      <CreateNotebookModal isOpen={showCreate} onClose={() => setShowCreate(false)} onCreate={create} />
      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} onImport={async (items, skipped, groups) => { const made = await nbs.importMany(items); await importToFolders(made, groups); toast(t('{n} notebooks imported', { n: items.length })); if (skipped) toast(t('{n} notebooks were skipped because they exceed the block limit.', { n: skipped }), 'error'); }} />

      {shareNb && (
        <ShareModal isOpen title={t('Share notebook')} shareUrl={shareNb.share_id ? `${origin}/s/${shareNb.share_id}` : ''} isPublished={!!shareNb.is_published}
          onPublish={async () => { const id = await notebookRepository.publish(shareNb.id); setShareNb({ ...shareNb, is_published: true, share_id: id }); nbs.refresh(); }}
          onUnpublish={async () => { await notebookRepository.unpublish(shareNb.id); setShareNb({ ...shareNb, is_published: false, share_id: null }); nbs.refresh(); }}
          onClose={() => setShareNb(null)} />
      )}
      {shareCol && (
        <ShareModal isOpen title={t('Share folder')} shareUrl={shareCol.share_id ? `${origin}/folder/${shareCol.share_id}` : ''} isPublished={!!shareCol.is_published && !!shareCol.share_id}
          onPublish={async () => { const id = await publishCollection(shareCol.id); setShareCol({ ...shareCol, is_published: true, share_id: id }); loadCollections(); }}
          onUnpublish={async () => { await unpublishCollection(shareCol.id); setShareCol({ ...shareCol, is_published: false, share_id: null }); loadCollections(); }}
          onClose={() => setShareCol(null)} />
      )}
      <AddToCollectionModal isOpen={!!addTo} notebookTitle={addTo?.title ?? ''} collections={col.collections} memberOf={memberOf}
        canCreate={col.collections.length < limits.folders} onUpgrade={openPremium}
        onToggle={(c, add) => addTo && (add ? col.addToCollection(c, addTo.id) : col.removeFromCollection(c, addTo.id)).catch(() => toast(t('Could not update folder.'), 'error'))}
        onCreate={async (name) => { const c = await col.createCollection(name); if (c && addTo) await col.addToCollection(c.id, addTo.id); }}
        onClose={() => setAddTo(null)} />
      <ConfirmModal isOpen={askBulk} onClose={() => setAskBulk(false)} onConfirm={bulkDelete}
        title={t('Delete selected notebooks?')} description={t('{n} selected', { n: filtered.filter((x) => picked?.includes(x.id)).length })} />
      <ConfirmModal isOpen={!!del} onClose={() => setDel(null)} onConfirm={confirmDelete}
        title={del?.type === 'notebook' ? t('Delete notebook?') : t('Delete folder?')}
        description={del ? (del.type === 'collection' ? t('“{name}” will be deleted. Notebooks inside are not deleted.', { name: del.name }) : t('“{name}” will be deleted. This cannot be undone.', { name: del.name })) : ''} />
    </div>
  );
}
