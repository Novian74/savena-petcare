CREATE TABLE IF NOT EXISTS savena.layanan_klinik (
  id_layanan text PRIMARY KEY,
  nama text NOT NULL CHECK (btrim(nama) <> ''),
  kategori text,
  harga integer CHECK (harga BETWEEN 0 AND 999999999),
  satuan text,
  keterangan text,
  aktif boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS layanan_klinik_nama_aktif_idx
  ON savena.layanan_klinik (lower(nama)) WHERE aktif;

INSERT INTO savena.layanan_klinik (id_layanan, nama, kategori) VALUES
  ('ambulator', 'Ambulator Medis', 'Pemeriksaan'),
  ('kontrol', 'Kontrol / Booster', 'Pemeriksaan'),
  ('grooming', 'Grooming', 'Perawatan'),
  ('pakan-klinis', 'Pakan Klinis', 'Pakan'),
  ('penitipan', 'Penitipan', 'Penitipan')
ON CONFLICT DO NOTHING;

ALTER TABLE savena.rekam_medis_ambulator
  ADD COLUMN IF NOT EXISTS id_layanan text REFERENCES savena.layanan_klinik (id_layanan);
