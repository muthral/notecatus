import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useNavigate, useParams, Link } from 'react-router-dom';
import AppShell from '@/components/layout/AppShell';
import LandingPage from '@/pages/LandingPage';
import { Loading, EmptyState } from '@/components/brand/Illustrations';
import { Button } from '@/components/ui/button';
import { useNotebooks } from '@/contexts/NotebooksContext';
import GlobalModals from '@/components/GlobalModals';
import { useT } from '@/i18n';

// Halaman dipecah per rute supaya muat awal lebih ringan.
const NotesPage = lazy(() => import('@/pages/NotesPage'));
const NotebookPage = lazy(() => import('@/pages/NotebookPage'));
const ScanPage = lazy(() => import('@/pages/ScanPage'));
const QuizPage = lazy(() => import('@/pages/QuizPage'));
const QuestPage = lazy(() => import('@/pages/QuestPage'));
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const SharedNotebookPage = lazy(() => import('@/pages/SharedNotebookPage'));
const SharedCollectionPage = lazy(() => import('@/pages/SharedCollectionPage'));
const PublicNotebookPage = lazy(() => import('@/pages/PublicNotebookPage'));
const DeleteAccountPage = lazy(() => import('@/pages/DeleteAccountPage'));
const DataDeletionPolicy = lazy(() => import('@/pages/DataDeletionPolicy'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));

function SharedNotebookRoute() {
  const { shareId = '' } = useParams();
  const navigate = useNavigate();
  const { refresh } = useNotebooks();
  return <SharedNotebookPage shareId={shareId} onClose={() => navigate('/notes')} onSave={async (id) => { await refresh(); navigate(`/notes/${id}`); }} />;
}

function SharedCollectionRoute() {
  const { shareId = '' } = useParams();
  const navigate = useNavigate();
  const { refresh } = useNotebooks();
  const back = async () => { await refresh(); navigate('/notes'); };
  return <SharedCollectionPage shareId={shareId} onClose={back} onBack={back} />;
}

function PublicNotebookRoute() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  return <PublicNotebookPage notebookId={id} onClose={() => (window.history.length > 1 ? navigate(-1) : navigate('/notes'))} />;
}

function PublicProfileRoute() {
  const { username = '' } = useParams();
  return <ProfilePage username={decodeURIComponent(username)} />;
}

function NotFound() {
  const t = useT();
  return (
    <EmptyState title={t('Page not found')} action={<Button render={<Link to="/notes" />} className="h-10 px-5">{t('Go to notebooks')}</Button>}>
      {t('The link may be wrong or no longer valid.')}
    </EmptyState>
  );
}

export default function App() {
  return (
    <>
    <GlobalModals />
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AppShell />}>
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/notebooks" element={<NotesPage mode="all" />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/notes/:id" element={<NotebookPage />} />
          <Route path="/notes/:id/edit" element={<NotebookPage edit />} />
          <Route path="/play" element={<Navigate to="/notes" replace />} />
          <Route path="/quiz/:id" element={<QuizPage />} />
          <Route path="/quest" element={<QuestPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/u/:username" element={<PublicProfileRoute />} />
          <Route path="/s/:shareId" element={<SharedNotebookRoute />} />
          <Route path="/folder/:shareId" element={<SharedCollectionRoute />} />
          <Route path="/notebook/:id" element={<PublicNotebookRoute />} />
          <Route path="/delete-account" element={<DeleteAccountPage />} />
          <Route path="/delete-data-policy" element={<DataDeletionPolicy />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/library" element={<Navigate to="/notes" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
    </>
  );
}
