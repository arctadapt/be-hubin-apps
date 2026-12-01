# Evaluasi Fitur CV Builder dan Export CV

## Kondisi saat ini

- `GET /v1/alumni/me` sudah mengembalikan seluruh data yang dibutuhkan CV: identitas, data alumni (jurusan, tahun), keahlian, pendidikan, sertifikasi, pengalaman kerja, pengalaman organisasi, dan dokumen.
- `GET /v1/loker/apply/:jobId/:userId` memberi Company data CV yang sama untuk pelamar, sehingga kebutuhan "melihat CV pelamar" sudah terpenuhi.
- Seluruh CRUD komponen CV sudah ada di `/v1/alumni/*`.

## Temuan

1. **Bug (sudah diperbaiki di Batch 6):** tabel `certifications` tidak punya kolom `deletedAt`, sehingga hapus sertifikasi tidak pernah tersimpan dan data CV tidak konsisten. Migrasi `20261201000004` menambah kolom, dan query profil/pelamar kini memfilter sertifikasi terhapus.
2. Tidak ada kebutuhan endpoint "CV builder" tersendiri di backend: builder adalah antarmuka (urutan section, template, preview) yang bekerja di atas data di atas.

## Rekomendasi

| Kebutuhan | Rekomendasi | Alasan |
| --- | --- | --- |
| CV builder (edit & preview) | Frontend Next.js memakai `/alumni/me` + endpoint CRUD yang ada | Tidak ada logika bisnis baru di server |
| Export PDF | Render di frontend (mis. `@react-pdf/renderer`) dari data `/alumni/me` | Tampilan CV (template) seluruhnya urusan UI; tidak menambah dependency berat (headless browser/pdfkit) dan beban CPU di server |
| Export PDF sisi server | Tunda sampai ada kebutuhan nyata (mis. Company mengunduh CV pelamar sebagai satu berkas) | Butuh library PDF/template di backend dan pengujian layout; sebaiknya diputuskan bersama desain CV final |

Jika export server-side kelak diperlukan, tempatkan sebagai `GET /v1/alumni/cv/export` (Alumni) dan `GET /v1/loker/apply/:jobId/:userId/cv` (Company, dengan pengecekan kepemilikan lowongan seperti endpoint detail pelamar), memakai ulang `getProfileService`.
