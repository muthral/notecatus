import { cn } from '@/lib/utils';
import { useLang } from '@/i18n';

export const LANGUAGES = [
  { code: 'en-US', label: 'English' }, { code: 'id-ID', label: 'Indonesian' }, { code: 'de-DE', label: 'German' },
  { code: 'zh-CN', label: 'Chinese' }, { code: 'ja-JP', label: 'Japanese' }, { code: 'ko-KR', label: 'Korean' },
  { code: 'es-ES', label: 'Spanish' }, { code: 'fr-FR', label: 'French' }, { code: 'it-IT', label: 'Italian' },
  { code: 'pt-BR', label: 'Portuguese' }, { code: 'ru-RU', label: 'Russian' }, { code: 'ar-SA', label: 'Arabic' },
];

/** Nama bahasa mengikuti bahasa UI (Intl.DisplayNames). */
export function languageName(code: string, ui: 'en' | 'id'): string {
  try { return new Intl.DisplayNames([ui], { type: 'language' }).of(code.split('-')[0]) ?? code; } catch { return code; }
}

interface Props { value: string; onChange: (v: string) => void; label: string; className?: string; disabled?: boolean }

export default function LangSelect({ value, onChange, label, className, disabled }: Props) {
  const { lang } = useLang();
  return (
    <select aria-label={label} title={label} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)}
      className={cn('h-9 rounded-lg border border-input bg-card px-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50', className)}>
      {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{languageName(l.code, lang)}</option>)}
    </select>
  );
}
