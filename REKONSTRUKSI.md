# Rekonstruksi versi Des 2025

Source asli versi Desember 2025 hilang (upload ke Drive tidak lengkap, tidak pernah di-push).
Versi ini dirakit dari:

- **Dasar:** GitHub `AmilLabib/pemira` branch `test` (commit 30 Okt 2025) — semua component & page.
- **Dari Drive (`newest/pemira`, Des 2025):** `src/react/App.tsx`, `src/hono/index.ts`, `src/hono/auth.ts`,
  `src/react/data/jadwalPrograms.ts`, `package.json`, `package-lock.json`, `wrangler.jsonc`,
  `tailwind.config.cjs`, `schema.sql`.
- **Backend route** (`src/hono/routes/*.ts`): dipulihkan dari hasil build `dist/pemira/index.js` (17 Des 2025),
  masih `// @ts-nocheck`.

## Halaman yang masih placeholder ("Segera hadir")

Source-nya tidak ada di mana pun, perlu dibikin ulang:

- `src/react/pages/MainWeb/ProdukHukum/ProdukHukumPage.tsx`
- `src/react/pages/MainWeb/Debat/debate.tsx`
- `src/react/pages/Admin/AdminPemilihan.tsx`

## Perubahan lain

- Halaman Jadwal pakai data asli `jadwalPrograms.ts` (pilih prodi lewat dropdown).
- Nav ditambah link Jadwal, Debat, Produk Hukum; sidebar admin ditambah "Pemilihan".
- Link `/voting` diganti ke path voting versi Desember (`/xK9mP2vL5nQ8wR4zB7j1`).
- `.npmrc` → `legacy-peer-deps=true` (react-quill belum resmi dukung React 19).

## Belum dikerjakan (penting sebelum dipakai voting beneran)

1. `/api/vote/submit` cuma butuh NIM, tanpa token → orang bisa vote atas nama orang lain.
2. `/api/vote/me` membocorkan token lewat kolom `extra`, plus pilihan suara.
3. Suara disimpan bareng NIM (tidak rahasia); endpoint `/summary/*` terbuka publik.
4. Cek-lalu-update di `/submit` tidak atomik → bisa double vote.
5. `/api/daftar/file` terbuka publik (KTM/CV calon bisa diunduh).
6. Session admin ditandatangani pakai `ADMIN_PASSWORD`; kalau kosong, cookie bisa dipalsukan.
7. Halaman Vote (frontend dari Okt) masih simpan suara di sisi client, belum POST ke `/api/vote/submit`.

## Jalankan lokal (tanpa login Cloudflare)

```bash
npm install
cp .dev.vars.example .dev.vars   # kalau belum ada
npm run db:local                 # bikin tabel + 1 pemilih contoh di database lokal
npm run dev                      # buka http://localhost:5173
```

- Admin: http://localhost:5173/admin/login → `admin` / `ganti-password-lokal` (atur di `.dev.vars`)
- Voting: http://localhost:5173/xK9mP2vL5nQ8wR4zB7j1 → NIM `1234567890`, token `TEST123`

D1/R2 sekarang jalan lokal saat dev (opsi `"remote": true` dihapus). `npm run deploy` tetap ke Cloudflare asli,
butuh `npx wrangler login` dan password admin produksi di-set lewat `npx wrangler secret put ADMIN_PASSWORD`.
