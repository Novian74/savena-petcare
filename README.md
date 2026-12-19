<div align="center">
  <img src="public/media/savena-logo.png" width="96" alt="Logo Savena Petcare">
  <h1>Savena Petcare</h1>
  <p><strong>Informasi klinik, rekam medis, dan penitipan hewan di Gedangan, Sidoarjo</strong></p>
  <p>Capstone Dicoding Asah 2026 · Tim A26-CS166</p>
  <p>
    <a href="https://savena-petcare.vercel.app/">Kunjungi website</a> ·
    <a href="https://savena-petcare.vercel.app/#resepsionis">Tanya resepsionis AI</a> ·
    <a href="https://savena-petcare.vercel.app/dokter">Portal Dokter</a>
  </p>
</div>

## Tentang Savena

Satu keluarga bisa membawa dua kucing ke klinik dengan nomor WhatsApp dan alamat yang sama. Bagaimana dokter menemukan catatan pemeriksaan yang tepat saat salah satunya kembali untuk kontrol? Di Savena, dokter cukup mendaftarkan pemilik satu kali, lalu membuka profil masing-masing hewan untuk melihat riwayatnya.

Sebelum datang, pemilik bisa menanyakan syarat penitipan kepada resepsionis virtual. Di klinik, dokter dapat mencari profil hewan yang sama, memilih kandang, dan mencetak persetujuan penitipan. Untuk melihat pola kunjungan dan penggunaan layanan dari waktu ke waktu, dokter dapat membuka laporan analitik di portal.

| Bidang | Kontribusi | Berkas utama |
| --- | --- | --- |
| **Full Stack** | Website publik, Portal Dokter, API, basis data, dan dokumen PDF | [React](src/pages/) · [Express](server/) · [PostgreSQL](db/) |
| **Data Science** | Dataset mentah, hasil pembersihan, sampel, dan laporan interaktif Looker Studio | [Dataset](data/) · [Dashboard](src/pages/portal/dashboard/Dashboard.jsx) |
| **Gen AI** | Klasifikasi pertanyaan, pencarian informasi klinik, dan jawaban dengan batasan medis | [FastAPI](api/genai.py) · [Model dan pengetahuan klinik](savena_ai/) |

## Full Stack

