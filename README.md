# Vokaloop

Catat kosakata, dengarkan berulang-ulang, lalu uji ingatanmu bersama **Loop** si kucing.

## Menjalankan
```bash
npm install
cp .env.example .env   # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev            # pengembangan
npm test               # smoke test (vitest + jsdom)
npm run build          # produksi
```

## Alur aplikasi
`/` Landing → `/notes` Catatan (halaman pertama setelah landing) → `/play` Putar · `/quiz/:id` · `/quest` · `/leaderboard` · `/profile`

Aturan tamu (belum login): boleh menulis **1 catatan** (draft di perangkat), memutar, dan latihan quiz. Menekan **Simpan** meminta login; saat login draft otomatis dipindah ke akun. Koleksi, quest, poin, dan liga butuh akun.

## Struktur
- `src/contexts` — Auth, Notebooks (satu sumber data catatan), Premium modal
- `src/hooks/useSpeechPlayer.ts` — mesin pemutar suara
- `src/components/brand` — Logo, maskot Loop (`<Mascot mood="…"/>`), ilustrasi, confetti
- `src/pages` — satu file per halaman (dimuat lazy)
- Tema warna ada di `src/index.css` (variabel `--primary` dst.)
