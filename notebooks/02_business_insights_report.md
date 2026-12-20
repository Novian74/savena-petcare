# Laporan Wawasan Bisnis & Rekomendasi Klinis v2 — Savena Petcare

**Periode Observasi:** 1 November 2025 – 31 Oktober 2026 (12 Bulan)  
**Sumber Data:** 11 Tabel Relasional Tervalidasi (`DS_Paket_B_Savena_Petcare/data_validated/` — 8 Inti + 3 Referensi)  
**Notebook Analisis:** [01_eda_analysis_savena_petcare.ipynb](file:///c:/Users/HP/Documents/UNESA/Capstone%20Project%20Dicoding/DS_Paket_B_Savena_Petcare/01_eda_analysis_savena_petcare.ipynb)

---

## 1. Executive Summary

Berdasarkan penyesuaian profil resmi **drh. Yuriska Nurhastuti** (**6 lini layanan** dan kapasitas total **40 kandang dalam 3 ruangan**), Savena Petcare mencatatkan simulasi omzet lunas sebesar **Rp 298.985.000** dari **1.328 transaksi** (AOV **Rp 225.139**), dipimpin oleh **Penitipan (30,27%)** dan **Rawat Inap (22,57%)**. Retensi pasien H+60 melampaui patokan 40% pada kedua spesies (**44,9% Kucing**, **40,9% Anjing**), dengan dua pola musiman utama: lonjakan kasus **Parasitik/Kulit > 25%** pada **Februari, Maret, dan Oktober 2026** (sejalan dengan naiknya permintaan *Grooming Kutu/Jamur*) serta **5 pekan puncak okupansi total > 85%** pada periode libur Nataru, Lebaran, dan libur sekolah Juli.

---

## 2. Ringkasan Metrik Kunci (KPI SMART v2)

| Pertanyaan | Metrik Utama | Hasil Aktual | Patokan / Ambang | Status |
|:---|:---|:---|:---|:---:|
| **Q1 — Retensi** | Retensi H+60 (Kohort Nov 25–Agu 26, `n=184`) | **43,5%** (Kucing **44,9%**, Anjing **40,9%**) | Target ≥ 40% | Tercapai |
| **Q1 — Retensi** | Retensi H+30 & Rata-rata Jeda Kunjungan | **25,5%** \| **49,8 hari** | Pemantauan awal | Perlu dorongan |
| **Q2 — Penyakit** | Bulan Lonjakan Parasitik/Kulit `> 25%` vs MA-3Bln | **Feb** (+153,8%), **Mar** (+216,7%), **Okt** (+89,5%) | Alert `> 25%` | 3 Bulan Siaga |
| **Q3 — Finansial** | Omzet Lunas 6 Kategori & AOV (`1.328` trx) | **Rp 298.985.000** \| AOV **Rp 225.139** | Piutang: Rp 4,60 jt (17 trx) | Sehat |
| **Q4 — Okupansi** | Minggu Total 40 Kandang `> 85%` (3 Ruangan) | **5 minggu** (Puncak **89,3%**, 0 bentrok) | Alert `> 85%` (>34/40) | Padat Musiman |
| **Q4 — Preventif** | Pencatatan Vaksin + Obat Cacing Pet Hotel | **68,3% lengkap** (Vaksin 83,1%, Cacing 83,1%) | Syarat wajib: kondisi sehat | Terpantau |

---

## 3. Temuan Detail per Pertanyaan Bisnis

### Q1. Retensi Pasien Kunjungan Ulang (30 & 60 Hari)
- Dari **184 pasien** pada kohort 1 Nov 2025 – 31 Agu 2026 (**118 Kucing**, **66 Anjing**):
  - **Kucing:** Retensi H+30 = **22,9%**, H+60 = **44,9%** (rata-rata jeda kunjungan **48,8 hari**).
  - **Anjing:** Retensi H+30 = **30,3%**, H+60 = **40,9%** (rata-rata jeda kunjungan **51,5 hari**).

### Q2. Pola & Tren Penyakit Hewan Musiman
- **Top-5 Diagnosa (12 Bulan, `n=379` kunjungan ambulator):** *Pireksia* (28; 7,4%), *Vaksinasi Rutin* (27; 7,1%), *Dermatofitosis/Jamur* (27; 7,1%), *Scabies* (26; 6,9%), dan *Anoreksia* (22; 5,8%).
- Kasus **Parasitik/Kulit** melonjak `> 25%` terhadap rata-rata 3 bulan sebelumnya pada **Februari 2026** (+153,8%), **Maret 2026** (+216,7%), dan **Oktober 2026** (+89,5%).

### Q3. Kontribusi Finansial 6 Lini Layanan & Average Order Value (AOV)
- Total omzet dari **1.328 transaksi Lunas** adalah **Rp 298.985.000** (AOV **Rp 225.139**):
  1. **Penitipan (Pet Hotel):** Rp 90.490.000 (**30,27%**)
  2. **Rawat Inap (Infeksius & Non-Infeksius):** Rp 67.495.000 (**22,57%**) *(tarif harian internal menggunakan asumsi simulasi)*
  3. **Retail:** Rp 52.955.000 (**17,71%**)
  4. **Periksa & Pengobatan:** Rp 44.520.000 (**14,89%**) *(tarif dasar mulai Rp 35.000)*
  5. **Operasi & Steril:** Rp 31.850.000 (**10,65%**)
  6. **Grooming (Sehat/Kutu/Jamur):** Rp 11.675.000 (**3,90%**)
- Terdapat **17 transaksi berstatus `Belum`** senilai **Rp 4.595.000**.

### Q4. Okupansi 40 Kandang (3 Ruangan) & Pencatatan Preventif
- Klinik memiliki **total 40 kandang** dalam **3 ruangan terpisah** (*Ruang Titip Sehat*, *Rawat Inap Non-Infeksius*, dan *Rawat Inap Infeksius*; pembagian simulasi dataset 20/12/8).
- Rata-rata okupansi gabungan tahunan **20,7%**, dengan **5 pekan melampaui ambang siaga 85%**:
  - Libur Nataru: Pekan 28 Des 2025 (**87,5%**) & 4 Jan 2026 (**89,3%**)
  - Libur Lebaran: Pekan 22 Mar 2026 (**87,1%**) & 29 Mar 2026 (**88,2%**)
  - Libur Sekolah: Pekan 12 Jul 2026 (**89,3%**)
- Sesuai SOP dokter, syarat *Pet Hotel* cukup hewan dalam **kondisi sehat**; pencatatan riwayat vaksin & obat cacing di formulir menunjukkan **68,3%** hewan titipan sudah lengkap keduanya.

---

## 4. Rekomendasi Aksi untuk drh. Yuriska (Savena Petcare)

1. **Kebijakan Informasi Harga Satu Pintu ("Mulai dari Rp 35.000"):** Tampilkan hanya informasi *"Layanan mulai dari Rp 35.000 (menyesuaikan kondisi hewan)"* di Landing Page & Chatbot AI, lalu arahkan konfirmasi biaya tindakan/operasi/rawat inap ke WhatsApp resmi (`0857-4255-2611`).
2. **Stok Antiparasit & Paket Grooming Medis Pra-Pancaroba:** Siapkan stok injeksi antiparasit, salep jamur/scabies, dan *shampoo medicated* untuk layanan *Grooming Kutu/Jamur* pada akhir Januari dan akhir September.
3. **Manajemen Kuota 3 Ruang Kandang Saat Musim Libur:** Buka sistem reservasi lebih awal H-14 menjelang Nataru, Lebaran, dan libur sekolah Juli pada *Ruang Titip Sehat*, serta jaga cadangan slot *Ruang Rawat Inap Infeksius* untuk kasus virus darurat.
4. **Otomasi Koordinasi Pra-Steril & Pengingat Kontrol via WA:** Manfaatkan fitur tombol cepat WhatsApp di sistem web untuk mengirim pengingat jam puasa sebelum jadwal steril serta pengingat kontrol/vaksin ulang menjelang H+30.
