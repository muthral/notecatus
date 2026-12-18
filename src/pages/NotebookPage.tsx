import ExportImageModal from '@/components/ExportImageModal';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CloudOff, Download, HelpCircle, Loader2, PencilLine, Save, Eye, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useNotebooks } from '@/contexts/NotebooksContext';
import { useToast } from '@/components/ui/toast';
import NotebookEditor from '@/components/editor/NotebookEditor';
import { makeDefaultContent } from '@/hooks/useLocalNotebook';
import { parseAudioBlocks, countQuestions } from '@/utils/parseAudioBlocks';
import { countBlocks } from '@/utils/notebookDoc';
import { MAX_TRANSLATION_BLOCKS, MAX_WORD_BLOCKS } from '@/lib/limits';
import { getProfileByUserId } from '@/services/profile';
import { EmptyState, Loading } from '@/components/brand/Illustrations';
import { useT } from '@/i18n';
import NotebookPlayer from '@/components/editor/NotebookPlayer';

type Status = 'saved' | 'saving' | 'dirty' | 'error';

export default function NotebookPage({ edit = false }: { edit?: boolean }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const t = useT();
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const nbs = useNotebooks();
  const nb = nbs.get(id);

  if (nbs.loading) return <Loading label={t('Loading…')} />;
  if (!nb) {
    return (
      <EmptyState title={t('Notebook not found')} action={<Button className="h-10" onClick={() => navigate('/notes')}>{t('Back to notebooks')}</Button>}>{t('It may have been deleted, or it belongs to another account.')}</EmptyState>
    );
  }
  return <Editor key={nb.id} notebookId={nb.id} edit={edit} user={user} openAuth={openAuth} toast={toast} navigate={navigate} nbs={nbs} />;
}

interface EditorProps {
  notebookId: string; edit: boolean; user: ReturnType<typeof useAuth>['user'];
  openAuth: (m?: string) => void; toast: ReturnType<typeof useToast>;
  navigate: ReturnType<typeof useNavigate>; nbs: ReturnType<typeof useNotebooks>;
}

