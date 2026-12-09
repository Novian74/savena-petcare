CREATE TABLE savena.antrian_demo (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_hewan text NOT NULL REFERENCES savena.hewan (id_hewan),
    keluhan text NOT NULL,
    waktu_masuk text NOT NULL,
    status text NOT NULL CHECK (status IN ('menunggu', 'diperiksa', 'selesai')),
    id_kunjungan text UNIQUE REFERENCES savena.rekam_medis_ambulator (id_kunjungan)
);

CREATE UNIQUE INDEX antrian_hewan_aktif_idx
    ON savena.antrian_demo (id_hewan) WHERE status <> 'selesai';

CREATE UNIQUE INDEX antrian_satu_pemeriksaan_idx
    ON savena.antrian_demo (status) WHERE status = 'diperiksa';
