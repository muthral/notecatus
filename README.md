# notecatus

Personal vocabulary notebook: write words, play audio on repeat, take quizzes.

## Setup
```bash
npm install
cp .env.example .env     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (Supabase → Project Settings → API)
npm run dev              # http://localhost:5173
npm test                 # test otomatis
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

## Fitur Scan & terjemahan otomatis
- **Scan**: OCR berjalan di browser dengan Tesseract.js (gratis, tanpa server). Mesin dan data bahasa diunduh dari CDN saat scan pertama, jadi perlu internet. Foto tidak diunggah ke server mana pun.
- **Terjemahan otomatis**: MyMemory (utama) lalu Lingva (cadangan), keduanya gratis tanpa API key. Hasil di-cache di perangkat. Opsional isi `VITE_MYMEMORY_EMAIL` di `.env` untuk kuota harian lebih besar.
- **Android (Capacitor)**: tambahkan `<uses-permission android:name="android.permission.CAMERA" />` di `AndroidManifest.xml` agar pratinjau kamera bisa dipakai; tombol galeri dan kamera sistem tetap berfungsi tanpa itu.

## Aturan produk
- Tamu: 1 notebook (draf di perangkat), putar audio, latihan kuis. Menyimpan → login; draf otomatis pindah ke akun.
- Batas jumlah: gratis 50 notebook & 50 folder; Premium 1000 & 500.
- Batas isi per notebook (semua paket): maks. 50 blok kata dan 50 blok terjemahan. Dicek di editor, tempel daftar, terjemahan otomatis, scan, impor, dan di database (trigger `enforce_block_limits`).
- Bahasa UI: English (default) dan Indonesia. Tema: Light, Dark, Pink.
- Foto profil: 7 gambar bawaan di `public/avatars` (dipilih dari halaman Profil).
