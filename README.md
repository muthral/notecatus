# notecatus

Catat kosakata, dengarkan berulang-ulang, lalu uji ingatanmu bersama notecatus.

## Menjalankan
```bash
npm install
cp .env.example .env   # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev            # pengembangan
npm test               # smoke test (vitest + jsdom)
npm run build          # produksi
```

## Alur aplikasi
`/` Landing → `/notes` Notebook (Home) → `/notes/:id` buka notebook (tombol **Putar audio** + ikon pengaturan ada di sini) · `/quiz/:id` · `/quest` · `/leaderboard` · `/profile`

- Satu jenis notebook: pilih bahasa kata + bahasa terjemahan saat membuat. Awalnya 5 blok kata tanpa terjemahan; terjemahan opsional per kata atau untuk semua baris.
- Tamu: boleh menulis 1 notebook dan memutar audio; **Simpan** meminta login, draft ikut pindah ke akun.
- Batas: gratis 50 notebook & 50 folder; Premium 1000 notebook & 500 folder (`src/lib/limits.ts`). Upgrade lewat DM Instagram @notecatus; aktifkan dengan `update profiles set is_premium = true where id = (select id from auth.users where email = '...');`
- Tema: Terang (sage), Gelap, Pink (font ikut berubah) — dipilih di menu Pengaturan.
