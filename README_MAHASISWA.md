# Pertemuan 14 — Code Rescue Product API

## Tujuan
Rapi-kan project Bun + Hono + TypeScript + Drizzle + MySQL **tanpa mengubah hasil API**. Ini adalah starter project monolitik (`src/index.ts`) yang memang dibuat panjang untuk latihan refactoring. Bukan project produksi.

## Persiapan
1. Pastikan Bun, MySQL, dan Git terpasang.
2. Ekstrak ZIP. Salin `.env.example` menjadi `.env`, lalu sesuaikan URL database dan buat database MySQL bernama `webprog_bug_hunt` (atau ubah nama database pada URL).
3. Jalankan: `bun install`, `bun run db:push`, `bun run db:seed`, `bun run dev`.
4. Buka `http://localhost:3000/health`.
5. Password akun uji disediakan di output seed / kode seed; gunakan hanya pada lokal.

## Misi praktik
- Jalankan baseline test memakai `requests.http`; catat hasilnya sebelum mengubah kode.
- Buat Git repository dan commit `baseline: working product api`.
- Pecah kode ke `routes`, `controllers`, `services`, `repositories`, dan `middleware` (boleh adaptasi jika tanggung jawab tetap jelas).
- Hindari mengubah endpoint, status HTTP, isi respons, validasi input, dan hak akses.
- Jalankan ulang pengujian yang sama; bandingkan hasil sebelum/sesudah.
- Buat branch `refactor/product-module`, commit yang bermakna, lakukan review berpasangan.

## Catatan keamanan
Session starter disimpan di memori untuk kebutuhan lab dan hilang saat server restart. Tidak untuk deployment publik. Jangan commit `.env`.

## Pengumpulan
Repository Git, laporan singkat, screenshot hasil pengujian, dan catatan minimal tiga perbaikan dari code review.
