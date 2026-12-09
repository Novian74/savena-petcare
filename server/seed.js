import bcrypt from 'bcryptjs'

export const demoAccount = {
  email: 'dokter@savena.test',
  password: 'savena-demo-2026',
}

export const diagnoses = [
  ['DIG', 'Gangguan Pencernaan', 'Pencernaan'],
  ['DER', 'Dermatitis', 'Kulit & Parasit'],
  ['PER', 'Gangguan Pernapasan', 'Pernapasan'],
  ['RUT', 'Pemeriksaan Rutin', 'Vaksinasi & Pemeriksaan'],
  ['LAIN', 'Observasi Lanjutan', 'Lainnya'],
]

const pets = [
  ['Mochi', 'Kucing', 'Domestik', '2024-04-18', 4.2],
  ['Brownie', 'Anjing', 'Poodle', '2022-01-12', 6.1],
  ['Chiki', 'Kucing', 'Persia', '2025-03-03', 3.9],
  ['Luna', 'Kucing', 'Ragdoll', '2023-09-23', 3.2],
  ['Rocky', 'Anjing', 'Golden Retriever', '2021-07-21', 28],
  ['Snowy', 'Kelinci', 'Holland Lop', '2025-07-20', 1.6],
  ['Milo', 'Kucing', 'Domestik', '2023-10-13', 3.4],
  ['Poppy', 'Anjing', 'Beagle', '2023-02-07', 9.7],
  ['Oreo', 'Kucing', 'British Shorthair', '2022-11-14', 4.8],
  ['Bao', 'Kucing', 'Domestik', '2025-01-05', 3.1],
  ['Biscuit', 'Kelinci', 'Mini Rex', '2024-04-12', 1.6],
  ['Kopi', 'Anjing', 'Campuran', '2022-06-15', 10.6],
  ['Nori', 'Kucing', 'Domestik', '2024-02-16', 4],
  ['Cleo', 'Anjing', 'Corgi', '2022-12-09', 11.1],
  ['Maple', 'Kucing', 'Anggora', '2024-08-10', 3.5],
  ['Pompom', 'Kelinci', 'Holland Lop', '2025-02-10', 1.2],
]

const owners = [
  'Aruna Dwi', 'Raka Putra', 'Dina Laras', 'Nisa Rahayu',
  'Kevin Ardi', 'Rara Amalia', 'Laras Anindya', 'Dimas Fajar',
].map((name, index) => {
  const number = index + 1
  const suffix = String(number).padStart(4, '0')
  return {
    id: `OWN-${number}`,
    name,
    phone: `0800-0000-${suffix}`,
    oldPhone: `08xx-xxxx-${suffix}`,
  }
})

const visitTypes = ['Ambulator Medis', 'Kontrol / Booster', 'Grooming', 'Pakan Klinis', 'Penitipan']
const notes = [
  'Nafsu makan berubah. Catatan simulasi pemeriksaan.',
  'Kunjungan ulang untuk evaluasi kondisi.',
  'Pemilik meminta pemeriksaan kondisi umum.',
  'Pembahasan jadwal perawatan dengan pemilik.',
]

export async function updateDemoOwnerPhones(tx) {
  for (const { id, name, phone, oldPhone } of owners) {
    await tx.query(`
      UPDATE savena.pemilik SET no_hp = $1
      WHERE id_pemilik = $2 AND nama_pemilik = $3 AND no_hp = $4 AND role = 'Pemilik'
    `, [phone, id, name, oldPhone])
  }
}

export async function seedDemo(tx) {
  await tx.query(`
    INSERT INTO savena.pemilik (id_pemilik, nama_pemilik, role) VALUES ('DOK-DEMO', $1, 'Dokter')
  `, ['drh. Yuriska Nurhastuti'])
  await tx.query(`
    INSERT INTO savena.akun_dokter (id_pemilik, email, password_hash) VALUES ($1, $2, $3)
  `, ['DOK-DEMO', demoAccount.email, await bcrypt.hash(demoAccount.password, 12)])

  for (const row of diagnoses) {
    await tx.query('INSERT INTO savena.ref_diagnosa (id_diagnosa, nama_baku, kategori) VALUES ($1, $2, $3)', row)
  }
  for (const { id, name, phone } of owners) {
    await tx.query(`
      INSERT INTO savena.pemilik (id_pemilik, nama_pemilik, no_hp, role) VALUES ($1, $2, $3, 'Pemilik')
    `, [id, name, phone])
  }
  for (const [index, [name, species, breed, birth]] of pets.entries()) {
    await tx.query(`
      INSERT INTO savena.hewan (id_hewan, id_pemilik, nama_hewan, spesies, ras, tanggal_lahir_perkiraan)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [`PET-${index + 1}`, `OWN-${(index % owners.length) + 1}`, name, species, breed, birth])
  }
  for (const month of [10, 11]) {
    for (let index = 0; index < (month === 11 ? 104 : 62); index++) {
      const pet = (index * 11 + Math.floor(index / 9)) % pets.length
      const date = `2026-${month}-${String(1 + ((index * 7 + Math.floor(index / 5)) % 28)).padStart(2, '0')}`
      const score = (index * 13) % 100
      const type = visitTypes[score < 45 ? 0 : score < 66 ? 1 : score < 85 ? 2 : score < 95 ? 3 : 4]
      await tx.query(`
        INSERT INTO savena.rekam_medis_ambulator
          (id_kunjungan, id_hewan, tanggal_kunjungan, jenis_kunjungan, bb_kg, suhu_c, anamnesa,
           id_diagnosa, terapi_tindakan, paraf_dokter)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'YN')
      `, [`AMB-2026-${month}${String(index + 1).padStart(3, '0')}`, `PET-${pet + 1}`, date, type,
        pets[pet][4], 37.5 + ((index * 17) % 15) / 10, notes[index % notes.length],
        diagnoses[score < 31 ? 0 : score < 56 ? 1 : score < 75 ? 2 : score < 92 ? 3 : 4][0],
        'Catatan tindakan simulasi.'])
    }
  }
  for (const entry of [
    ['PET-1', 'Pemeriksaan karena perubahan pola makan.', '09:15', 'diperiksa'],
    ['PET-2', 'Kunjungan untuk pemeriksaan rutin.', '09:30', 'menunggu'],
    ['PET-3', 'Kontrol terjadwal sudah selesai.', '09:45', 'selesai'],
  ]) {
    await tx.query('INSERT INTO savena.antrian_demo (id_hewan, keluhan, waktu_masuk, status) VALUES ($1,$2,$3,$4)', entry)
  }
}
