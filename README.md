# Savena Petcare

**Website klinik hewan dan portal dokter untuk Savena Petcare di Gedangan, Sidoarjo.**

Sebelum berkunjung, pemilik hewan bisa mengenal layanan Savena, mengecek jam buka, dan menemukan lokasi serta kontak klinik. Di portal dokter, dokter bisa mendaftarkan pasien, mengelola penitipan, dan membuka riwayat pemeriksaan. Satu profil pemilik dapat terhubung ke beberapa hewan, masing-masing dengan catatan kunjungannya sendiri.

## Untuk pemilik hewan

Halaman publik memperkenalkan layanan pemeriksaan dan pengobatan hewan, grooming, penitipan, serta petshop. Pemilik juga bisa mengenal dokter, mengetahui apa yang perlu ditanyakan setelah pemeriksaan, dan membuka petunjuk arah ke klinik. **Resepsionis Virtual** menjawab pertanyaan umum seputar jam buka, lokasi, dan cara menghubungi klinik untuk menanyakan layanan atau tarif.

## Untuk dokter hewan

| Area portal | Yang bisa dilakukan |
| --- | --- |
| **Dashboard Analitik** | Menjelajahi laporan interaktif Looker Studio langsung di portal atau membukanya di tab baru. |
| **Data Pasien & Pemilik** | Mendaftarkan hewan bersama pemilik baru atau menggunakan profil pemilik yang sudah terdaftar. Pasien bisa dicari lewat nama, ID, atau nomor telepon pemilik dan difilter menurut spesies atau status kunjungan. |
| **Rekam Medis** | Membuka riwayat dari profil pasien, mencatat pemeriksaan, mengelola detail kunjungan, dan mengunduh PDF ambulator. |
| **Penitipan Hewan** | Mencari atau mendaftarkan pasien saat check-in, lalu mengunduh PDF persetujuan terisi. PDF diunduh otomatis setelah check-in tersimpan dan bisa diunduh lagi dari detail penitipan. Lihat status kandang, ekspor CSV daftar penitipan, dan atur tarif harian melalui Pengaturan Penitipan. |
| **Pengaturan** | Tambah, edit, dan hapus layanan dari daftar aktif. Kategori, harga, satuan, dan keterangan dapat diatur per layanan. Tarif kandang dan pakan tersedia di Tarif Penitipan. |

## Teknologi

- **Antarmuka** menggunakan React, React Router, Vite, dan CSS. Dashboard menampilkan laporan interaktif Looker Studio.
- **API** menggunakan Node.js dan Express, dengan Joi untuk validasi masukan dan JWT untuk sesi dokter.
- **Penyimpanan** menggunakan skema PostgreSQL. PGlite menjalankan basis data secara lokal, sedangkan driver `pg` mendukung sambungan ke server PostgreSQL.

```text
src/
  pages/landing/            Halaman publik dan resepsionis virtual
  pages/portal/dashboard/   Laporan Looker Studio
  pages/portal/patients/    Daftar, profil, dan formulir pasien
  pages/portal/components/  Komponen dan formulir portal
  shared/                   Komponen bersama, akses API, dan gaya dasar
server/                     API, autentikasi, dan akses basis data
db/                         Skema dan tabel antrean PostgreSQL
public/media/               Aset ilustrasi klinik dan hewan
```

## Menjalankan proyek

Gunakan Node.js 22.12 atau lebih baru.

```sh
git clone https://github.com/Novian74/savena-petcare.git
cd savena-petcare
npm ci
npm run dev
```

Jika PowerShell memblokir skrip `npm`, gunakan `npm.cmd ci` dan `npm.cmd run dev`.

- [Halaman publik](http://127.0.0.1:5173/)
- [Portal dokter](http://127.0.0.1:5173/dokter)
- [Data Pasien & Pemilik](http://127.0.0.1:5173/dokter/pasien), setelah masuk ke portal

Untuk memakai data klinik, isi `DATABASE_URL` dengan URL koneksi Neon dan `JWT_SECRET` di `.env` server. Basis data Neon perlu berisi skema Savena dan data impor. Saat `DATABASE_URL` kosong, server dapat menjalankan PostgreSQL lokal melalui PGlite.

Setelah profil dokter tersedia di tabel `pemilik`, atur `SAVENA_DOCTOR_EMAIL` dan `SAVENA_DOCTOR_PASSWORD` sebagai variabel lingkungan, lalu jalankan `npm run doctor:create` sekali. Pilih `SAVENA_DOCTOR_ID` jika ada lebih dari satu profil dokter. Simpan kredensial server di luar Git.

Lihat [contoh konfigurasi](.env.example) untuk pengaturan lokal. Untuk menjalankan hasil build bersama API, gunakan `npm run build` lalu `npm start`.

## Deploy di Vercel

Untuk menampilkan laporan di Dashboard Analitik, isi `SAVENA_LOOKER_REPORT_PATH` di lingkungan server dengan bagian URL setelah `/embed/`. Contoh formatnya ada di [.env.example](.env.example). Atur izin akses laporan di Looker Studio.

Impor repo dengan preset Vite dari direktori root. [Konfigurasi Vercel](vercel.json) menyajikan hasil build React dan mengarahkan `/api` ke Express. Untuk mengaktifkan Portal Dokter, atur `DATABASE_URL` dan `JWT_SECRET` sebagai environment variable server di Production, lalu deploy. Gunakan kunci sesi Production yang berbeda dari pengembangan lokal.

Untuk pembaruan Penitipan pada PostgreSQL/Neon yang sudah ada, jalankan [migrasi boarding](db/boarding.sql) sebelum deploy. PGlite menerapkannya saat server lokal dimulai.

Sebelum deploy menu Pengaturan, jalankan [migrasi pengaturan](db/settings.sql) di PostgreSQL/Neon. PGlite menerapkannya saat server lokal dimulai.
