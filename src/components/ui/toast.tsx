import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

type Kind = 'success' | 'info' | 'error';
interface ToastItem { id: number; message: string; kind: Kind }
const ToastCtx = createContext<(message: string, kind?: Kind) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const push = useCallback((message: string, kind: Kind = 'success') => {
    const id = ++seq.current;
    setItems((p) => [...p.slice(-2), { id, message, kind }]);
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 3600);
  }, []);

  const value = useMemo(() => push, [push]);
  const Icon = { success: CheckCircle2, info: Info, error: TriangleAlert };

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
        {items.map((t) => {
          const I = Icon[t.kind];
          return (
            <div key={t.id} className={cn('vk-rise pointer-events-auto flex max-w-sm items-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm shadow-soft',
              t.kind === 'error' && 'border-destructive/40')}>
              <I className={cn('h-4 w-4 shrink-0', t.kind === 'success' && 'text-success', t.kind === 'info' && 'text-primary', t.kind === 'error' && 'text-destructive')} />
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
