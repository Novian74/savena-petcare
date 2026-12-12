ALTER TABLE savena.ref_kandang
  ADD COLUMN IF NOT EXISTS aktif boolean NOT NULL DEFAULT true;

ALTER TABLE savena.persetujuan_penitipan
  ADD COLUMN IF NOT EXISTS bb_kg numeric(5,2) CHECK (bb_kg > 0),
  ADD COLUMN IF NOT EXISTS kondisi_hewan text,
  ADD COLUMN IF NOT EXISTS tarif_kandang_harian numeric(14,2) CHECK (tarif_kandang_harian >= 0),
  ADD COLUMN IF NOT EXISTS data_persetujuan jsonb;

CREATE TABLE IF NOT EXISTS savena.sanitasi_kandang (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nomor_kandang text NOT NULL REFERENCES savena.ref_kandang (nomor_kandang),
  waktu timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  petugas text NOT NULL,
  catatan text
);
