# Laporan Code Rescue

Nama / NPM: Aura Rizky Ramadhani / 12525010

## Baseline sebelum refactoring

| Skenario                            | Status HTTP | Respons singkat                                                        |
| ----------------------------------- | ----------- | ---------------------------------------------------------------------- |
| GET /health                         | 200         | `{"status":"ok","project":"code-rescue"}`                              |
| GET /products                       | 200         | Array 3 produk (Keyboard, Mouse, Monitor)                              |
| GET /products/1                     | 200         | `{"id":1,"name":"Keyboard","price":150000,"stock":8}`                  |
| GET /products/abc                   | 400         | `{"message":"ID tidak valid"}`                                         |
| GET /products/999                   | 404         | `{"message":"Produk tidak ditemukan"}`                                 |
| POST /products tanpa login          | 401         | `{"message":"Belum login"}`                                            |
| Login admin                         | 200         | `{"message":"Login berhasil","name":"Admin Praktikum","role":"admin"}` |
| Login password salah                | 401         | `{"message":"Email atau password salah"}`                              |
| POST data tidak valid (sudah login) | 400         | `{"message":"Data produk tidak valid"}`                                |
| POST data valid                     | 201         | `{"message":"Produk dibuat"}`                                          |
| PUT data valid                      | 200         | `{"message":"Produk diubah"}`                                          |
| PUT ID tidak ada                    | 404         | `{"message":"Produk tidak ditemukan"}`                                 |
| DELETE oleh admin                   | 200         | `{"message":"Produk dihapus"}`                                         |
| DELETE oleh staff                   | 403         | `{"message":"Akses ditolak"}`                                          |
| Logout                              | 200         | `{"message":"Logout berhasil"}`                                        |
| GET /me setelah logout              | 401         | `{"message":"Belum login"}`                                            |
| POST setelah logout                 | 401         | `{"message":"Belum login"}`                                            |

## Daftar perubahan

| Bagian                               | Sebelum                                       | Sesudah                                                               | Alasan                                       |
| ------------------------------------ | --------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| Penamaan                             | `numId`, `session`, `x`, `v`, `u`, `s`, `sid` | `parseProductId`, `getSession`, `body`, `user`,`session`, `sessionId` | Maksud kode langsung terbaca                 |
| Cek login                            | Diulang di `/me`, POST, PUT, DELETE           | Middleware `requireLogin`                                             | Menghilangkan duplikasi                      |
| Cek role                             | `if` di dalam handler DELETE                  | Middleware `requireAdmin`                                             | Hak akses terpisah dari logika hapus         |
| Query database                       | Ditulis di dalam handler                      | Fungsi repository                                                     | Akses data terpusat                          |
| Autentikasi, session, cek produk ada | Bercampur di handler                          | Fungsi service                                                        | Aturan bisnis terpisah dari HTTP             |
| Handler                              | Fungsi anonim di route                        | Fungsi controller bernama                                             | Route hanya mengarahkan                      |
| Route produk                         | Menempel pada `app`                           | `productRoutes` di `/products`                                        | Route produk terkelompok                     |
| Validasi produk                      | Satu `if` panjang                             | `parseProductInput` dengan fungsi bantu                               | Lebih mudah dibaca dan diuji                 |
| `db/client.ts` (perbaikan bug)       | `{ schema }`                                  | `{ schema, mode: 'default' }`                                         | Tanpa `mode`, aplikasi error saat dijalankan |

Catatan: lapisan dipisahkan sebagai bagian-bagian di dalam satu file `src/index.ts` agar versi sebelum dan sesudah bisa diuji bergantian, belum dipecah ke folder terpisah.

## Pengujian sesudah refactoring

| Skenario                            | Sebelum | Sesudah | Sama? |
| ----------------------------------- | ------- | ------- | ----- |
| GET /health                         | 200     | 200     | Ya    |
| GET /products                       | 200     | 200     | Ya    |
| GET /products/1                     | 200     | 200     | Ya    |
| GET /products/abc                   | 400     | 400     | Ya    |
| GET /products/999                   | 404     | 404     | Ya    |
| POST /products tanpa login          | 401     | 401     | Ya    |
| Login admin                         | 200     | 200     | Ya    |
| Login password salah                | 401     | 401     | Ya    |
| POST data tidak valid (sudah login) | 400     | 400     | Ya    |
| POST data valid                     | 201     | 201     | Ya    |
| PUT data valid                      | 200     | 200     | Ya    |
| PUT ID tidak ada                    | 404     | 404     | Ya    |
| DELETE oleh admin                   | 200     | 200     | Ya    |
| DELETE oleh staff                   | 403     | 403     | Ya    |
| Logout                              | 200     | 200     | Ya    |
| GET /me setelah logout              | 401     | 401     | Ya    |
| POST setelah logout                 | 401     | 401     | Ya    |

Total 35 skenario diuji pada kedua versi dengan database yang di-reset sebelum masing-masing pengujian. Status dan isi respons identik. Baseline diambil setelah perbaikan `db/client.ts`.

## Riwayat Git

Branch: `main`, `refactor/product-module`
Commit penting:

- `baseline: working product api`
- `refactor: separate product layers and auth middleware`

## Review teman

Reviewer: Aten Alfarizi

Tiga masukan spesifik:

1. Route, middleware, controller, service, dan repository masih berada dalam satu file `src/index.ts`. Sebaiknya dipecah ke folder masing-masing supaya lebih mudah dicari dan dirawat.
2. `listProducts`, `showProduct`, dan `createProduct` masih memanggil repository langsung dari controller. Sebaiknya lewat service agar alur antar lapisan konsisten.
3. Validasi nama produk belum membatasi panjang maksimal, padahal kolom database hanya 150 karakter. Nama yang lebih panjang berisiko menyebabkan error 500.

## Refleksi

**Apa yang berubah pada struktur?** Sebelumnya setiap handler membaca request, memeriksa login, memvalidasi, mengakses database, dan membuat respons sekaligus. Sekarang tugas itu dibagi ke route, middleware, controller, service, dan repository, dengan nama yang lebih jelas.

**Apa yang tidak boleh berubah pada perilaku?** Endpoint, status HTTP, isi respons, aturan validasi, hak akses (hanya admin yang boleh menghapus), urutan pengecekan, dan tidak berlakunya session setelah logout.
