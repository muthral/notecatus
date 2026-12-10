import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { notebookRepository } from '@/services/notebookRepository';
import { getProfileByUserId } from '@/services/profile';
import NotebookViewer from '@/components/NotebookViewer';
import { Loading, EmptyState } from '@/components/brand/Illustrations';
import type { Notebook } from '@/types';

interface Props { notebookId: string; onClose: () => void }

export default function PublicNotebookPage({ notebookId, onClose }: Props) {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    notebookRepository.getPublicNotebook(notebookId)
      .then(async (data) => {
        setNotebook(data);
        if (data?.origin_notebook_id && data.origin_user_id) setOrigin((await getProfileByUserId(data.origin_user_id))?.username || null);
      })
      .catch(() => setNotebook(null))
      .finally(() => setLoading(false));
  }, [notebookId]);

  if (loading) return <Loading label="Membuka notebook…" />;
  if (!notebook) return <EmptyState title="Notebook tidak tersedia" action={<Button className="h-10" onClick={onClose}>Kembali</Button>}>Notebook ini tidak ditemukan atau tidak lagi publik.</EmptyState>;
  return <NotebookViewer notebook={notebook} originUsername={origin} onBack={onClose} />;
}
