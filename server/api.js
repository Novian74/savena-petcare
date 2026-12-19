import { randomBytes, randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { Router } from 'express'
import Joi from 'joi'
import jwt from 'jsonwebtoken'
import { clinic, doctorInitials, hoursSummary, hoursToday } from '../clinic.js'
import { registerBoarding } from './boarding.js'
import { createAmbulatorPdf } from './ambulator.js'
import { askReceptionist } from './chat.js'
import { findActiveService, listServices, registerServices } from './services.js'

const text = (length) => Joi.string().trim().max(length)
const optional = (length) => text(length).allow('').default('')
const id = text(90).required()
const date = Joi.string().pattern(/^[1-9]\d{3}-\d{2}-\d{2}$/).custom((value, helpers) => {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) return helpers.error('string.isoDate')
  return value
})
const patientSchema = Joi.object({
  name: text(80).required(), species: Joi.valid('Kucing', 'Anjing', 'Kelinci', 'Lainnya').required(),
  breed: optional(80), birth: date.allow('').optional(), sex: optional(30), color: text(80).allow(''),
  ownerId: text(90), ownerName: text(100), phone: optional(20), address: optional(250),
  updateOwner: Joi.boolean().valid(true),
}).or('ownerId', 'ownerName').with('updateOwner', ['ownerId', 'ownerName'])
const recordSchema = Joi.object({
  petId: id, date: date.required(), type: text(90).required(),
  weight: Joi.number().greater(0).max(999).precision(2),
  temperature: Joi.number().min(35).max(42).precision(2),
  complaint: text(1000).required(), diagnosisId: text(90), diagnosisText: text(250),
  treatment: text(1000).when('diagnosisId', {
    is: Joi.exist(), then: Joi.required(), otherwise: Joi.allow(''),
  }),
  medication: optional(1000), queueId: Joi.number().integer().positive(),
}).xor('diagnosisId', 'diagnosisText').with('diagnosisId', ['weight', 'temperature'])
const recordUpdateSchema = recordSchema.keys({ queueId: Joi.forbidden() })
const queueTime = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

const petsSQL = `
  SELECT h.id_hewan AS id, h.nama_hewan AS name, h.spesies AS species, h.ras AS breed,
    h.jenis_kelamin AS sex, h.tanggal_lahir_perkiraan::text AS birth, h.warna AS color,
    p.id_pemilik AS "ownerId", p.nama_pemilik AS owner, p.no_hp AS phone, p.alamat AS address
  FROM savena.hewan h JOIN savena.pemilik p ON h.id_pemilik = p.id_pemilik
`
const recordType = `CASE
  WHEN k.id_layanan IS NOT NULL THEN k.jenis_kunjungan
  WHEN k.jenis_kunjungan IN ('Baru', 'Sakit Baru') THEN 'Ambulator Medis'
  WHEN k.jenis_kunjungan = 'Kontrol' THEN 'Kontrol / Booster'
  ELSE k.jenis_kunjungan END`
const recordsSQL = `
  SELECT k.id_kunjungan AS id, k.tanggal_kunjungan::text AS date,
    ${recordType} AS type,
    COALESCE(k.id_layanan = 'kontrol', k.jenis_kunjungan IN ('Kontrol', 'Kontrol / Booster')) AS "followUp",
    k.id_hewan AS "petId", h.nama_hewan AS pet, h.spesies AS species, h.ras AS breed,
    p.nama_pemilik AS owner, p.no_hp AS phone, k.bb_kg::float AS weight, k.suhu_c::float AS temperature,
    k.anamnesa AS complaint, k.id_diagnosa AS "diagnosisId",
    k.diagnosa_catatan AS "diagnosisText", k.id_transaksi IS NULL AS "canRemove",
    COALESCE(k.diagnosa_catatan, d.nama_baku) AS diagnosis,
    d.kategori AS category, k.terapi_tindakan AS treatment, k.terapi_obat AS medication,
    CASE k.paraf_dokter WHEN 'YN' THEN 'drh. Yuriska N.' ELSE k.paraf_dokter END AS doctor,
    k.paraf_dokter AS signature
  FROM savena.rekam_medis_ambulator k
  JOIN savena.hewan h ON h.id_hewan = k.id_hewan
  JOIN savena.pemilik p ON p.id_pemilik = h.id_pemilik
  LEFT JOIN savena.ref_diagnosa d ON d.id_diagnosa = k.id_diagnosa
`
const queueSQL = `
  SELECT a.id, a.id_hewan AS "petId", a.keluhan AS complaint, a.waktu_masuk AS time,
    a.status, a.id_kunjungan AS "recordId", h.nama_hewan AS pet, h.spesies AS species,
    h.ras AS breed, p.nama_pemilik AS owner
  FROM savena.antrian_demo a JOIN savena.hewan h ON h.id_hewan = a.id_hewan
  JOIN savena.pemilik p ON p.id_pemilik = h.id_pemilik
`

