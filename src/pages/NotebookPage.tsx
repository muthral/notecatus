import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CloudOff, Download, Headphones, HelpCircle, Loader2, PencilLine, Save, Crown, Eye, ListChecks, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { usePremiumModal } from '@/contexts/PremiumContext';
import { useToast } from '@/components/ui/toast';
import NotebookEditor from '@/components/editor/NotebookEditor';
import { makeDefaultContent } from '@/hooks/useLocalNotebook';
import { parseAudioBlocks, countQuestions } from '@/utils/parseAudioBlocks';
import { getProfileByUserId } from '@/services/profile';
import { GuideCard } from '@/components/common/GuideCard';
import { LoadingCat, MascotMessage } from '@/components/brand/Illustrations';

type Status = 'saved' | 'saving' | 'dirty' | 'error';

export default function NotebookPage({ edit = false }: { edit?: boolean }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const { openPremium } = usePremiumModal();
  const nbs = useNotebooks();
  const nb = nbs.get(id);

  if (nbs.loading) return <LoadingCat label="Membuka catatan…" />;
  if (!nb) {
    return (
      <MascotMessage mood="oops" title="Catatan tidak ditemukan"
        action={<Button className="h-10" onClick={() => navigate('/notes')}>Kembali ke catatan</Button>}>
        Mungkin sudah dihapus, atau belum masuk ke akun yang sedang dipakai.
      </MascotMessage>
    );
  }
  return <Editor key={nb.id} notebookId={nb.id} edit={edit} user={user} openAuth={openAuth} openPremium={openPremium} toast={toast} navigate={navigate} nbs={nbs} />;
}

interface EditorProps {
  notebookId: string; edit: boolean; user: ReturnType<typeof useAuth>['user'];
  openAuth: (m?: string) => void; openPremium: () => void; toast: ReturnType<typeof useToast>;
  navigate: ReturnType<typeof useNavigate>; nbs: ReturnType<typeof useNotebooks>;
}

