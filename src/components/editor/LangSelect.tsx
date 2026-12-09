import { cn } from '@/lib/utils';

export const LANGUAGES = [
  { code: 'en-US', label: 'Inggris' },
  { code: 'id-ID', label: 'Indonesia' },
  { code: 'de-DE', label: 'Jerman' },
  { code: 'zh-CN', label: 'Mandarin' },
  { code: 'ja-JP', label: 'Jepang' },
  { code: 'ko-KR', label: 'Korea' },
  { code: 'es-ES', label: 'Spanyol' },
  { code: 'fr-FR', label: 'Prancis' },
  { code: 'it-IT', label: 'Italia' },
  { code: 'pt-BR', label: 'Portugis' },
  { code: 'ru-RU', label: 'Rusia' },
  { code: 'ar-SA', label: 'Arab' },
];

interface Props { value: string; onChange: (v: string) => void; label: string; className?: string; disabled?: boolean }

/** <select> asli: nyaman di ponsel dan selalu menampilkan nama bahasa (bukan kode). */
export default function LangSelect({ value, onChange, label, className, disabled }: Props) {
  return (
    <select
      aria-label={label}
      title={label}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn('h-9 rounded-lg border border-input bg-background px-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50', className)}
    >
      {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
    </select>
  );
}
