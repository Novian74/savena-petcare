import { randomUUID } from 'node:crypto'
import Joi from 'joi'
import { boardingDays, boardingRates, clinicDate } from '../clinic.js'
import { createBoardingConsent } from './boarding-consent.js'

const room = 'Ruang Titip Sehat'
const cageCode = (number) => `K-${String(number).padStart(2, '0')}`
const today = () => clinicDate.format(new Date())
const key = Joi.string().trim().max(90).required()
const preventive = Joi.valid('Sudah', 'Belum').required()
const dailyRate = Joi.number().integer().min(0).max(999_999_999).required()

export async function seedBoarding(tx) {
  const { rows: [existing] } = await tx.query(
    'SELECT 1 FROM savena.ref_kandang WHERE ruangan = $1 LIMIT 1', [room],
  )
  if (existing) return

  const { rows: cages } = await tx.query(`
    INSERT INTO savena.ref_kandang (nomor_kandang, ruangan)
    SELECT 'K-' || lpad(n::text, 2, '0'), $1 FROM generate_series(1, 15) AS series(n)
    ON CONFLICT DO NOTHING RETURNING nomor_kandang AS id
  `, [room])
  if (cages.length !== 15) return

  const { rows: pets } = await tx.query(`
    SELECT id_hewan AS id FROM savena.hewan
    WHERE id_hewan = ANY($1::text[])
    ORDER BY array_position($1::text[], id_hewan)
  `, [['PET-7', 'PET-5', 'PET-4', 'PET-1', 'PET-3', 'PET-9', 'PET-2',
    'PET-8', 'PET-10', 'PET-12', 'PET-13', 'PET-14', 'PET-15']])
  const date = today()
  for (const [index, pet] of pets.entries()) {
    const daysOut = index === 4 ? 0 : 1 + index % 5
    await tx.query(`
      INSERT INTO savena.persetujuan_penitipan
        (id_penitipan, id_hewan, nomor_kandang, tanggal_masuk, tgl_keluar_rencana,
         durasi_hari, status_vaksin, status_cacing, opsi_pakan, biaya_pakan_harian, status_pengambilan)
      VALUES ($1,$2,$3,$4::date - 2,$4::date + $5::int,2 + $5::int,$6,'Sudah','sendiri',0,'Menginap')
    `, [`INAP-AWAL-${index + 1}`, pet.id, cageCode(index + 1), date, daysOut, index === 4 ? 'Belum' : 'Sudah'])
  }
  if (pets.length) {
    await tx.query(`
      INSERT INTO savena.persetujuan_penitipan
        (id_penitipan, id_hewan, nomor_kandang, tanggal_masuk, tgl_keluar_rencana, tgl_keluar_aktual,
         durasi_hari, durasi_aktual, status_vaksin, status_cacing, opsi_pakan, biaya_pakan_harian, status_pengambilan)
      VALUES ('INAP-AWAL-SELESAI',$1,'K-01',$2::date - 7,$2::date - 5,$2::date - 5,
              2,2,'Sudah','Sudah','sendiri',0,'Selesai')
    `, [pets[0].id, date])
  }
  await tx.query(`
    INSERT INTO savena.sanitasi_kandang (nomor_kandang, petugas, catatan)
    VALUES ('K-14','Tim Savena','Kandang selesai dibersihkan.')
  `)
}

async function readRates(db) {
  const { rows } = await db.query(`
    SELECT kunci, nilai::int FROM savena.konfigurasi_klinik
    WHERE kunci IN ('tarif_titip_harian', 'biaya_pakan_klinik_harian')
      AND nilai ~ '^[0-9]{1,9}$'
  `)
  const rates = Object.fromEntries(rows.map(({ kunci, nilai }) => [kunci, nilai]))
  return {
    room: rates.tarif_titip_harian ?? boardingRates.room,
    clinicFood: rates.biaya_pakan_klinik_harian ?? boardingRates.clinicFood,
  }
}

