import { cn } from '@/lib/utils';
import { useLang, type Lang } from '@/i18n';

const OPTIONS: { id: Lang; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'id', label: 'ID', name: 'Bahasa Indonesia' },
];

export default function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div role="radiogroup" aria-label="Language" className={cn('inline-flex shrink-0 rounded-lg border bg-card p-0.5 text-xs', className)}>
      {OPTIONS.map((o) => (
        <button key={o.id} role="radio" aria-checked={lang === o.id} title={o.name} onClick={() => setLang(o.id)}
          className={cn('rounded-md px-2 py-1 font-semibold transition sm:px-2.5', lang === o.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
