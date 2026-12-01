# Hubin Apps — Backend

REST API untuk Hubin Apps (Node.js, Express, Sequelize, PostgreSQL). Dirancang untuk diintegrasikan dengan frontend Next.js.

## Prasyarat

- Node.js 20 atau lebih baru
- PostgreSQL 14 atau lebih baru (atau Docker)

## Konfigurasi

```bash
cp .env.example .env
```

Isi minimal `.env`: `JWT_SECRET`, `JWT_REFRESH_SECRET` (harus berbeda), `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`. Server menolak start jika variabel wajib kosong. Daftar lengkap variabel ada di `.env.example`.

> Perubahan dari versi sebelumnya: koneksi database kini dibaca dari environment (`DB_*`), file `config/config.json` tidak dipakai lagi dan boleh dihapus.

## Menjalankan tanpa Docker

```bash
npm install
npm run db:migrate      # membuat/memperbarui tabel
npm run db:seed         # role, akun admin, dan data contoh (lihat catatan seeder)
npm run dev             # development (nodemon, auto reload)
npm start               # production (node)
```

API tersedia di `http://localhost:3001/v1`.

### Seeder

- Akun admin default: `admin@example.com` / `qwertyuiop`. Ubah lewat `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD`.
- Saat `NODE_ENV=production`, `SEED_ADMIN_PASSWORD` wajib diisi dan data alumni contoh tidak dibuat.
- Seeder bersifat sekali jalan: jangan dijalankan ulang pada database yang sudah berisi data.

## Menjalankan dengan Docker

```bash
cp .env.example .env    # isi variabel wajib
docker compose up --build -d
docker compose exec app npx sequelize-cli db:seed:all   # hanya sekali, pada database baru
```

- Container `db` (PostgreSQL 16) dan `app` berjalan bersama; migrasi dijalankan otomatis saat `app` start.
- Port host diatur lewat `APP_PORT` (default 3001), port di dalam container selalu 3001.
- Dua volume persisten: `pgdata` (database) dan `uploads_data` (dokumen & gambar upload, di `/data/uploads`). Keduanya tetap ada walau container dibuat ulang; hanya hilang jika dihapus dengan `docker compose down -v`.
- Untuk uji lokal lewat HTTP, set `NODE_ENV=development` di `.env` (di production cookie refresh token bertanda `Secure` sehingga membutuhkan HTTPS).

## Skrip npm

| Skrip | Fungsi |
| --- | --- |
| `npm start` | Menjalankan server (production) |
| `npm run dev` | Menjalankan server dengan nodemon (development) |
| `npm run db:migrate` | Menjalankan migrasi |
| `npm run db:migrate:undo` | Membatalkan migrasi terakhir |
| `npm run db:seed` | Menjalankan seluruh seeder |
| `npm test` | Placeholder; pengujian otomatis belum ditambahkan |

## Dokumentasi API

Swagger UI: `http://localhost:3001/docs` — spesifikasi mentah (OpenAPI 3) di `/docs.json`.
Di production dokumentasi nonaktif kecuali `ENABLE_API_DOCS=true`.

## Konvensi API

Semua response (sukses maupun error) memakai bentuk yang sama:

```json
{ "status": 200, "message": "…", "data": {}, "errors": [], "meta": { "page": 1, "limit": 10, "total": 42, "total_pages": 5 } }
```

`meta` hanya ada pada endpoint daftar. Seluruh endpoint daftar berpagination (`?page=1&limit=10`, limit maksimum 100).

| Status | Arti |
| --- | --- |
| 200 / 201 | Sukses / data berhasil dibuat |
| 400 | Request tidak dapat diproses (mis. JSON rusak) |
| 401 | Token tidak ada, tidak valid, kedaluwarsa, atau akun sudah dihapus |
| 403 | Role tidak memiliki akses |
| 404 | Data atau route tidak ditemukan |
| 409 | Konflik (duplikat, perubahan status tidak valid, masih direferensikan) |
| 422 | Validasi gagal; detail per field ada di `errors` |
| 429 | Terlalu banyak request (rate limit) |
| 500 | Kesalahan server; pesan selalu generik, detail hanya ada di log server |