function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}

function validate(schema) {
  return (req, _res, next) => {
    const { value, error } = schema.validate(req.body)
    if (error) return next(httpError(400, 'Periksa kembali isian formulir.'))
    req.input = value
    next()
  }
}

async function requireActiveService(tx, name) {
  const service = await findActiveService(tx, name)
  if (!service) throw httpError(400, 'Pilih layanan yang masih aktif di Pengaturan.')
  return service
}

function chatReply(message) {
  const normalized = message.toLowerCase()
  if (/gejala|sakit|demam|muntah|diare|dosis|obat|racun|sesak|darurat|diagnos|kejang|darah|lemas|resep|luka|konsultasi/.test(normalized)) {
    return {
      kind: 'doctor',
      message: 'Untuk keluhan kesehatan atau pertanyaan obat, hubungi dokter hewan agar hewan peliharaan bisa diperiksa. Jika membutuhkan penanganan segera, hubungi klinik hewan terdekat.',
    }
  }
  if (/grooming|tarif|harga|biaya/.test(normalized)) {
    return {
      message: `Untuk tarif dan ketersediaan grooming atau layanan lainnya, telepon Savena Petcare di ${clinic.phone}.`,
      kind: 'contact',
    }
  }
  if (/lokasi|alamat|gedangan|jalan|peta/.test(normalized)) {
    return { message: `Alamat Savena Petcare di ${clinic.address}. Buka bagian Lokasi untuk melihat pin Google Maps.`, kind: 'map' }
  }
  if (/kontak|telepon|telp|nomor|whatsapp|booking|reservasi|jadwal.*dokter/.test(normalized)) {
    return { message: `Hubungi Savena Petcare di ${clinic.phone} untuk memastikan jadwal praktik dokter atau membuat janji.`, kind: 'contact' }
  }
  if (/jadwal|jam|buka|tutup/.test(normalized)) {
    return { message: `Jam buka Savena Petcare hari ini pukul ${hoursToday()}. Jadwal mingguannya: ${hoursSummary}.` }
  }
  if (/vaksin|layanan|hotel|penitipan|periksa|petshop|pakan|perlengkapan/.test(normalized)) {
    return { message: 'Savena Petcare menyediakan pemeriksaan kesehatan hewan, grooming, penitipan, serta pakan dan perlengkapan hewan peliharaan. Lihat bagian Layanan & Fasilitas untuk informasi selengkapnya.' }
  }
  return { message: 'Saya bisa membantu mencari informasi jam buka, lokasi, layanan, dan kontak Savena Petcare. Pilih pertanyaan cepat atau ketik pertanyaanmu.' }
}

