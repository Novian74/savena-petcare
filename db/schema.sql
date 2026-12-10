-- Savena Petcare | PostgreSQL
-- Jalankan sekali di database tujuan melalui Query Tool pgAdmin atau psql.
-- Impor CSV ke schema savena sesuai urutan CREATE TABLE di bawah.
-- Gunakan CSV UTF-8 dengan header dan baca kolom kosong sebagai NULL.
-- Tabel akun_dokter diisi oleh aplikasi saat membuat akun dokter.

BEGIN;
CREATE SCHEMA savena;
SET LOCAL search_path TO savena, pg_catalog;

CREATE TABLE konfigurasi_klinik (
    kunci text PRIMARY KEY,
    nilai text NOT NULL
);

CREATE TABLE ref_diagnosa (
    id_diagnosa text PRIMARY KEY,
    nama_baku text NOT NULL,
    kategori text NOT NULL,
    sinonim text
);

CREATE TABLE ref_kandang (
    nomor_kandang text PRIMARY KEY,
    ruangan text NOT NULL,
    UNIQUE (nomor_kandang, ruangan)
);

CREATE TABLE pemilik (
    id_pemilik text PRIMARY KEY,
    nama_pemilik text NOT NULL,
    no_hp varchar(20),
    alamat text,
    role text NOT NULL,
    UNIQUE (id_pemilik, role)
);

CREATE TABLE hewan (
    id_hewan text PRIMARY KEY,
    id_pemilik text NOT NULL REFERENCES pemilik (id_pemilik),
    nama_hewan text NOT NULL,
    spesies text NOT NULL,
    ras text,
    jenis_kelamin text,
    warna text,
    tanggal_lahir_perkiraan date
);

CREATE TABLE transaksi_klinik (
    id_transaksi text PRIMARY KEY,
    tanggal date NOT NULL,
    id_pemilik text NOT NULL REFERENCES pemilik (id_pemilik),
    id_hewan text REFERENCES hewan (id_hewan),
    tipe_transaksi text NOT NULL,
    total_bayar numeric(14,2) NOT NULL CHECK (total_bayar >= 0),
    metode_pembayaran text,
    status_pembayaran text NOT NULL
);

CREATE TABLE transaksi_item (
    id_item text PRIMARY KEY,
    id_transaksi text NOT NULL REFERENCES transaksi_klinik (id_transaksi),
    kategori text NOT NULL,
    nama_item text NOT NULL,
    qty integer NOT NULL CHECK (qty > 0),
    harga_satuan numeric(14,2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal numeric(14,2) NOT NULL CHECK (subtotal = qty * harga_satuan)
);

CREATE TABLE rekam_medis_ambulator (
    id_kunjungan text PRIMARY KEY,
    id_hewan text NOT NULL REFERENCES hewan (id_hewan),
    tanggal_kunjungan date NOT NULL,
    jenis_kunjungan text NOT NULL,
    bb_kg numeric(6,2) CHECK (bb_kg > 0),
    suhu_c numeric(4,2) CHECK (suhu_c BETWEEN 35 AND 42),
    anamnesa text,
    id_diagnosa text REFERENCES ref_diagnosa (id_diagnosa),
    diagnosa_catatan text,
    terapi_tindakan text,
    terapi_obat text,
    paraf_dokter text,
    id_transaksi text REFERENCES transaksi_klinik (id_transaksi)
);

CREATE TABLE persetujuan_penitipan (
    id_penitipan text PRIMARY KEY,
    id_hewan text NOT NULL REFERENCES hewan (id_hewan),
    nomor_kandang text NOT NULL REFERENCES ref_kandang (nomor_kandang),
    tanggal_masuk date NOT NULL,
    tgl_keluar_rencana date NOT NULL CHECK (tgl_keluar_rencana >= tanggal_masuk),
    tgl_keluar_aktual date CHECK (tgl_keluar_aktual >= tanggal_masuk),
    durasi_hari integer NOT NULL CHECK (durasi_hari >= 0),
    status_vaksin text,
    status_cacing text,
    opsi_pakan text,
    biaya_pakan_harian numeric(14,2) NOT NULL CHECK (biaya_pakan_harian >= 0),
    status_pengambilan text NOT NULL,
    id_transaksi text REFERENCES transaksi_klinik (id_transaksi),
    durasi_aktual integer CHECK (durasi_aktual >= 0)
);

CREATE TABLE persetujuan_operasi (
    id_operasi text PRIMARY KEY,
    id_hewan text NOT NULL REFERENCES hewan (id_hewan),
    jenis_tindakan text NOT NULL,
    tanggal_operasi date NOT NULL,
    tgl_kontrol_jahitan date CHECK (tgl_kontrol_jahitan >= tanggal_operasi),
    persetujuan_anestesi text NOT NULL,
    instruksi_pasca_bedah text,
    status_pasien text NOT NULL,
    id_transaksi text REFERENCES transaksi_klinik (id_transaksi)
);

CREATE TABLE rawat_inap (
    id_rawat_inap text PRIMARY KEY,
    id_hewan text NOT NULL REFERENCES hewan (id_hewan),
    id_kunjungan text REFERENCES rekam_medis_ambulator (id_kunjungan),
    id_operasi text REFERENCES persetujuan_operasi (id_operasi),
    nomor_kandang text NOT NULL,
    ruangan text NOT NULL,
    tanggal_masuk date NOT NULL,
    tgl_keluar date CHECK (tgl_keluar >= tanggal_masuk),
    durasi_hari integer CHECK (durasi_hari >= 0),
    status text NOT NULL,
    id_transaksi text REFERENCES transaksi_klinik (id_transaksi),
    FOREIGN KEY (nomor_kandang, ruangan)
        REFERENCES ref_kandang (nomor_kandang, ruangan)
);

-- Role mengikuti nilai pada CSV pemilik. Hanya profil Dokter bisa punya akun.
CREATE TABLE akun_dokter (
    id_akun bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_pemilik text NOT NULL UNIQUE,
    role text GENERATED ALWAYS AS ('Dokter'::text) STORED,
    email text NOT NULL CHECK (email = btrim(email) AND email <> ''),
    password_hash text NOT NULL,
    FOREIGN KEY (id_pemilik, role) REFERENCES pemilik (id_pemilik, role)
);

CREATE UNIQUE INDEX akun_dokter_email_idx ON akun_dokter (lower(email));
CREATE INDEX hewan_pemilik_idx ON hewan (id_pemilik);
CREATE INDEX kunjungan_hewan_tanggal_idx ON rekam_medis_ambulator (id_hewan, tanggal_kunjungan DESC);
CREATE INDEX transaksi_item_transaksi_idx ON transaksi_item (id_transaksi);
CREATE INDEX penitipan_kandang_tanggal_idx ON persetujuan_penitipan (nomor_kandang, tanggal_masuk);
CREATE INDEX rawat_inap_kandang_tanggal_idx ON rawat_inap (nomor_kandang, tanggal_masuk);

COMMIT;
