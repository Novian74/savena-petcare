# Savena Petcare

**Website klinik hewan dan portal dokter untuk Savena Petcare di Gedangan, Sidoarjo.**

Sebelum berkunjung, pemilik hewan bisa mengenal layanan Savena, mengecek jam buka, dan menemukan lokasi serta kontak klinik. Di portal ambulator, dokter bisa mendaftarkan pasien, mengelola antrean, dan membuka riwayat pemeriksaan. Satu profil pemilik dapat terhubung ke beberapa hewan, masing-masing dengan catatan kunjungannya sendiri.

## Untuk pemilik hewan

Halaman publik memperkenalkan layanan pemeriksaan dan pengobatan hewan, grooming, penitipan, serta petshop. Pemilik juga bisa mengenal dokter, mengetahui apa yang perlu ditanyakan setelah pemeriksaan, dan membuka petunjuk arah ke klinik. **Resepsionis Virtual** menjawab pertanyaan umum seputar jam buka, lokasi, dan cara menghubungi klinik untuk menanyakan layanan atau tarif.

## Untuk dokter hewan

| Area portal | Yang bisa dilakukan |
| --- | --- |
| **Ringkasan Klinik** | Melihat tren kunjungan, distribusi diagnosis, dan proporsi layanan. Filter tersedia menurut bulan dan spesies, dengan opsi ekspor rekap ke CSV. |
| **Data Pasien & Pemilik** | Mendaftarkan hewan bersama pemilik baru atau menggunakan profil pemilik yang sudah terdaftar. Pasien bisa dicari lewat nama, ID, atau nomor telepon pemilik dan difilter menurut spesies atau status kunjungan. |
| **Antrean dan Rekam Medis** | Mendaftarkan pasien ke antrean, memanggil pasien ke ruang periksa, serta mencatat keluhan, diagnosis, dan tindakan. Riwayat pemeriksaan bisa dibuka dari profil pasien. |

## Teknologi

- **Antarmuka** menggunakan React, React Router, Vite, dan CSS. Grafik klinik dibuat dengan Chart.js.
- **API** menggunakan Node.js dan Express, dengan Joi untuk validasi masukan dan JWT untuk sesi dokter.
- **Penyimpanan** menggunakan skema PostgreSQL. PGlite menjalankan basis data secara lokal, sedangkan driver `pg` mendukung sambungan ke server PostgreSQL.

```text
src/
  pages/landing/            Halaman publik dan resepsionis virtual
  pages/portal/dashboard/   Ringkasan, antrean, dan log rekam medis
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

Gunakan opsi pengisian akun bawaan di halaman masuk untuk akses lokal. Aplikasi mengisi basis data lokal dengan data pasien dan kunjungan fiktif saat pertama dijalankan.

Lihat [contoh konfigurasi](.env.example) untuk menghubungkan server PostgreSQL atau mengatur nomor WhatsApp klinik. Untuk menjalankan hasil build bersama API, gunakan `npm run build` lalu `npm start`.