export function registerBoarding(api, db, { date, validate, httpError }) {
  const checkIn = Joi.object({
    petId: key, cageId: key, start: date.required(), plannedEnd: date.required(),
    vaccine: preventive, deworming: preventive, food: Joi.valid('sendiri', 'klinik').required(),
    weight: Joi.number().min(0.01).max(999).precision(2).allow(''),
    condition: Joi.string().trim().max(500).allow(''),
    accepted: Joi.boolean().valid(true).required(),
  })

  api.get('/boarding', async (_req, res) => {
    const [cages, stays, sanitation, rates] = await Promise.all([
      db.query(`
        SELECT nomor_kandang AS id FROM savena.ref_kandang
        WHERE ruangan IN ($1, 'Penitipan') AND aktif ORDER BY length(nomor_kandang), nomor_kandang
      `, [room]),
      db.query(`
        SELECT t.id_penitipan AS id, t.id_hewan AS "petId", h.nama_hewan AS pet,
          h.spesies AS species, p.nama_pemilik AS owner, t.nomor_kandang AS "cageId",
          t.tanggal_masuk::text AS start, t.tgl_keluar_rencana::text AS "plannedEnd",
          t.tgl_keluar_aktual::text AS "actualEnd", t.durasi_hari AS days,
          t.status_vaksin AS vaccine, t.status_cacing AS deworming,
          t.data_persetujuan IS NOT NULL AS "hasConsent",
          t.bb_kg::float AS weight, t.kondisi_hewan AS condition,
          CASE lower(t.opsi_pakan) WHEN 'klinik' THEN 'klinik' WHEN 'bawa sendiri' THEN 'sendiri'
            ELSE t.opsi_pakan END AS food,
          t.biaya_pakan_harian::float AS "foodRate", t.tarif_kandang_harian::float AS "roomRate"
        FROM savena.persetujuan_penitipan t JOIN savena.ref_kandang k USING (nomor_kandang)
        JOIN savena.hewan h USING (id_hewan) JOIN savena.pemilik p USING (id_pemilik)
        WHERE k.ruangan IN ($1, 'Penitipan')
        ORDER BY t.tgl_keluar_aktual DESC NULLS FIRST, t.tgl_keluar_rencana, t.id_penitipan
      `, [room]),
      db.query(`
        SELECT s.id::text, s.nomor_kandang AS "cageId", s.waktu AS time, s.petugas AS doctor, s.catatan AS note
        FROM savena.sanitasi_kandang s JOIN savena.ref_kandang k USING (nomor_kandang)
        WHERE k.ruangan IN ($1, 'Penitipan') ORDER BY s.waktu DESC, s.id DESC
      `, [room]),
      readRates(db),
    ])
    res.json({ cages: cages.rows, stays: stays.rows, sanitation: sanitation.rows, today: today(), rates })
  })

  api.get('/boarding/settings', async (_req, res) => {
    res.json(await readRates(db))
  })

  api.put('/boarding/settings', validate(Joi.object({ room: dailyRate, clinicFood: dailyRate })), async (req, res) => {
    const rates = req.input
    await db.query(`
      INSERT INTO savena.konfigurasi_klinik (kunci, nilai)
      VALUES ('tarif_titip_harian', $1), ('biaya_pakan_klinik_harian', $2)
      ON CONFLICT (kunci) DO UPDATE SET nilai = EXCLUDED.nilai
    `, [String(rates.room), String(rates.clinicFood)])
    res.json(rates)
  })

  api.get('/boarding/stays/:id/consent.pdf', async (req, res) => {
    const { rows: [stay] } = await db.query(`
      SELECT t.nomor_kandang AS "cageId", t.tanggal_masuk::text AS start,
        t.tgl_keluar_rencana::text AS "plannedEnd", t.status_vaksin AS vaccine,
        t.status_cacing AS deworming, t.bb_kg::float AS weight, t.kondisi_hewan AS condition,
        t.data_persetujuan AS "consentProfile"
      FROM savena.persetujuan_penitipan t JOIN savena.ref_kandang k USING (nomor_kandang)
      WHERE t.id_penitipan = $1 AND k.ruangan IN ($2, 'Penitipan') AND t.data_persetujuan IS NOT NULL
    `, [req.params.id, room])
    if (!stay) throw httpError(404, 'Formulir persetujuan penitipan tidak ditemukan.')
    const file = await createBoardingConsent(stay)
    res.attachment('savena-persetujuan-penitipan.pdf').send(file)
  })

  api.post('/boarding/stays', validate(checkIn), async (req, res) => {
    const { petId, cageId, start, plannedEnd, vaccine, deworming, food, weight, condition } = req.input
    if (start > today() || plannedEnd < start) throw httpError(400, 'Periksa tanggal masuk dan rencana keluar.')
    const stayId = `INAP-${randomUUID()}`
    await db.transaction(async (tx) => {
      await tx.exec('LOCK TABLE savena.ref_kandang IN SHARE ROW EXCLUSIVE MODE')
      const { rows: [cage] } = await tx.query(`
        SELECT 1 FROM savena.ref_kandang WHERE nomor_kandang = $1 AND ruangan IN ($2, 'Penitipan') AND aktif
      `, [cageId, room])
      if (!cage) throw httpError(409, 'Kandang tidak tersedia.')
      const { rows: [occupied] } = await tx.query(`
        SELECT nomor_kandang FROM savena.persetujuan_penitipan
        WHERE tgl_keluar_aktual IS NULL AND (nomor_kandang = $1 OR id_hewan = $2)
        ORDER BY (nomor_kandang = $1) DESC LIMIT 1
      `, [cageId, petId])
      if (occupied) {
        throw httpError(409, occupied.nomor_kandang === cageId ? 'Kandang ini sudah terisi.' : 'Hewan ini masih dalam penitipan.')
      }
      const rates = await readRates(tx)
      const foodRate = food === 'klinik' ? rates.clinicFood : 0
      const { rows: [stay] } = await tx.query(`
        INSERT INTO savena.persetujuan_penitipan
          (id_penitipan, id_hewan, nomor_kandang, tanggal_masuk, tgl_keluar_rencana,
           durasi_hari, status_vaksin, status_cacing, opsi_pakan, biaya_pakan_harian,
           bb_kg, kondisi_hewan, tarif_kandang_harian, status_pengambilan, data_persetujuan)
        SELECT $1,h.id_hewan,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'Menginap',
          jsonb_build_object('pet', h.nama_hewan, 'species', h.spesies, 'breed', h.ras,
            'sex', h.jenis_kelamin, 'birth', h.tanggal_lahir_perkiraan, 'owner', p.nama_pemilik,
            'address', p.alamat, 'phone', p.no_hp)
        FROM savena.hewan h JOIN savena.pemilik p USING (id_pemilik)
        WHERE h.id_hewan = $2 RETURNING id_penitipan
      `, [stayId, petId, cageId, start, plannedEnd, boardingDays(start, plannedEnd),
        vaccine, deworming, food, foodRate, weight || null, condition || null, rates.room])
      if (!stay) throw httpError(404, 'Pasien tidak ditemukan.')
    })
    res.status(201).json({ id: stayId })
  })

  api.post('/boarding/stays/:id/checkout', async (req, res) => {
    const { rows: [stay] } = await db.query(`
      UPDATE savena.persetujuan_penitipan t
      SET tgl_keluar_aktual = $1, durasi_aktual = $1::date - t.tanggal_masuk, status_pengambilan = 'Selesai'
      FROM savena.ref_kandang k
      WHERE t.nomor_kandang = k.nomor_kandang AND k.ruangan IN ($2, 'Penitipan') AND t.id_penitipan = $3
        AND t.tgl_keluar_aktual IS NULL AND t.tanggal_masuk <= $1
      RETURNING t.id_penitipan AS id
    `, [today(), room, req.params.id])
    if (!stay) throw httpError(409, 'Penitipan ini tidak bisa di-check-out.')
    res.json(stay)
  })

  api.post('/boarding/cages', validate(Joi.object({ action: Joi.valid('add', 'remove').required() })), async (req, res) => {
    const cageId = await db.transaction(async (tx) => {
      await tx.exec('LOCK TABLE savena.ref_kandang IN SHARE ROW EXCLUSIVE MODE')
      const { rows } = await tx.query(`
        SELECT nomor_kandang AS id, ruangan, aktif,
          EXISTS (
            SELECT 1 FROM savena.persetujuan_penitipan t
            WHERE t.nomor_kandang = k.nomor_kandang AND t.tgl_keluar_aktual IS NULL
          ) AS occupied
        FROM savena.ref_kandang k ORDER BY length(nomor_kandang), nomor_kandang
      `)
      const boarding = rows.filter((cage) => cage.ruangan === room || cage.ruangan === 'Penitipan')
      if (req.input.action === 'remove') {
        const enabled = boarding.filter((cage) => cage.aktif)
        const last = enabled.at(-1)
        if (enabled.length < 2 || last.occupied) throw httpError(409, 'Kandang terakhir harus kosong untuk dikurangi.')
        await tx.query('UPDATE savena.ref_kandang SET aktif = false WHERE nomor_kandang = $1', [last.id])
        return last.id
      }
      const inactive = boarding.find((cage) => !cage.aktif)
      if (inactive) {
        await tx.query('UPDATE savena.ref_kandang SET aktif = true WHERE nomor_kandang = $1', [inactive.id])
        return inactive.id
      }
      const prefix = boarding[0]?.id.startsWith('K-') ? 'K-' : 'TS-'
      const numbers = rows
        .filter(({ id }) => id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length)))
        .map(({ id }) => Number(id.slice(prefix.length)))
      const next = prefix + String(Math.max(0, ...numbers) + 1).padStart(2, '0')
      await tx.query('INSERT INTO savena.ref_kandang (nomor_kandang, ruangan) VALUES ($1,$2)', [next, room])
      return next
    })
    res.json({ id: cageId })
  })

  api.post('/boarding/sanitation', validate(Joi.object({
    cageId: key, note: Joi.string().trim().max(500).allow('').default(''),
  })), async (req, res) => {
    const { rows: [entry] } = await db.query(`
      INSERT INTO savena.sanitasi_kandang (nomor_kandang, petugas, catatan)
      SELECT nomor_kandang, $2, $3 FROM savena.ref_kandang
      WHERE nomor_kandang = $1 AND ruangan IN ($4, 'Penitipan') AND aktif RETURNING id::text
    `, [req.input.cageId, req.doctor.name, req.input.note || null, room])
    if (!entry) throw httpError(404, 'Kandang tidak ditemukan.')
    res.status(201).json(entry)
  })
}
