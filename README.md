# notecatus

Personal vocabulary notebook: write words, play audio on repeat, take quizzes.

## Setup
```bash
npm install
cp .env.example .env     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (Supabase → Project Settings → API)
npm run dev              # http://localhost:5173
npm test                 # 17 test otomatis
npm run build
```

## Database (Supabase)
1. Supabase Dashboard → **SQL Editor** → New query.
2. Tempel seluruh isi `supabase/schema.sql` → **Run** (aman dijalankan ulang).
3. Authentication → URL Configuration: isi **Site URL** dan **Redirect URLs** (`http://localhost:5173/**`, domain produksi `/**`, `vokaloop://callback` untuk Android).
4. (Opsional, hanya untuk tes) Authentication → Providers → Email → matikan *Confirm email*.

Aktivasi Premium manual (setelah user DM Instagram @notecatus):
```sql
update profiles set is_premium = true where id = (select id from auth.users where email = 'user@email.com');
```

## Aturan produk
- Tamu: 1 notebook (draf di perangkat), putar audio, latihan kuis. Menyimpan → login; draf otomatis pindah ke akun.
- Batas: gratis 50 notebook & 50 folder; Premium 1000 & 500 (dicek di aplikasi dan di database lewat trigger).
- Bahasa UI: English (default) dan Indonesia. Tema: Light, Dark, Pink.
- Foto profil: 7 gambar bawaan di `public/avatars` (dipilih dari halaman Profil).