**Pemilik hewan** dapat melihat [layanan klinik](https://savena-petcare.vercel.app/#layanan), profil dokter, jam buka, dan [petunjuk arah](https://savena-petcare.vercel.app/#lokasi). Tombol WhatsApp menyiapkan pesan untuk menghubungi klinik. Tim klinik mengonfirmasi jadwal secara langsung.

**Dokter hewan** masuk ke portal untuk mengelola kegiatan klinik.

| Menu | Yang bisa dilakukan |
| --- | --- |
| [Data Pasien & Pemilik](src/pages/portal/patients/) | Cari pasien berdasarkan nama hewan, ID, nama pemilik, atau nomor telepon. Daftarkan hewan ke pemilik baru atau yang sudah terdaftar. |
| [Rekam Medis](src/pages/portal/records/) | Pilih hewan untuk melihat riwayatnya. Catat berat badan, suhu, anamnesis, diagnosis, dan terapi, lalu unduh lembar ambulator dalam PDF. |
| [Penitipan Hewan](src/pages/portal/boarding/) | Pantau kandang, catat kedatangan dan penjemputan, unduh PDF persetujuan, isi log sanitasi, dan ekspor daftar penitipan ke CSV. |
| [Pengaturan](src/pages/portal/settings/) | Kelola layanan, harga, satuan, serta tarif harian kandang dan pakan. |
| [Dashboard Analitik](src/pages/portal/dashboard/) | Jelajahi laporan Looker Studio di portal atau buka laporan di tab terpisah. |

Antarmuka memakai **React 19**, React Router, Vite, dan CSS. **Node.js dan Express** menangani REST API dengan Joi untuk validasi, bcryptjs untuk hash kata sandi, JWT untuk sesi dokter, serta pdf-lib untuk mengisi [templat klinik](server/templates/). Data operasional tersimpan di **PostgreSQL melalui Neon**.

## Data Science

Tim menyiapkan sembilan berkas CSV di setiap tahap. Gunakan [data mentah](data/raw/data_raw/) untuk menelusuri sumber, [data bersih](data/clean/) untuk analisis, dan [sampel](data/sample/) untuk memeriksa struktur kolom. Sebagai contoh, tabel ambulator memiliki 382 baris mentah dan 379 ID kunjungan unik. Setelah dibersihkan, setiap ID muncul satu kali.

### Apa yang bisa dipelajari dari data?

| Pertanyaan | Temuan dari CSV bersih | Manfaat bagi klinik |
| --- | --- | --- |
| Berapa pemilik yang memiliki lebih dari satu hewan? | 65 dari 130 klien memiliki dua hewan atau lebih. | Dokter dapat menggunakan kembali profil pemilik saat mendaftarkan hewan berikutnya. |
| Berapa pasien yang datang lebih dari sekali? | Dari 220 hewan dalam 379 catatan ambulator, 104 tercatat datang lebih dari sekali. | Dokter dapat meninjau hasil pemeriksaan terdahulu saat pasien kembali. |
| Kapan penitipan paling ramai menerima hewan? | Dari 325 catatan penitipan, jumlah kedatangan tertinggi terjadi pada Maret 2026 dengan 49 kedatangan. | Klinik dapat meninjau kesiapan kandang dan jadwal petugas menjelang periode ramai. |

Angka di atas dihitung dari berkas di repositori. Satu kedatangan bisa mencakup beberapa malam, sehingga analisis keterisian kandang juga perlu memperhitungkan tanggal keluar. Data di **Looker Studio** mengikuti sumber dan jadwal pembaruan yang diatur di laporan.

<details>
<summary>Cara memeriksa ketiga temuan dengan Python</summary>

Jalankan dari direktori utama proyek. Skrip ini hanya membaca CSV dan menampilkan angka agregat.

```python
import csv
from collections import Counter
from pathlib import Path

def hitung(tabel, kolom, panjang=None):
    with Path(f"data/clean/{tabel}.csv").open(encoding="utf-8-sig", newline="") as f:
        return Counter(baris[kolom][:panjang] for baris in csv.DictReader(f))

pemilik = hitung("hewan", "id_pemilik")
pasien = hitung("rekam_medis_ambulator", "id_hewan")
kedatangan = hitung("persetujuan_penitipan", "tanggal_masuk", 7)

print(sum(n > 1 for n in pemilik.values()), len(pemilik))  # 65 130
print(sum(n > 1 for n in pasien.values()), len(pasien), sum(pasien.values()))  # 104 220 379
print(sum(kedatangan.values()), kedatangan.most_common(1))  # 325 [('2026-03', 49)]
```

</details>

## Gen AI

[Coba Resepsionis Virtual](https://savena-petcare.vercel.app/#resepsionis) dengan pertanyaan seperti *“Apa syarat penitipan kucing?”* atau *“Bisa bayar pakai QRIS?”*

1. React mengirim pertanyaan ke `POST /api/chat`. Express membatasi panjang pesan hingga 500 karakter dan menandatangani permintaan ke FastAPI.
2. FastAPI memeriksa aturan medis dan tarif serta mengenali maksud pertanyaan dengan **LinearSVC terkalibrasi**. Keluhan kesehatan dan permintaan obat diarahkan ke dokter hewan.
3. Untuk pertanyaan umum, **BM25 dan TF-IDF** mencari bagian yang relevan dari [FAQ](savena_ai/faq_savena.md) dan [panduan klinik](savena_ai/knowledge_base_savena.md). Gemini menerima kata kunci yang disaring dan konteks publik klinik.
4. **Gemini 3.5 Flash Lite** menyusun jawaban. Jika layanan terganggu, sistem dapat mencoba **Gemini 3.8 Flash**, lalu memakai jawaban FAQ atau panduan lokal Express. Sistem memeriksa keluaran model sebelum menampilkannya.

Chatbot tidak membaca rekam medis pasien dan tidak menyimpan riwayat percakapan ke basis data. Perubahan tarif atau kebijakan di portal perlu diselaraskan dengan materi chatbot secara terpisah.

Implementasi ini mengadaptasi [repositori tim Gen AI](https://github.com/nflsyah/Chatbot_GenAI_Savena/tree/e158d1700a32080d6bafaa4596b6cc685099a0e0). [Skrip ekspor](scripts/export_intent.py) mengubah bobot model scikit-learn menjadi JSON terkompresi agar fungsi Python di Vercel tetap ringan.

## Menjalankan proyek secara lokal

Gunakan **Node.js 22.12+** dan npm. Python hanya diperlukan untuk menjalankan layanan AI atau analisis data.

```sh
git clone https://github.com/Novian74/savena-petcare.git
cd savena-petcare
npm ci
npm run dev
```

Buka [beranda lokal](http://127.0.0.1:5173/) atau [Portal Dokter](http://127.0.0.1:5173/dokter). Tanpa `DATABASE_URL`, aplikasi membuat basis data lokal PGlite. Tanpa FastAPI, resepsionis memakai jawaban lokal Express.

> **Ingin mencoba Portal Dokter dengan data contoh?** Sebelum menjalankan server pertama kali, buat `.env` dari [.env.example](.env.example), aktifkan `SAVENA_SEED_FIXTURES=1`, dan biarkan `DATABASE_URL` kosong. Gunakan akun lokal `demoAccount` di [server/seed.js](server/seed.js). Data contoh hanya diisi saat PGlite membuat skema baru.

<details>
<summary>Menghubungkan FastAPI dan Gemini</summary>

Siapkan Python 3.12. Di `.env`, isi `GENAI_URL=http://127.0.0.1:8000` dan gunakan `JWT_SECRET` lokal yang sama untuk Express dan FastAPI. Tambahkan `GEMINI_API_KEY` untuk mengaktifkan jawaban generatif. Tanpa kunci, klasifikasi, aturan medis, dan FAQ tetap dapat diuji.

```sh
python -m venv .venv
```

Aktifkan lingkungan dengan `.\.venv\Scripts\Activate.ps1` di PowerShell atau `source .venv/bin/activate` di macOS/Linux. Lalu jalankan layanan AI.

```sh
python -m pip install -r requirements.txt python-dotenv
python -m uvicorn api.genai:app --env-file .env
```

Jalankan ulang `npm run dev` di terminal lain. Buka [status FastAPI](http://127.0.0.1:8000/api/genai) untuk memeriksa model dan konfigurasi. Saat menguji melalui website, lihat kolom `provider` dan `model` pada respons `POST /api/chat` untuk mengetahui sumber jawaban.

</details>

<details>
<summary>Menyiapkan PostgreSQL, akun dokter, dan Looker Studio</summary>

1. Untuk basis data PostgreSQL kosong, jalankan [schema.sql](db/schema.sql), [queue.sql](db/queue.sql), [boarding.sql](db/boarding.sql), lalu [settings.sql](db/settings.sql). Pada basis data yang sudah ada, periksa migrasi yang belum diterapkan terlebih dahulu.
2. Isi `DATABASE_URL` dan `JWT_SECRET` di server. CSV analisis tidak otomatis diimpor. Jika mengimpor data, cocokkan kolom dan siapkan data referensi, termasuk `ref_kandang` sebelum penitipan.
3. Siapkan satu profil dengan `role = 'Dokter'` di `savena.pemilik`. Isi `SAVENA_DOCTOR_EMAIL` dan `SAVENA_DOCTOR_PASSWORD` untuk proses pembuatan akun. Tentukan `SAVENA_DOCTOR_ID` jika ada beberapa profil dokter. Jalankan `npm run doctor:create` satu kali, lalu hapus kata sandi dari konfigurasi.
4. Aktifkan penyematan laporan Looker Studio dan isi `SAVENA_LOOKER_REPORT_PATH` dengan bagian setelah `/embed/`, misalnya `reporting/ID_LAPORAN/page/ID_HALAMAN`. Periksa izin berbagi laporan di Looker Studio karena aksesnya diatur terpisah dari login portal.

</details>

<details>
<summary>Pengujian dan deployment Vercel</summary>

| Perintah atau endpoint | Fungsi |
| --- | --- |
| `npm run build` | Membuat hasil build di `dist/`. |
| `npm start` | Menjalankan hasil build dan API Express secara lokal. |
| `python -m unittest discover -s tests` | Menguji aturan chatbot dan perpindahan model tanpa memakai kuota Gemini. |
| `GET /api/health` | Memeriksa koneksi Express ke PostgreSQL. |
| `GET /api/genai` | Memeriksa model klasifikasi dan konfigurasi Gemini tanpa mengirim pertanyaan. |

Vercel menggunakan preset Vite dan [vercel.json](vercel.json) untuk menjalankan [Express](api/index.js) serta [FastAPI](api/genai.py) dalam satu proyek. Atur `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, dan `SAVENA_LOOKER_REPORT_PATH` di lingkungan Production. Jika menggunakan domain produksi lain, sesuaikan alamat FastAPI di [server/chat.js](server/chat.js).

Simpan kunci dan kredensial di luar Git. Gunakan rahasia sesi yang berbeda untuk lokal dan produksi. Hindari memasukkan informasi pribadi atau isi rekam medis ke chatbot, dokumentasi, maupun laporan publik.

</details>
