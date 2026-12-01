# Changelog

## 1.1.0 — Batch 6 (bagian A, B, D)

Bagian C (testing) belum dikerjakan pada batch ini.

### A. Bug fixing & keamanan

- **Akun terhapus tidak bisa mengakses API.** `authenticate` kini memeriksa akun ke database pada setiap request (bukan hanya validitas JWT); role diambil dari database.
- **Perubahan status lamaran aman terhadap concurrent request.** Service mengunci baris lamaran (`SELECT … FOR UPDATE`) lalu memvalidasi alur status ulang; perubahan yang kalah balapan mendapat `409`. Aturan alur dipindah ke `utils/ApplyStatus.js`.
- **Constraint database lamaran ganda.** Unique index parsial `applies(job_id, user_id) WHERE deletedAt IS NULL`; migrasi membersihkan duplikat lama (lamaran paling awal dipertahankan). Pelanggaran constraint → `409`. Ditambah unique index `job_wishlists(user_id, job_id)`.
- **Update dokumen kini transaksional** (sebelumnya update dokumen dan activity log berjalan di luar transaksi).
- **Penggantian/penghapusan file tidak menghilangkan data.** File lama dihapus setelah commit (`req.afterCommit`), file baru dibersihkan jika rollback (`req.onRollback`). Berlaku untuk dokumen, logo company, poster event, dan gambar pengumuman (sebelumnya file lama dihapus sebelum database diperbarui).
- **Race condition commit/rollback** diselesaikan: state transaksi per request memastikan commit/rollback tidak berjalan ganda, rollback setelah commit gagal tetap berjalan, dan transaksi tidak bocor saat response dikirim lewat `sendFile`.
- **Standarisasi response dan error.** Semua error memakai `{ status, message, data, errors }`; `HttpError` untuk error berstatus; mapping untuk error Sequelize (`409`/`422`), JWT (`401`), JSON rusak (`400`), body terlalu besar (`413`); route tidak dikenal → `404`. Endpoint yang sebelumnya mengembalikan JSON mentah (login, refresh token, pertanyaan lowongan) kini memakai envelope standar. Endpoint create mengembalikan `201`.
- **Error 500 tidak membocorkan informasi.** Pesan selalu "Internal server error"; detail dan stack hanya masuk log. Error `sendFile` tidak lagi menampilkan path server.
- Bug lain yang ditemukan: `res.sendError` yang tidak ada (crash pada pengumuman tidak ditemukan), `utils/Loggers.js` salah ekspor dan menulis log contoh saat import, activity log yang berjalan di luar transaksi, hapus sertifikasi yang tidak pernah tersimpan (kolom `deletedAt` tidak ada), `full_name` tidak divalidasi pada create alumni.

### B. Fitur

- `GET /v1/dashboard/statistics` — statistik per role (Admin, Hubin, Company, Alumni).
- Notifikasi: tabel `notifications`, dibuat otomatis (dalam transaksi yang sama) saat status lamaran berubah. Endpoint `/v1/notification` (daftar, `unread-count`, tandai dibaca, `read-all`, hapus).
- CRUD master data alumni: `/v1/alumni-master` (daftar + filter + search, detail, tambah, ubah, hapus). Endpoint lama `/auth/create-alumni` dan `/auth/alumni/:id` tetap ada dan memakai service yang sama. Hapus ditolak (`409`) jika alumni masih terhubung ke akun aktif.
- Aktivasi ulang akun: `PUT /v1/user/:id/activate`; `GET /v1/user?status=active|deleted|all` untuk Admin.
- Pagination: wishlist (`GET /loker/wishlist`) kini berpagination dengan `meta`. Endpoint daftar lain sudah berpagination sejak batch sebelumnya. `GET /event/participated` dibiarkan tanpa pagination karena dibatasi satu user.
- Evaluasi CV builder/export: lihat `docs/CV_EVALUATION.md`.

### D. Production readiness

- Rate limiting (global dan ketat untuk endpoint auth), dapat dikonfigurasi lewat env.
- Dokumentasi Swagger/OpenAPI di `/docs` dan `/docs.json` (91 operasi).
- Skrip dipisah: `start` (node), `dev` (nodemon), `db:migrate`, `db:seed`. `sequelize-cli` dipindah ke `dependencies` karena dipakai saat deploy.
- `app.js` dipisah dari `server.js`; validasi env saat startup; graceful shutdown; endpoint `/health`.
- Konfigurasi database dari environment (`config/config.js`, `.sequelizerc`); `config.json` tidak diperlukan lagi.
- Docker: PostgreSQL + app, healthcheck, user non-root, port konsisten (3001), volume persisten untuk database dan upload (`UPLOAD_ROOT`).
- Seeder admin memakai `SEED_ADMIN_*`; data alumni contoh tidak dibuat di production.
- `.gitignore` tidak lagi mengabaikan `package-lock.json`; `.dockerignore` diperbaiki.
- README dilengkapi panduan instalasi, konfigurasi, Docker, dan integrasi frontend.

### Perubahan perilaku yang perlu diketahui frontend

- Token tidak valid/kedaluwarsa kini `401` (sebelumnya `403`); `403` hanya untuk role yang tidak berhak.
- Header `Authorization` harus berformat `Bearer <token>`.
- Response login/refresh: `data.token` ditambahkan; `token` level atas tetap ada.
- `GET /loker/wishlist` kini mengembalikan array lowongan di `data` dengan `meta` (sebelumnya array tanpa pagination).
- Port default 3001 (sebelumnya 8080 di kode, 3002 di Docker).
- Konfigurasi DB lewat `DB_*` di `.env`.

### Belum terverifikasi / tindak lanjut

- `package-lock.json` belum ada: lingkungan pengerjaan tanpa akses jaringan. Jalankan `npm install` sekali lalu commit file yang dihasilkan.
- Aplikasi belum dijalankan terhadap PostgreSQL (tanpa jaringan/database di lingkungan pengerjaan): seluruh file lolos pengecekan sintaks, dan logika transaksi, error handler, serta alur status lamaran diuji dengan stub. Migrasi, query dashboard, row lock, dan Swagger UI perlu dijalankan pertama kali di lingkungan dengan PostgreSQL (`docker compose up --build`).
- `express-rate-limit` dan `swagger-ui-express` ditambahkan ke `package.json` namun belum ter-install di sini.
