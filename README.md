# Savena Petcare

Landing page dan portal dokter yang mengikuti referensi desain Savena. Semua data pasien, pemilik, kunjungan, dan antrean adalah data simulasi.

## Jalankan di laptop

Butuh Node.js 22.12+ atau Node.js 20.19+.

```powershell
npm.cmd install
npm.cmd run dev
```

- [Landing page](http://localhost:5173/)
- [Dashboard dokter](http://localhost:5173/dokter). Pilih **Isi akun demo**, lalu **Masuk ke Portal**.
- [Data Pasien & Pemilik](http://localhost:5173/dokter/pasien). Dari portal, cari pasien atau gunakan **Tambah Pemilik & Hewan** untuk mendaftarkan hewan bersama pemilik baru maupun pemilik terdaftar.
- Akun demo `dokter@savena.test` dengan kata sandi `savena-demo-2026`.

## Yang bisa dicoba

- Landing page dengan navigasi bagian, resepsionis demo yang menjawab pertanyaan umum, lokasi, dan penyiapan pesan WhatsApp.
- Dashboard dengan filter periode dan spesies, grafik kunjungan, antrean, data pasien/pemilik, dan log ambulator. Coba selesaikan antrean **Mochi** melalui **Input Ambulator** sebelum memanggil pasien berikutnya.
- Cari riwayat pasien, lihat detail catatan, unduh CSV, atau gunakan dialog cetak browser untuk menyimpan PDF.

## Struktur dan data

- `src/pages/landing/` memuat landing page beserta CSS-nya.
- `src/pages/portal/` memuat portal dokter. Folder `dashboard/` memuat ringkasan dan grafik, folder `patients/` memuat daftar dan formulir pasien, dan folder `components/` memuat komponen bersama di portal.
- `src/shared/` memuat komponen, akses API, serta gaya dasar untuk landing page dan portal.
- `server/` memuat Express API, validasi Joi, dan login JWT. `db/schema.sql` memakai skema PostgreSQL yang sudah ada di workspace.
- Data demo tersimpan secara lokal di `.demo/postgres` melalui PGlite. Untuk mengarahkan aplikasi ke PostgreSQL server dengan driver `pg`, isi `DATABASE_URL` di `.env` menggunakan database khusus demo yang masih kosong. Contohnya ada di [`.env.example`](.env.example).
- Chatbot menjawab dari aturan demo di server. Untuk mengaktifkan tautan resmi WhatsApp, isi `VITE_WHATSAPP_NUMBER` dengan nomor klinik dalam format internasional tanpa tanda plus di `.env`, lalu jalankan ulang aplikasi.
- Foto di `public/media/` adalah ilustrasi hasil ImageGen. Brief-nya adalah foto vertikal dokter hewan di klinik Indonesia bersama kucing dan anjing, serta potret ilustrasi dokter dengan seragam teal dan stetoskop.
- `public/media/patient-portraits.jpg` dibuat dengan ImageGen bawaan. Prompt-nya meminta empat foto dalam kisi 2×2 berisi kucing Persia putih, poodle aprikot, kucing tabby perak, dan kelinci Holland Lop abu-abu dalam pencahayaan klinik yang lembut, tanpa teks atau bingkai.

Jalankan `npm.cmd run build` untuk membangun UI dan `npm.cmd start` untuk membuka hasil build bersama API.