### Autentikasi

- `POST /v1/auth/login` mengembalikan `data.token` (access token, 12 jam; `token` di level atas dipertahankan untuk kompatibilitas) dan men-set cookie `refreshToken` (httpOnly, 1 hari).
- Kirim `Authorization: Bearer <token>` pada endpoint terproteksi. Frontend harus mengirim request dengan `credentials: 'include'` agar cookie refresh terkirim.
- Setiap request terautentikasi memeriksa akun di database: akun yang dihapus langsung kehilangan akses walau token belum kedaluwarsa, dan perubahan role langsung berlaku.
- `POST /v1/auth/refresh-token` memperbarui access token (butuh cookie `refreshToken` dan access token lama di header).

### Rate limiting

- Seluruh `/v1`: 300 request per 15 menit per IP.
- Endpoint auth (login, refresh, register, lupa/reset password, OTP): 20 request per 15 menit per IP.
- Dapat diubah lewat `RATE_LIMIT_*`. Di belakang reverse proxy wajib set `TRUST_PROXY` agar IP client terbaca benar.
- Penghitung disimpan di memori proses; jika backend dijalankan lebih dari satu instance, gunakan store bersama (mis. Redis).

### Modul utama

| Prefix | Isi |
| --- | --- |
| `/v1/auth` | Login, register, profil, reset password, import master alumni |
| `/v1/user` | Manajemen user (Admin), aktivasi ulang akun |
| `/v1/alumni-master` | CRUD master data alumni (Admin, Hubin) |
| `/v1/alumni` | Profil alumni, data CV, dokumen |
| `/v1/company` | Profil Company |
| `/v1/loker` | Kategori, lowongan, lamaran, wishlist |
| `/v1/event`, `/v1/announcement` | Event dan pengumuman |
| `/v1/notification` | Notifikasi (mis. perubahan status lamaran) |
| `/v1/dashboard/statistics` | Statistik sesuai role |
| `/health` | Healthcheck (status + koneksi database) |

## Penyimpanan file

- `public/uploads`: gambar publik (logo company, poster event, gambar pengumuman), disajikan di `/uploads`.
- `private/uploads`: dokumen alumni; hanya dapat diunduh lewat `GET /v1/alumni/document/:id/file` dengan pengecekan hak akses.
- Lokasi induk diatur `UPLOAD_ROOT` (default: root project). Pada penggantian/penghapusan file, file lama baru dihapus setelah transaksi database ter-commit, dan file baru dibersihkan jika transaksi gagal.

## Struktur kode

```
routes/        definisi endpoint dan urutan middleware
validations/   aturan express-validator (+ pengambilan data pendukung ke req)
controllers/   adaptor HTTP: ambil input, panggil service, kirim response
services/      logika bisnis dan akses database
middlewares/   auth, transaksi DB, upload, error handler, rate limit
utils/         helper reusable (pagination, HttpError, JWT, status lamaran, dll.)
models/ migrations/ seeders/   Sequelize
docs/          spesifikasi OpenAPI
config/        konfigurasi database dan storage
```

Alur transaksi: route yang mengubah data memakai `dbTransaction`; transaksi di-commit otomatis saat response sukses dan di-rollback saat status >= 400 atau terjadi error. Untuk operasi file gunakan `req.afterCommit(fn)` dan `req.onRollback(fn)`.

## Catatan integrasi frontend (Next.js)

- Atur `CORS_ORIGIN` ke origin frontend; cookie refresh membutuhkan `credentials: 'include'`.
- Untuk frontend dan backend di domain berbeda di production: HTTPS wajib dan `COOKIE_SAME_SITE=none`.
- Gunakan `GET /v1/dashboard/statistics` untuk beranda, `GET /v1/notification/unread-count` untuk badge notifikasi, dan `GET /docs.json` untuk membuat tipe/klien API otomatis.

Lihat `CHANGELOG.md` untuk riwayat perubahan dan `docs/CV_EVALUATION.md` untuk evaluasi fitur CV.
