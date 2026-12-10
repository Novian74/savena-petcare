ALTER TABLE savena.ref_kandang
  ADD COLUMN IF NOT EXISTS aktif boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS savena.sanitasi_kandang (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nomor_kandang text NOT NULL REFERENCES savena.ref_kandang (nomor_kandang),
  waktu timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  petugas text NOT NULL,
  catatan text
);
