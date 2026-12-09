import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, FilePlus2, FolderPlus, PencilLine, Plus, Upload, Headphones, HelpCircle, Cloud, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useCollection';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { notebookRepository } from '@/services/notebookRepository';
import { publishCollection, unpublishCollection } from '@/services/collection';
import { useToast } from '@/components/ui/toast';
import NotebookCard from '@/components/library/NotebookCard';
import CollectionList from '@/components/library/CollectionList';
import ShareModal from '@/components/library/ShareModal';
import AddToCollectionModal from '@/components/library/AddToCollectionModal';
import ConfirmModal from '@/components/ConfirmModal';
import ImportModal from '@/components/ImportModal';
import CreateNotebookModal from '@/components/CreateNotebookModal';
import { GuideCard } from '@/components/common/GuideCard';
import { MascotMessage, LoadingCat, QuestArt } from '@/components/brand/Illustrations';
import type { Collection, Notebook, NotebookMode } from '@/types';

const FREE_COLLECTIONS = 3;

export default function NotesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { openPremium } = usePremiumModal();
  const nbs = useNotebooks();
  const col = useCollection(user?.id);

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

  const isLoggedIn = !!user;
  const isPremium = !!user?.is_premium;

  const startNew = () => {
    const check = nbs.canCreate('focus');
    if (!check.ok) {
      if (check.reason === 'guest-limit') openAuth('Tamu bisa menyimpan 1 catatan di perangkat ini. Masuk untuk membuat lebih banyak. Catatanmu yang ada ikut dipindahkan ke akun.');
      else openPremium();
      return;
    }
    setShowCreate(true);
  };

  const create = async (title: string, mode: NotebookMode) => {
    try {
      const nb = await nbs.create(title, mode);
      navigate(`/notes/${nb.id}/edit`);
    } catch (e) {
      console.error(e);
      toast('Gagal membuat catatan. Periksa koneksimu.', 'error');
    }
  };

  const newCollection = async (name?: string) => {
    const n = (name ?? newColName).trim();
    if (!n) return;
    try { await col.createCollection(n); setNewColName(''); setShowNewCol(false); toast('Koleksi dibuat'); }
    catch { toast('Gagal membuat koleksi', 'error'); }
  };

  const askNewCollection = () => {
    if (!isLoggedIn) { openAuth('Koleksi tersimpan di akunmu. Masuk dulu ya.'); return; }
    if (!isPremium && col.collections.length >= FREE_COLLECTIONS) { openPremium(); return; }
    setShowNewCol(true);
  };

  const confirmDelete = async () => {
    if (!del) return;
    try {
      if (del.type === 'notebook') await nbs.remove(del.id);
      else await col.removeCollection(del.id);
      toast(del.type === 'notebook' ? 'Catatan dihapus' : 'Koleksi dihapus');
    } catch { toast('Gagal menghapus', 'error'); }
  };

  const togglePublicNb = async (id: string, isPublic: boolean) => {
    try { await nbs.setPublic(id, isPublic); toast(isPublic ? 'Catatan sekarang publik' : 'Catatan sekarang privat'); }
    catch { toast('Gagal mengubah visibilitas', 'error'); }
  };

  const togglePublicCol = async (id: string, isPublic: boolean) => {
    try { await col.setPublic(id, isPublic); await nbs.refresh(); toast(isPublic ? 'Koleksi sekarang publik' : 'Koleksi sekarang privat'); }
    catch { toast('Gagal mengubah visibilitas', 'error'); }
  };

  const memberOf = useMemo(
    () => (addTo ? col.collections.filter((c) => (col.collectionNotebooks[c.id] || []).includes(addTo.id)).map((c) => c.id) : []),
    [addTo, col.collections, col.collectionNotebooks]
  );

  const origin = window.location.origin;
  const sort = nbs.notebooks;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-extrabold">Catatanku</h1>
          <p className="text-sm text-muted-foreground">Tempat kosakata barumu. Tulis di sini, lalu putar atau uji.</p>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn && <Button variant="outline" className="h-10 gap-1.5" onClick={() => setShowImport(true)}><Upload className="h-4 w-4" /> Impor</Button>}
          <Button className="h-10 gap-1.5 px-4 font-bold shadow-soft" onClick={startNew}><Plus className="h-4 w-4" /> Catatan baru</Button>
        </div>
      </div>

      {!isLoggedIn && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-sky p-4">
          <Cloud className="h-5 w-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm"><b>Kamu belum masuk.</b> Catatan tersimpan sementara di perangkat ini. Masuk supaya tersimpan aman di cloud dan bisa dibuka dari mana saja.</p>
          <Button className="h-9" onClick={() => openAuth('Masuk untuk menyimpan catatanmu ke cloud.')}>Masuk / Daftar</Button>
        </div>
      )}

      <GuideCard
        id="notes"
        title="Mulai dari sini: 3 langkah"
        steps={[
          { icon: <FilePlus2 className="h-4 w-4 text-primary" />, title: 'Buat catatan', text: 'Ketuk “Catatan baru”, beri judul. Itu wadah untuk satu daftar kata.' },
          { icon: <PencilLine className="h-4 w-4 text-primary" />, title: 'Isi kata', text: 'Ketik kata satu per satu, atau tempel banyak sekaligus. Tiap kata dibacakan suara.' },
          { icon: <Headphones className="h-4 w-4 text-primary" />, title: 'Putar atau uji', text: 'Di kartu catatan, ketuk Putar untuk mendengarkan atau Quiz untuk menguji.' },
        ]}
      />

      {isLoggedIn && (
        <button onClick={() => navigate('/quest')} className="group flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-soft transition hover:border-primary/50">
          <QuestArt size={72} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-heading text-lg font-extrabold"><Compass className="h-4 w-4 text-primary" /> Quest harian</p>
            <p className="text-sm text-muted-foreground">Quiz acak dari koleksimu, poin ×5. Ketuk untuk mulai.</p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
        </button>
      )}

      {isLoggedIn && (
        <section className="space-y-3" aria-labelledby="col-h">
          <div className="flex items-center justify-between">
            <h2 id="col-h" className="font-heading text-lg font-extrabold">Koleksi</h2>
            {!showNewCol && <Button variant="ghost" className="h-8 gap-1.5 text-primary" onClick={askNewCollection}><FolderPlus className="h-4 w-4" /> Koleksi baru</Button>}
          </div>
          {showNewCol && (
            <div className="flex gap-2">
              <Input autoFocus className="h-10" placeholder="Nama koleksi" maxLength={60} value={newColName} onChange={(e) => setNewColName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && newCollection()} />
              <Button className="h-10" onClick={() => newCollection()} disabled={!newColName.trim()}>Buat</Button>
              <Button variant="outline" className="h-10" onClick={() => setShowNewCol(false)}>Batal</Button>
            </div>
          )}
          <CollectionList
            collections={col.collections} notebooks={nbs.notebooks} collectionNotebooks={col.collectionNotebooks} loading={col.loading}
            onRename={(id, n) => col.renameCollection(id, n).catch(() => toast('Gagal mengganti nama', 'error'))}
            onDelete={(id) => setDel({ type: 'collection', id, name: col.collections.find((c) => c.id === id)?.name || 'koleksi ini' })}
            onDrop={(c, n) => col.addToCollection(c, n).then(() => toast('Dimasukkan ke koleksi')).catch(() => toast('Gagal memasukkan', 'error'))}
            onReadNotebook={(id) => navigate(`/notes/${id}`)}
            onShareCollection={(id) => setShareCol(col.collections.find((c) => c.id === id) ?? null)}
            onTogglePublicCollection={togglePublicCol}
            onRemoveNotebook={(c, n) => col.removeFromCollection(c, n).catch(() => toast('Gagal mengeluarkan', 'error'))}
          />
          {!col.loading && col.collections.length === 0 && !showNewCol && (
            <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Koleksi mengelompokkan catatan dan menjadi bahan Quest. Buat satu untuk mulai.</p>
          )}
        </section>
      )}

      <section className="space-y-3" aria-labelledby="nb-h">
        <h2 id="nb-h" className="font-heading text-lg font-extrabold">Semua catatan {sort.length > 0 && <span className="text-sm font-semibold text-muted-foreground">({sort.length})</span>}</h2>
        {nbs.loading ? (
          <LoadingCat label="Memuat catatanmu…" />
        ) : sort.length === 0 ? (
          <MascotMessage mood="happy" title="Belum ada catatan" size={130}
            action={<Button className="h-11 gap-2 px-6 font-bold shadow-soft" onClick={startNew}><PencilLine className="h-4 w-4" /> Buat catatan pertamamu</Button>}>
            Loop siap menemanimu. Mulai dengan satu daftar kata kecil, misalnya 5 kata baru hari ini.
          </MascotMessage>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sort.map((nb) => (
              <NotebookCard key={nb.id} notebook={nb} isLoggedIn={isLoggedIn}
                onOpen={(id) => navigate(`/notes/${id}`)}
                onPlay={(id) => navigate(`/play?nb=${id}`)}
                onQuiz={(id) => navigate(`/quiz/${id}`)}
                onEdit={(id) => navigate(`/notes/${id}/edit`)}
                onDelete={(id) => setDel({ type: 'notebook', id, name: nbs.get(id)?.title || 'catatan ini' })}
                onShare={(id) => setShareNb(nbs.get(id))}
                onTogglePublic={togglePublicNb}
                onAddToCollection={(id) => setAddTo(nbs.get(id))}
              />
            ))}
          </div>
        )}
      </section>

      {sort.length > 0 && !isLoggedIn && (
        <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><HelpCircle className="h-3.5 w-3.5" /> Quiz tanpa akun bisa dicoba, tetapi poin, quest, dan liga butuh akun.</p>
      )}

      <CreateNotebookModal isOpen={showCreate} onClose={() => setShowCreate(false)} onCreate={create} onNeedPremium={openPremium} isPremium={isPremium} />
      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} onImport={async (items) => { await nbs.importMany(items); toast(`${items.length} catatan diimpor`); }} />

      {shareNb && (
        <ShareModal isOpen title="Bagikan catatan" shareUrl={shareNb.share_id ? `${origin}/s/${shareNb.share_id}` : ''} isPublished={!!shareNb.is_published}
          onPublish={async () => { const id = await notebookRepository.publish(shareNb.id); setShareNb({ ...shareNb, is_published: true, share_id: id }); nbs.refresh(); }}
          onUnpublish={async () => { await notebookRepository.unpublish(shareNb.id); setShareNb({ ...shareNb, is_published: false, share_id: null }); nbs.refresh(); }}
          onClose={() => setShareNb(null)} />
      )}
      {shareCol && (
        <ShareModal isOpen title="Bagikan koleksi" shareUrl={shareCol.share_id ? `${origin}/folder/${shareCol.share_id}` : ''} isPublished={!!shareCol.is_published}
          onPublish={async () => { const id = await publishCollection(shareCol.id); setShareCol({ ...shareCol, is_published: true, share_id: id }); loadCollections(); }}
          onUnpublish={async () => { await unpublishCollection(shareCol.id); setShareCol({ ...shareCol, is_published: false, share_id: null }); loadCollections(); }}
          onClose={() => setShareCol(null)} />
      )}
      <AddToCollectionModal isOpen={!!addTo} notebookTitle={addTo?.title ?? ''} collections={col.collections} memberOf={memberOf}
        canCreate={isPremium || col.collections.length < FREE_COLLECTIONS} onUpgrade={openPremium}
        onToggle={(c, add) => addTo && (add ? col.addToCollection(c, addTo.id) : col.removeFromCollection(c, addTo.id)).catch(() => toast('Gagal memperbarui koleksi', 'error'))}
        onCreate={async (name) => { const c = await col.createCollection(name); if (c && addTo) await col.addToCollection(c.id, addTo.id); }}
        onClose={() => setAddTo(null)} />
      <ConfirmModal isOpen={!!del} onClose={() => setDel(null)} onConfirm={confirmDelete}
        title={del?.type === 'notebook' ? 'Hapus catatan?' : 'Hapus koleksi?'}
        description={del ? `“${del.name}” akan dihapus. ${del.type === 'collection' ? 'Catatan di dalamnya tidak ikut terhapus.' : 'Tindakan ini tidak bisa dibatalkan.'}` : ''} />
    </div>
  );
}