function Editor({ notebookId, edit, user, openAuth, openPremium, toast, navigate, nbs }: EditorProps) {
  const nb = nbs.get(notebookId)!;
  const mode = nb.mode;
  const isGuest = !user;
  // Premium berakhir: catatan lama tetap bisa dibaca/diputar, hanya tidak bisa diedit.
  const locked = mode !== 'focus' && !user?.is_premium;
  const readOnly = !edit || locked;

  const [title, setTitle] = useState((nb.title || '').slice(0, 100));
  const [sourceLang, setSourceLang] = useState(nb.sourceLang || 'en-US');
  const [targetLang, setTargetLang] = useState(nb.targetLang || 'id-ID');
  const [globalLang, setGlobalLang] = useState(nb.globalLang || 'en-US');
  const [content, setContent] = useState<any>(() => (nb.content?.type === 'doc' ? nb.content : makeDefaultContent(mode, nb.sourceLang, nb.targetLang)));
  const [status, setStatus] = useState<Status>('saved');
  const [originUsername, setOriginUsername] = useState<string | null>(null);

  const snapshot = useRef(JSON.stringify({ title, content, sourceLang, targetLang, globalLang }));
  const latest = useRef({ title, content, sourceLang, targetLang, globalLang });
  useEffect(() => { latest.current = { title, content, sourceLang, targetLang, globalLang }; });
  const saving = useRef(false);

  const flush = useCallback(async (): Promise<boolean> => {
    const cur = latest.current;
    const json = JSON.stringify(cur);
    if (json === snapshot.current) return true;
    if (saving.current) return false;
    saving.current = true;
    setStatus('saving');
    try {
      await nbs.save(notebookId, { ...cur, title: cur.title.trim() || 'Tanpa judul', mode });
      snapshot.current = json;
      setStatus(JSON.stringify(latest.current) === json ? 'saved' : 'dirty');
      return true;
    } catch (e) {
      console.error('Gagal menyimpan', e);
      setStatus('error');
      return false;
    } finally {
      saving.current = false;
    }
  }, [nbs, notebookId, mode]);

  // Tandai perubahan + autosave 1,5 detik setelah berhenti mengetik.
  useEffect(() => {
    if (readOnly) return;
    if (JSON.stringify({ title, content, sourceLang, targetLang, globalLang }) === snapshot.current) return;
    setStatus((s) => (s === 'saving' ? s : 'dirty'));
    const t = setTimeout(flush, 1500);
    return () => clearTimeout(t);
  }, [title, content, sourceLang, targetLang, globalLang, readOnly, flush]);

  // Jangan kehilangan ketikan terakhir saat pindah halaman / menutup tab.
  useEffect(() => {
    const onHide = () => { void flush(); };
    const beforeUnload = (e: BeforeUnloadEvent) => { if (JSON.stringify(latest.current) !== snapshot.current && !isGuest) { e.preventDefault(); } };
    window.addEventListener('pagehide', onHide);
    window.addEventListener('beforeunload', beforeUnload);
    return () => { window.removeEventListener('pagehide', onHide); window.removeEventListener('beforeunload', beforeUnload); void flush(); };
  }, [flush, isGuest]);

  useEffect(() => {
    if (nb.origin_notebook_id && nb.origin_user_id) getProfileByUserId(nb.origin_user_id).then((p) => setOriginUsername(p?.username || null)).catch(() => {});
  }, [nb.origin_notebook_id, nb.origin_user_id]);

  const words = useMemo(() => parseAudioBlocks(content), [content]);
  const questions = useMemo(() => countQuestions(content), [content]);

  const back = async () => { await flush(); navigate('/notes'); };

  const saveClick = async () => {
    if (isGuest) { openAuth('Masuk untuk menyimpan catatan ke akunmu. Draft-mu otomatis ikut terbawa, tidak perlu menulis ulang.'); return; }
    const ok = await flush();
    toast(ok ? 'Tersimpan' : 'Belum berhasil menyimpan. Periksa koneksimu.', ok ? 'success' : 'error');
  };

  const exportJson = () => {
    const json = JSON.stringify({ title, mode, content, sourceLang, targetLang, globalLang }, null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'catatan').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const go = async (to: string) => { await flush(); navigate(to); };

  const statusChip = (() => {
    if (readOnly) return null;
    const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold';
    if (status === 'saving') return <span className={cn(base, 'bg-muted text-muted-foreground')}><Loader2 className="h-3 w-3 animate-spin" /> Menyimpan…</span>;
    if (status === 'error') return <span className={cn(base, 'bg-destructive/10 text-destructive')}><CloudOff className="h-3 w-3" /> Gagal menyimpan</span>;
    if (status === 'dirty') return <span className={cn(base, 'bg-muted text-muted-foreground')}>Mengetik…</span>;
    return isGuest
      ? <span className={cn(base, 'bg-sand text-foreground')}><Check className="h-3 w-3" /> Draft di perangkat ini</span>
      : <span className={cn(base, 'bg-success/15 text-success')}><Check className="h-3 w-3" /> Tersimpan</span>;
  })();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon-lg" onClick={back} aria-label="Kembali ke catatan" className="mt-0.5"><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          {readOnly ? (
            <h1 className="break-words font-heading text-2xl font-extrabold leading-tight">{title}</h1>
          ) : (
            <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 100))} placeholder="Judul catatan" aria-label="Judul catatan" maxLength={100}
              className="w-full border-b-2 border-transparent bg-transparent py-1 font-heading text-2xl font-extrabold outline-none transition-colors hover:border-border focus:border-primary" />
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{words.length} kata</span>
            <span>· {questions} soal quiz</span>
            {statusChip}
            {originUsername && <Link to={`/u/${originUsername}`} className="hover:underline">· Disalin dari @{originUsername}</Link>}
          </div>
        </div>
      </div>

      {locked && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-sand/60 p-4">
          <Crown className="h-5 w-5 text-warning" />
          <p className="min-w-0 flex-1 text-sm">Catatan mode <b>{mode === 'translate' ? 'Kata + arti' : 'Bebas'}</b> hanya bisa diedit dengan Premium. Kamu tetap bisa membaca, memutar, dan quiz.</p>
          <Button className="h-9" onClick={openPremium}>Buka Premium</Button>
        </div>
      )}

      {isGuest && !readOnly && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-sky p-3.5">
          <CloudOff className="h-5 w-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm">Catatanmu <b>belum tersimpan ke akun</b>. Tekan Simpan untuk masuk. Draft ini akan ikut terbawa.</p>
          <Button className="h-9 gap-1.5 font-bold" onClick={saveClick}><Save className="h-4 w-4" /> Simpan</Button>
        </div>
      )}

      {/* Aksi utama: selalu jelas apa yang bisa dilakukan berikutnya */}
      <div className="flex flex-wrap items-center gap-2">
        {readOnly ? (
          <>
            <Button className="h-11 gap-2 px-5 font-bold shadow-soft" onClick={() => go(`/play?nb=${nb.id}`)} disabled={!words.length}><Headphones className="h-5 w-5" /> Putar</Button>
            <Button variant="outline" className="h-11 gap-2 px-5 font-bold" onClick={() => go(`/quiz/${nb.id}`)} disabled={!questions}><HelpCircle className="h-5 w-5" /> Quiz</Button>
            {!locked && <Button variant="outline" className="h-11 gap-2 px-5 font-semibold" onClick={() => navigate(`/notes/${nb.id}/edit`)}><PencilLine className="h-5 w-5" /> Edit</Button>}
            {!isGuest && <Button variant="ghost" className="h-11 gap-2" onClick={exportJson}><Download className="h-4 w-4" /> Ekspor</Button>}
          </>
        ) : (
          <>
            <Button className="h-11 gap-2 px-5 font-bold shadow-soft" onClick={saveClick}><Save className="h-5 w-5" /> Simpan</Button>
            <Button variant="outline" className="h-11 gap-2 px-5 font-semibold" onClick={() => go(`/play?nb=${nb.id}`)} disabled={!words.length}><Headphones className="h-5 w-5" /> Putar</Button>
            <Button variant="outline" className="h-11 gap-2 px-5 font-semibold" onClick={async () => { await flush(); navigate(`/notes/${nb.id}`); }}><Eye className="h-5 w-5" /> Selesai edit</Button>
          </>
        )}
      </div>

      {!readOnly && (
        <GuideCard
          id="editor"
          title="Cara mengisi catatan"
          steps={[
            { icon: <PencilLine className="h-4 w-4 text-primary" />, title: 'Ketuk kotak kata', text: 'Setiap kotak adalah satu kata. Ketuk, lalu ketik. Tekan Enter untuk lanjut ke kata berikutnya.' },
            { icon: <ListChecks className="h-4 w-4 text-primary" />, title: 'Banyak sekaligus', text: 'Punya daftar panjang? Pakai “Tempel banyak” di toolbar, satu kata per baris.' },
            { icon: <Volume2 className="h-4 w-4 text-primary" />, title: 'Cek suaranya', text: 'Ikon speaker di kotak memutar kata itu. Atur bahasa di toolbar agar pelafalannya benar.' },
          ]}
        />
      )}

      {readOnly && words.length > 0 && <p className="text-xs text-muted-foreground">Ketuk kata mana pun untuk mendengarnya.</p>}
      {readOnly && words.length === 0 && (
        <MascotMessage mood="think" title="Catatan ini masih kosong" size={100}
          action={!locked && <Button className="h-10 gap-2" onClick={() => navigate(`/notes/${nb.id}/edit`)}><PencilLine className="h-4 w-4" /> Isi sekarang</Button>}>
          Tambahkan beberapa kata dulu, baru bisa diputar dan diuji.
        </MascotMessage>
      )}

      <NotebookEditor
        content={content} onChange={setContent} mode={mode} editable={!readOnly}
        sourceLang={sourceLang} targetLang={targetLang} globalLang={globalLang}
        onSourceLangChange={setSourceLang} onTargetLangChange={setTargetLang} onGlobalLangChange={setGlobalLang}
      />
    </div>
  );
}
