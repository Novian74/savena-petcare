import { randomUUID } from 'node:crypto'
import Joi from 'joi'

const optional = (length) => Joi.string().trim().max(length).allow('').default('')
const serviceSchema = Joi.object({
  name: Joi.string().trim().max(90).required(),
  category: optional(60),
  price: Joi.number().integer().min(0).max(999_999_999).allow(''),
  unit: optional(40),
  note: optional(500),
})

const serviceColumns = 'id_layanan AS id, nama AS name, kategori AS category, harga AS price, satuan AS unit, keterangan AS note'

export async function listServices(db) {
  const { rows } = await db.query(`
    SELECT ${serviceColumns} FROM savena.layanan_klinik WHERE aktif ORDER BY lower(nama), id_layanan
  `)
  return rows
}

export async function findActiveService(db, name) {
  const { rows: [service] } = await db.query(`
    SELECT id_layanan AS id, nama AS name FROM savena.layanan_klinik
    WHERE lower(nama) = lower($1) AND aktif FOR SHARE
  `, [name])
  return service
}

export function registerServices(api, db, { validate, httpError }) {
  api.get('/services', async (_req, res) => res.json(await listServices(db)))

  async function saveService(input, id, editing) {
    const { name, category, price, unit, note } = input
    if (id === 'penitipan' && ((price != null && price !== '') || unit)) {
      throw httpError(400, 'Atur tarif kandang dan pakan di Pengaturan Penitipan.')
    }
    const query = editing ? `
      UPDATE savena.layanan_klinik
      SET nama = $2, kategori = $3, harga = $4, satuan = $5, keterangan = $6
      WHERE id_layanan = $1 AND aktif RETURNING ${serviceColumns}
    ` : `
      INSERT INTO savena.layanan_klinik (id_layanan, nama, kategori, harga, satuan, keterangan)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${serviceColumns}
    `
    try {
      const { rows: [service] } = await db.query(query, [
        id, name, category || null, price === '' || price == null ? null : price, unit || null, note || null,
      ])
      if (!service) throw httpError(404, 'Layanan tidak ditemukan.')
      return service
    } catch (error) {
      if (error.code === '23505') throw httpError(409, 'Nama layanan sudah digunakan.')
      throw error
    }
  }

  api.post('/services', validate(serviceSchema), async (req, res) => {
    res.status(201).json(await saveService(req.input, randomUUID(), false))
  })

  api.put('/services/:id', validate(serviceSchema), async (req, res) => {
    res.json(await saveService(req.input, req.params.id, true))
  })

  api.delete('/services/:id', async (req, res) => {
    const { rows: [service] } = await db.query(`
      UPDATE savena.layanan_klinik SET aktif = false WHERE id_layanan = $1 AND aktif
      RETURNING id_layanan AS id
    `, [req.params.id])
    if (!service) throw httpError(404, 'Layanan tidak ditemukan.')
    res.json(service)
  })
}
