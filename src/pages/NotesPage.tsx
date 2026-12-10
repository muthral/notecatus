import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cloud, FolderPlus, Upload } from 'lucide-react';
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
import { GuideCard } from '@/components/common/GuideCard';
import { EmptyState, Loading } from '@/components/brand/Illustrations';
import type { Collection, Notebook } from '@/types';

export default function NotesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { openPremium } = usePremiumModal();
  const nbs = useNotebooks();
  const col = useCollection(user?.id);
  const { stats } = useUserStats(user?.id);
  const limits = limitsFor(user?.is_premium);

  const [search, setSearch] = useState('');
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

  const startNew = () => {
    const check = nbs.canCreate();
    if (!check.ok) {
      if (check.reason === 'guest-limit') openAuth('Tamu bisa menyimpan 1 notebook di perangkat ini. Masuk untuk membuat lebih banyak. Notebook yang ada ikut dipindahkan ke akunmu.');
      else openPremium();
      return;
    }
    setShowCreate(true);
  };

  const create = async (title: string, langs: { sourceLang: string; targetLang: string }) => {
    try {
      const nb = await nbs.create(title, langs);
      navigate(`/notes/${nb.id}/edit`);
    } catch (e) { console.error(e); toast('Gagal membuat notebook. Periksa koneksimu.', 'error'); }
  };

  const newCollection = async () => {
    const n = newColName.trim();
    if (!n) return;
    try { await col.createCollection(n); setNewColName(''); setShowNewCol(false); toast('Folder dibuat'); }
    catch { toast('Gagal membuat folder', 'error'); }
  };

  const askNewCollection = () => {
    if (!isLoggedIn) { openAuth('Folder tersimpan di akunmu. Masuk dulu ya.'); return; }
    if (col.collections.length >= limits.folders) { openPremium(); return; }
    setShowNewCol(true);
  };

  const confirmDelete = async () => {
    if (!del) return;
    try {
      if (del.type === 'notebook') await nbs.remove(del.id); else await col.removeCollection(del.id);
      toast(del.type === 'notebook' ? 'Notebook dihapus' : 'Folder dihapus');
    } catch { toast('Gagal menghapus', 'error'); }
  };

  const togglePublicNb = async (id: string, isPublic: boolean) => {
    try { await nbs.setPublic(id, isPublic); toast(isPublic ? 'Notebook sekarang publik' : 'Notebook sekarang privat'); }
    catch { toast('Gagal mengubah visibilitas', 'error'); }
  };

  const togglePublicCol = async (id: string, isPublic: boolean) => {
    try { await col.setPublic(id, isPublic); await nbs.refresh(); toast(isPublic ? 'Folder sekarang publik' : 'Folder sekarang privat'); }
    catch { toast('Gagal mengubah visibilitas', 'error'); }
  };

  const memberOf = useMemo(
    () => (addTo ? col.collections.filter((c) => (col.collectionNotebooks[c.id] || []).includes(addTo.id)).map((c) => c.id) : []),
    [addTo, col.collections, col.collectionNotebooks]
  );

  const filtered = nbs.notebooks.filter((n) => n.title.toLowerCase().includes(search.toLowerCase()));
  const totalWords = useMemo(() => nbs.notebooks.reduce((sum, n) => sum + parseAudioBlocks(n.content).length, 0), [nbs.notebooks]);
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  const origin = window.location.origin;

  return (
    <div className="space-y-11">
      {/* SAPAAN */}
      <section>
        <p className="mb-3 text-[10px] tracking-[0.18em] text-muted-foreground">{today}</p>
        <h1 className="mb-3 font-heading text-4xl tracking-tight md:text-5xl">Sudut kecilmu.</h1>
        <p className="text-sm text-muted-foreground">Tempat mengumpulkan kata, notebook, dan temuan baru.</p>
      </section>

      {!isLoggedIn && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
          <Cloud className="h-5 w-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm"><b>Kamu belum masuk.</b> Notebook tersimpan sementara di perangkat ini. Masuk supaya aman di cloud dan bisa dibuka dari mana saja.</p>
          <Button className="h-9" onClick={() => openAuth('Masuk untuk menyimpan notebook ke cloud.')}>Masuk / Daftar</Button>
        </div>
      )}

      {/* HERO */}
      <section className="relative overflow-hidden rounded-2xl bg-primary p-7 text-primary-foreground md:p-9">
        <div className="relative z-10 max-w-lg">
          <p className="mb-4 text-[10px] tracking-[0.2em] opacity-70">RUANG NOTEBOOK-MU</p>
          <h2 className="mb-3 font-heading text-3xl md:text-4xl">Setiap kata punya tempat.</h2>
          <p className="mb-7 text-sm leading-relaxed opacity-80">Tulis, dengarkan, uji, dan bagikan. Perjalanan bahasamu di satu tempat.</p>
          <button onClick={startNew} className="rounded-xl bg-background px-5 py-3 text-sm font-semibold text-foreground transition hover:opacity-90">+ Notebook baru</button>
        </div>
        <div aria-hidden className="absolute bottom-0 right-8 select-none font-heading text-[150px] leading-none opacity-10">n.</div>
      </section>

      <GuideCard id="notes-v3" title="Mulai dari sini" steps={[
        { title: 'Buat notebook', text: 'Pilih bahasa katamu. Terjemahan opsional, bisa ditambah kapan saja.' },
        { title: 'Isi kata', text: 'Ketuk kotak kata lalu ketik. Enter lanjut ke kata berikutnya, atau tempel banyak sekaligus.' },
        { title: 'Putar audio & quiz', text: 'Di dalam notebook, tekan “Putar audio” untuk mendengar berulang. Quiz ada di menu ⋯ tiap kartu.' },
      ]} />

      {/* NOTEBOOK */}
      <section aria-labelledby="nb-h">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 id="nb-h" className="font-heading text-2xl">Notebook-ku</h2>
            <p className="mt-1 text-xs text-muted-foreground">Lanjutkan dari terakhir kali. {nbs.notebooks.length}/{limits.notebooks} terpakai.</p>
          </div>
          {isLoggedIn && <Button variant="ghost" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={() => setShowImport(true)}><Upload className="h-3.5 w-3.5" /> Impor</Button>}
        </div>

        {nbs.notebooks.length > 0 && (
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari notebook…" aria-label="Cari notebook" className="mb-4 h-11 w-full bg-card md:w-72" />
        )}

        {nbs.loading ? <Loading label="Memuat notebook…" /> : nbs.notebooks.length === 0 ? (
          <EmptyState title="Belum ada notebook" action={<Button className="h-11 px-6 font-semibold" onClick={startNew}>Buat notebook pertamamu</Button>}>
            Mulai dari daftar kecil, misalnya 5 kata baru hari ini.
          </EmptyState>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Tidak ada notebook yang cocok dengan “{search}”.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((nb) => (
              <NotebookCard key={nb.id} notebook={nb} isLoggedIn={isLoggedIn}
                onOpen={(id) => navigate(`/notes/${id}`)} onQuiz={(id) => navigate(`/quiz/${id}`)} onEdit={(id) => navigate(`/notes/${id}/edit`)}
                onDelete={(id) => setDel({ type: 'notebook', id, name: nbs.get(id)?.title || 'notebook ini' })}
                onShare={(id) => setShareNb(nbs.get(id))} onTogglePublic={togglePublicNb} onAddToCollection={(id) => setAddTo(nbs.get(id))} />
            ))}
          </div>
        )}
      </section>

      {/* FOLDER */}
      {isLoggedIn && (
        <section aria-labelledby="col-h">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 id="col-h" className="font-heading text-2xl">Folder</h2>
              <p className="mt-1 text-xs text-muted-foreground">Kelompokkan notebook. Folder juga jadi bahan Quest. {col.collections.length}/{limits.folders} terpakai.</p>
            </div>
            {!showNewCol && <Button variant="ghost" className="h-8 gap-1.5 text-xs text-muted-foreground" onClick={askNewCollection}><FolderPlus className="h-3.5 w-3.5" /> Folder baru</Button>}
          </div>
          {showNewCol && (
            <div className="mb-3 flex gap-2">
              <Input autoFocus className="h-10 bg-card" placeholder="Nama folder" maxLength={60} value={newColName} onChange={(e) => setNewColName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && newCollection()} />
              <Button className="h-10" onClick={newCollection} disabled={!newColName.trim()}>Buat</Button>
              <Button variant="outline" className="h-10" onClick={() => setShowNewCol(false)}>Batal</Button>
            </div>
          )}
          <CollectionList
            collections={col.collections} notebooks={nbs.notebooks} collectionNotebooks={col.collectionNotebooks} loading={col.loading}
            onRename={(id, n) => col.renameCollection(id, n).catch(() => toast('Gagal mengganti nama', 'error'))}
            onDelete={(id) => setDel({ type: 'collection', id, name: col.collections.find((c) => c.id === id)?.name || 'folder ini' })}
            onDrop={(c, n) => col.addToCollection(c, n).then(() => toast('Dimasukkan ke folder')).catch(() => toast('Gagal memasukkan', 'error'))}
            onReadNotebook={(id) => navigate(`/notes/${id}`)}
            onShareCollection={(id) => setShareCol(col.collections.find((c) => c.id === id) ?? null)}
            onTogglePublicCollection={togglePublicCol}
            onRemoveNotebook={(c, n) => col.removeFromCollection(c, n).catch(() => toast('Gagal mengeluarkan', 'error'))}
          />
          {!col.loading && col.collections.length === 0 && !showNewCol && <p className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">Belum ada folder.</p>}
        </section>
      )}

      {/* PROGRES */}
      <section>
        <div className="mb-5"><h2 className="font-heading text-2xl">Progresmu</h2><p className="mt-1 text-xs text-muted-foreground">Langkah kecil, lama-lama jadi banyak.</p></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [String(nbs.notebooks.length), 'Notebook'],
            [String(totalWords), 'Kata tersimpan'],
            [isLoggedIn ? String(stats?.streak_days ?? 0) : '–', 'Streak hari'],
            [isLoggedIn ? String(stats?.total_quizzes ?? 0) : '–', 'Quiz selesai'],
          ].map(([value, label]) => (
            <div key={label} className="rounded-2xl bg-secondary p-5">
              <p className="mb-1 font-heading text-3xl">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <CreateNotebookModal isOpen={showCreate} onClose={() => setShowCreate(false)} onCreate={create} />
      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} onImport={async (items) => { await nbs.importMany(items); toast(`${items.length} notebook diimpor`); }} />

      {shareNb && (
        <ShareModal isOpen title="Bagikan notebook" shareUrl={shareNb.share_id ? `${origin}/s/${shareNb.share_id}` : ''} isPublished={!!shareNb.is_published}
          onPublish={async () => { const id = await notebookRepository.publish(shareNb.id); setShareNb({ ...shareNb, is_published: true, share_id: id }); nbs.refresh(); }}
          onUnpublish={async () => { await notebookRepository.unpublish(shareNb.id); setShareNb({ ...shareNb, is_published: false, share_id: null }); nbs.refresh(); }}
          onClose={() => setShareNb(null)} />
      )}
      {shareCol && (
        <ShareModal isOpen title="Bagikan folder" shareUrl={shareCol.share_id ? `${origin}/folder/${shareCol.share_id}` : ''} isPublished={!!shareCol.is_published}
          onPublish={async () => { const id = await publishCollection(shareCol.id); setShareCol({ ...shareCol, is_published: true, share_id: id }); loadCollections(); }}
          onUnpublish={async () => { await unpublishCollection(shareCol.id); setShareCol({ ...shareCol, is_published: false, share_id: null }); loadCollections(); }}
          onClose={() => setShareCol(null)} />
      )}
      <AddToCollectionModal isOpen={!!addTo} notebookTitle={addTo?.title ?? ''} collections={col.collections} memberOf={memberOf}
        canCreate={col.collections.length < limits.folders} onUpgrade={openPremium}
        onToggle={(c, add) => addTo && (add ? col.addToCollection(c, addTo.id) : col.removeFromCollection(c, addTo.id)).catch(() => toast('Gagal memperbarui folder', 'error'))}
        onCreate={async (name) => { const c = await col.createCollection(name); if (c && addTo) await col.addToCollection(c.id, addTo.id); }}
        onClose={() => setAddTo(null)} />
      <ConfirmModal isOpen={!!del} onClose={() => setDel(null)} onConfirm={confirmDelete}
        title={del?.type === 'notebook' ? 'Hapus notebook?' : 'Hapus folder?'}
        description={del ? `“${del.name}” akan dihapus. ${del.type === 'collection' ? 'Notebook di dalamnya tidak ikut terhapus.' : 'Tindakan ini tidak bisa dibatalkan.'}` : ''} />
    </div>
  );
}