function Editor({ notebookId, edit, user, openAuth, toast, navigate, nbs }: EditorProps) {
  const t = useT();
  const nb = nbs.get(notebookId)!;
  const mode = nb.mode;
  const isGuest = !user;
  const readOnly = !edit;

  const [title, setTitle] = useState((nb.title || '').slice(0, 100));
  const [asImage, setAsImage] = useState(false);
  const [sourceLang, setSourceLang] = useState(nb.sourceLang || 'en-US');
  const [targetLang, setTargetLang] = useState(nb.targetLang || 'id-ID');
  const [content, setContent] = useState<any>(() => (nb.content?.type === 'doc' ? nb.content : makeDefaultContent(nb.sourceLang)));
  const [status, setStatus] = useState<Status>('saved');
  const [originUsername, setOriginUsername] = useState<string | null>(null);

  const snapshot = useRef(JSON.stringify({ title, content, sourceLang, targetLang, globalLang: sourceLang }));
  const latest = useRef({ title, content, sourceLang, targetLang, globalLang: sourceLang });
  useEffect(() => { latest.current = { title, content, sourceLang, targetLang, globalLang: sourceLang }; });
  const saving = useRef(false);

  const flush = useCallback(async (): Promise<boolean> => {
    const cur = latest.current;
    const json = JSON.stringify(cur);
    if (json === snapshot.current) return true;
    if (saving.current) return false;
    saving.current = true;
    setStatus('saving');
    try {
      await nbs.save(notebookId, { ...cur, title: cur.title.trim() || t('Untitled notebook'), mode });
      snapshot.current = json;
      setStatus(JSON.stringify(latest.current) === json ? 'saved' : 'dirty');
      return true;
    } catch (e) {
      console.error('Failed to save', e);
      setStatus('error');
      return false;
    } finally {
      saving.current = false;
    }
  }, [nbs, notebookId, mode]);

  // Tandai perubahan + autosave 1,5 detik setelah berhenti mengetik.
  useEffect(() => {
    if (readOnly) return;
    if (JSON.stringify({ title, content, sourceLang, targetLang, globalLang: sourceLang }) === snapshot.current) return;
    setStatus((s) => (s === 'saving' ? s : 'dirty'));
    const t = setTimeout(flush, 1500);
    return () => clearTimeout(t);
  }, [title, content, sourceLang, targetLang, readOnly, flush]);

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
  const blocks = useMemo(() => countBlocks(content), [content]);

  const back = async () => { await flush(); navigate('/notes'); };

  const saveClick = async () => {
    if (isGuest) { openAuth(t('Sign in to save this notebook to your account. Your draft will be carried over.')); return; }
    const ok = await flush();
    toast(ok ? t('Saved') : t('Could not save. Check your connection.'), ok ? 'success' : 'error');
  };

  const exportJson = () => {
    const json = JSON.stringify({ title, mode, content, sourceLang, targetLang, globalLang: sourceLang }, null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'notebook').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const go = async (to: string) => { await flush(); navigate(to); };

  const statusChip = (() => {
    if (readOnly) return null;
    const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs';
    if (status === 'saving') return <span className={cn(base, 'bg-muted text-muted-foreground')}><Loader2 className="h-3 w-3 animate-spin" /> {t('Saving…')}</span>;
    if (status === 'error') return <span className={cn(base, 'bg-destructive/10 text-destructive')}><CloudOff className="h-3 w-3" /> {t('Not saved')}</span>;
    if (status === 'dirty') return <span className={cn(base, 'bg-muted text-muted-foreground')}>{t('Editing…')}</span>;
    return isGuest
      ? <span className={cn(base, 'bg-tint1')}><Check className="h-3 w-3" /> {t('Draft on this device')}</span>
      : <span className={cn(base, 'bg-success/15 text-success')}><Check className="h-3 w-3" /> {t('Saved')}</span>;
  })();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-start gap-2">
        <Button variant="ghost" size="icon-lg" onClick={back} aria-label={t('Back to notebooks')} className="mt-0.5"><ArrowLeft className="h-5 w-5" /></Button>
        <div className="min-w-0 flex-1">
          {readOnly ? (
            <h1 className="break-words font-heading text-3xl leading-tight">{title}</h1>
          ) : (
            <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 100))} placeholder={t('Notebook title')} aria-label={t('Notebook title')} maxLength={100}
              className="w-full border-b-2 border-transparent bg-transparent py-1 font-heading text-3xl outline-none transition-colors hover:border-border focus:border-primary" />
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{t('{n} words', { n: words.length })}</span>
            <span>· {t('{n} quiz questions', { n: questions })}</span>
            {statusChip}
            {originUsername && <Link to={`/u/${originUsername}`} className="hover:underline">· {t('Copied from @{name}', { name: originUsername })}</Link>}
          </div>
        </div>
      </div>

      {isGuest && !readOnly && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-tint2 p-3.5">
          <CloudOff className="h-5 w-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm">{t('Not saved to an account yet. Sign in to save.')}</p>
          <Button className="h-9 gap-1.5" onClick={saveClick}><Save className="h-4 w-4" /> {t('Save')}</Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {readOnly ? (
          <>
            <Button className="h-10 gap-2 px-5" onClick={() => go(`/quiz/${nb.id}`)} disabled={!questions}><HelpCircle className="h-4 w-4" /> {t('Quiz')}</Button>
            <Button variant="outline" className="h-10 gap-2 px-5" onClick={() => navigate(`/notes/${nb.id}/edit`)}><PencilLine className="h-4 w-4" /> {t('Edit')}</Button>
            {!isGuest && <Button variant="ghost" className="h-10 gap-2" onClick={exportJson}><Download className="h-4 w-4" /> {t('Export')}</Button>}
            <Button variant="ghost" className="h-10 gap-2" onClick={() => setAsImage(true)}><Download className="h-4 w-4" /> {t('Save as image')}</Button>
          </>
        ) : (
          <>
            <Button className="h-10 gap-2 px-5" onClick={saveClick}><Save className="h-4 w-4" /> {t('Save')}</Button>
            <Button variant="outline" className="h-10 gap-2 px-5" onClick={async () => { await flush(); navigate(`/notes/${nb.id}`); }}><Eye className="h-4 w-4" /> {t('Done')}</Button>
          </>
        )}
      </div>

      <NotebookPlayer words={words} />
      <ExportImageModal isOpen={asImage} onClose={() => setAsImage(false)} title={title} content={content} />

      {!readOnly && (
        <p className="flex flex-wrap gap-x-4 text-xs">
          <span className={blocks.words >= MAX_WORD_BLOCKS ? 'font-semibold text-destructive' : 'text-muted-foreground'}>{t('Words')}: {blocks.words}/{MAX_WORD_BLOCKS}</span>
          <span className={blocks.translations >= MAX_TRANSLATION_BLOCKS ? 'font-semibold text-destructive' : 'text-muted-foreground'}>{t('Translations')}: {blocks.translations}/{MAX_TRANSLATION_BLOCKS}</span>
        </p>
      )}
      <p className="text-xs text-muted-foreground">{readOnly ? (words.length ? t('Click a word to hear it.') : '') : t('Click a box to type. Press Enter for the next word.')}</p>

      <NotebookEditor content={content} onChange={setContent} editable={!readOnly}
        sourceLang={sourceLang} targetLang={targetLang} onSourceLangChange={setSourceLang} onTargetLangChange={setTargetLang}
        onSwapLangs={() => { setSourceLang(targetLang); setTargetLang(sourceLang); }} />
    </div>
  );
}
