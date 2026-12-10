import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { notebookRepository } from '@/services/notebookRepository';
import { getProfileByUserId } from '@/services/profile';
import NotebookViewer from '@/components/NotebookViewer';
import { Loading, EmptyState } from '@/components/brand/Illustrations';
import type { Notebook } from '@/types';

interface Props { shareId: string; onSave: (notebookId: string) => void; onClose: () => void }

export default function SharedNotebookPage({ shareId, onSave, onClose }: Props) {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    notebookRepository.getByShareId(shareId)
      .then(async (data) => {
        setNotebook(data);
        if (data?.origin_notebook_id && data.origin_user_id) setOrigin((await getProfileByUserId(data.origin_user_id))?.username || null);
      })
      .finally(() => setLoading(false));
  }, [shareId]);

  if (loading) return <Loading label="Membuka notebook…" />;
  if (!notebook) return <EmptyState title="Notebook tidak ditemukan" action={<Button className="h-10" onClick={onClose}>Ke notebook-ku</Button>}>Tautan ini sudah tidak dibagikan atau salah ketik.</EmptyState>;
  return <NotebookViewer notebook={notebook} originUsername={origin} onBack={onClose} backLabel="Ke notebook-ku" onSaved={onSave} />;
}