export function createApi(db) {
  const api = Router()
  const tokenSecret = process.env.JWT_SECRET || randomBytes(48).toString('hex')
  api.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })

  api.get('/health', async (_req, res) => {
    await db.query('SELECT 1')
    res.json({ status: 'ok', database: 'PostgreSQL' })
  })
  api.post('/chat', validate(Joi.object({ message: text(500).required() })), async (req, res) => {
    res.json(await askReceptionist(req.input.message, chatReply))
  })

  const loginSchema = Joi.object({
    email: text(120).email({ tlds: { allow: false } }).lowercase().required(),
    password: text(100).required(),
  })
  api.post('/login', validate(loginSchema), async (req, res) => {
    const { rows: [account] } = await db.query(`
      SELECT a.id_akun::text AS id, a.email, a.password_hash, p.nama_pemilik AS name, a.role
      FROM savena.akun_dokter a JOIN savena.pemilik p USING (id_pemilik)
      WHERE lower(a.email) = $1
    `, [req.input.email])
    if (!account || !(await bcrypt.compare(req.input.password, account.password_hash))) {
      throw httpError(401, 'Email atau kata sandi keliru.')
    }
    const { id, email, name, role } = account
    const user = { id, email, name, role }
    res.json({ user, token: jwt.sign(user, tokenSecret, { expiresIn: '8h', audience: 'savena-portal' }) })
  })

  api.use((req, _res, next) => {
    try {
      const token = /^Bearer (\S+)$/.exec(req.get('Authorization') || '')?.[1]
      req.doctor = jwt.verify(token, tokenSecret, { algorithms: ['HS256'], audience: 'savena-portal' })
      if (req.doctor.role !== 'Dokter') return next(httpError(403, 'Akses khusus dokter.'))
    } catch {
      return next(httpError(401, 'Silakan masuk ke portal dokter.'))
    }
    next()
  })

  registerBoarding(api, db, { date, validate, httpError })
  registerServices(api, db, { validate, httpError })

  api.get('/clinic', async (_req, res) => {
    const [pets, owners, records, queue, diagnoses, services] = await Promise.all([
      db.query(`${petsSQL} ORDER BY h.nama_hewan`),
      db.query(`SELECT id_pemilik AS id, nama_pemilik AS name FROM savena.pemilik
        WHERE role IN ('Klien', 'Pemilik') ORDER BY name, id_pemilik`),
      db.query(`${recordsSQL} ORDER BY k.tanggal_kunjungan DESC, k.id_kunjungan DESC`),
      db.query(`${queueSQL} ORDER BY a.id`),
      db.query('SELECT id_diagnosa AS id, nama_baku AS name FROM savena.ref_diagnosa ORDER BY name'),
      listServices(db),
    ])
    res.json({
      pets: pets.rows, owners: owners.rows, records: records.rows, queue: queue.rows,
      diagnoses: diagnoses.rows, services,
      reportPath: process.env.SAVENA_LOOKER_REPORT_PATH,
    })
  })

  api.get('/patients/:id/ambulator.pdf', async (req, res) => {
    const { rows: [pet] } = await db.query(`${petsSQL} WHERE h.id_hewan = $1`, [req.params.id])
    if (!pet) throw httpError(404, 'Pasien tidak ditemukan.')
    const { rows: visits } = await db.query(`${recordsSQL}
      WHERE k.id_hewan = $1 ORDER BY k.tanggal_kunjungan DESC, k.id_kunjungan DESC`, [pet.id])
    const file = await createAmbulatorPdf(pet, visits)
    res.attachment(`savena-ambulator-${pet.id}.pdf`).send(file)
  })

  async function savePatient(input, patientId, editing = false) {
    if ((input.updateOwner && !editing) || (input.ownerId && input.ownerName && !input.updateOwner)) {
      throw httpError(400, 'Pilih cara menyimpan data pemilik.')
    }
    return db.transaction(async (tx) => {
      const ownerId = input.ownerId || `OWN-${randomUUID()}`
      if (input.ownerId) {
        const { rows } = await tx.query("SELECT 1 FROM savena.pemilik WHERE id_pemilik = $1 AND role IN ('Klien', 'Pemilik')", [ownerId])
        if (!rows.length) throw httpError(400, 'Pemilik tidak ditemukan.')
        if (input.updateOwner) {
          const { rows: [current] } = await tx.query(
            'SELECT id_pemilik FROM savena.hewan WHERE id_hewan = $1 FOR UPDATE', [patientId],
          )
          if (!current || current.id_pemilik !== ownerId) throw httpError(409, 'Hubungan pemilik berubah. Muat ulang data pasien.')
          await tx.query(`
            UPDATE savena.pemilik SET nama_pemilik = $2, no_hp = $3, alamat = $4
            WHERE id_pemilik = $1
          `, [ownerId, input.ownerName, input.phone || null, input.address || null])
        }
      } else {
        await tx.query(`
          INSERT INTO savena.pemilik (id_pemilik, nama_pemilik, no_hp, alamat, role) VALUES ($1,$2,$3,$4,'Klien')
        `, [ownerId, input.ownerName, input.phone || null, input.address || null])
      }
      const values = [patientId, ownerId, input.name, input.species, input.breed || null,
        input.birth || null, input.sex || null, input.color ?? null]
      const statement = editing ? `
        UPDATE savena.hewan
        SET id_pemilik = $2, nama_hewan = $3, spesies = $4, ras = $5, tanggal_lahir_perkiraan = $6,
          jenis_kelamin = $7, warna = CASE WHEN $8::text IS NULL THEN warna ELSE NULLIF($8,'') END
        WHERE id_hewan = $1 RETURNING id_hewan AS id
      ` : `
        INSERT INTO savena.hewan (id_hewan, id_pemilik, nama_hewan, spesies, ras, tanggal_lahir_perkiraan, jenis_kelamin, warna)
        VALUES ($1,$2,$3,$4,$5,$6,$7,NULLIF($8,'')) RETURNING id_hewan AS id
      `
      const { rows: [saved] } = await tx.query(statement, values)
      if (!saved) throw httpError(404, 'Pasien tidak ditemukan.')
      if (editing) return saved
      const { rows: [patient] } = await tx.query(`${petsSQL} WHERE h.id_hewan = $1`, [saved.id])
      return patient
    })
  }

  api.post('/patients', validate(patientSchema), async (req, res) => {
    res.status(201).json(await savePatient(req.input, `PET-${randomUUID().slice(0, 8).toUpperCase()}`))
  })
  api.put('/patients/:id', validate(patientSchema), async (req, res) => {
    res.json(await savePatient(req.input, req.params.id, true))
  })

  api.delete('/patients/:id', async (req, res) => {
    try {
      const { rows: [patient] } = await db.query(
        'DELETE FROM savena.hewan WHERE id_hewan = $1 RETURNING id_hewan AS id', [req.params.id],
      )
      if (!patient) throw httpError(404, 'Pasien tidak ditemukan.')
      res.json(patient)
    } catch (error) {
      if (error.code === '23503') throw httpError(409, 'Pasien sudah terhubung ke riwayat klinik dan tidak bisa dihapus.')
      throw error
    }
  })

  api.post('/records', validate(recordSchema), async (req, res) => {
    const item = req.input
    const recordId = `AMB-${item.date.slice(0, 4)}-${Date.now().toString(36)}${randomUUID().slice(0, 4)}`.toUpperCase()
    await db.transaction(async (tx) => {
      const service = await requireActiveService(tx, item.type)
      if (item.queueId) {
        const { rows } = await tx.query(`
          SELECT 1 FROM savena.antrian_demo WHERE id = $1 AND id_hewan = $2 AND status = 'diperiksa' FOR UPDATE
        `, [item.queueId, item.petId])
        if (!rows.length) throw httpError(409, 'Pasien ini sudah keluar dari pemeriksaan aktif.')
      }
      await tx.query(`
        INSERT INTO savena.rekam_medis_ambulator
          (id_kunjungan, id_hewan, tanggal_kunjungan, jenis_kunjungan, bb_kg, suhu_c, anamnesa,
           id_diagnosa, diagnosa_catatan, terapi_tindakan, terapi_obat, paraf_dokter, id_layanan)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      `, [recordId, item.petId, item.date, service.name, item.weight ?? null,
        item.temperature ?? null, item.complaint, item.diagnosisId ?? null,
        item.diagnosisText ?? null, item.treatment || null, item.medication || null,
        doctorInitials(req.doctor.name), service.id])
      if (item.queueId) {
        await tx.query("UPDATE savena.antrian_demo SET status = 'selesai', id_kunjungan = $1 WHERE id = $2",
          [recordId, item.queueId])
      }
    })
    res.status(201).json({ id: recordId })
  })

  api.put('/records/:id', validate(recordUpdateSchema), async (req, res) => {
    const item = req.input
    const recordId = req.params.id
    await db.transaction(async (tx) => {
      const { rows: [current] } = await tx.query(`
        SELECT ${recordType} AS type, k.jenis_kunjungan AS name, k.id_layanan AS id
        FROM savena.rekam_medis_ambulator k WHERE k.id_kunjungan = $1 AND k.id_hewan = $2 FOR UPDATE
      `, [recordId, item.petId])
      if (!current) throw httpError(404, 'Kunjungan tidak ditemukan.')
      const service = item.type === current.type ? current : await requireActiveService(tx, item.type)
      await tx.query(`
        UPDATE savena.rekam_medis_ambulator
        SET tanggal_kunjungan = $3, jenis_kunjungan = $4, bb_kg = $5, suhu_c = $6, anamnesa = $7,
          id_diagnosa = $8, diagnosa_catatan = $9, terapi_tindakan = $10, terapi_obat = $11, id_layanan = $12
        WHERE id_kunjungan = $1 AND id_hewan = $2
      `, [recordId, item.petId, item.date, service.name, item.weight ?? null, item.temperature ?? null,
        item.complaint, item.diagnosisId ?? null, item.diagnosisText ?? null, item.treatment || null,
        item.medication || null, service.id])
    })
    res.json({ id: recordId })
  })

  api.delete('/records/:id', async (req, res) => {
    try {
      const { rows: [visit] } = await db.query(`
        DELETE FROM savena.rekam_medis_ambulator
        WHERE id_kunjungan = $1 AND id_transaksi IS NULL
        RETURNING id_kunjungan AS id
      `, [req.params.id])
      if (!visit) throw httpError(409, 'Kunjungan tidak ditemukan atau terhubung ke transaksi.')
      res.json(visit)
    } catch (error) {
      if (error.code === '23503') throw httpError(409, 'Kunjungan terhubung ke data klinik lain dan tidak bisa dihapus.')
      throw error
    }
  })

  api.post('/queue', validate(Joi.object({ petId: id, complaint: text(500).required() })), async (req, res) => {
    const { rows: [entry] } = await db.query(`
      INSERT INTO savena.antrian_demo (id_hewan, keluhan, waktu_masuk, status)
      VALUES ($1,$2,$3,'menunggu') RETURNING id
    `, [req.input.petId, req.input.complaint, queueTime.format(new Date()).replace('.', ':')])
    res.status(201).json(entry)
  })

  api.post('/queue/call', validate(Joi.object({ id: Joi.number().integer().positive() })), async (req, res) => {
    const { rows: [entry] } = await db.query(`
      UPDATE savena.antrian_demo SET status = 'diperiksa'
      WHERE id = (
        SELECT id FROM savena.antrian_demo WHERE status = 'menunggu'
        AND ($1::int IS NULL OR id = $1) ORDER BY id LIMIT 1
      ) AND status = 'menunggu' AND NOT EXISTS (
        SELECT 1 FROM savena.antrian_demo WHERE status = 'diperiksa'
      ) RETURNING id
    `, [req.input.id ?? null])
    if (!entry) throw httpError(409, 'Selesaikan pemeriksaan aktif atau tambahkan pasien ke antrean.')
    res.json(entry)
  })

  api.use((_req, _res, next) => next(httpError(404, 'Endpoint tidak ditemukan.')))
  api.use((error, _req, res, _next) => {
    if (error.code === '23503') return res.status(400).json({ message: 'Pasien atau diagnosis tidak ditemukan.' })
    if (error.code === '23505') return res.status(409).json({ message: 'Pasien sudah mengantre atau masih ada pemeriksaan aktif.' })
    if (error.status === 503) return res.status(503).json({ message: 'Portal dokter belum tersedia.' })
    const status = error.status >= 400 && error.status < 500 ? error.status : 500
    if (status === 500) console.error(error)
    res.status(status).json({ message: status === 500 ? 'Terjadi kesalahan pada server.' : error.message })
  })
  return api
}
