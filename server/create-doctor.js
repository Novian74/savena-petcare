import bcrypt from 'bcryptjs'
import Joi from 'joi'
import { openDatabase } from './db.js'

const accountSchema = Joi.object({
  email: Joi.string().trim().lowercase().max(120).email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(12).max(72).required(),
  doctorId: Joi.string().trim().min(1),
})
const { value: account, error } = accountSchema.validate({
  email: process.env.SAVENA_DOCTOR_EMAIL,
  password: process.env.SAVENA_DOCTOR_PASSWORD,
  doctorId: process.env.SAVENA_DOCTOR_ID || undefined,
})
if (error || Buffer.byteLength(account.password, 'utf8') > 72) {
  throw new Error('Isi SAVENA_DOCTOR_EMAIL dan SAVENA_DOCTOR_PASSWORD yang valid (12–72 byte).')
}

const db = await openDatabase()
try {
  await db.transaction(async (tx) => {
    const { rows: doctors } = await tx.query(`
      SELECT id_pemilik FROM savena.pemilik
      WHERE role = 'Dokter' AND ($1::text IS NULL OR id_pemilik = $1)
    `, [account.doctorId ?? null])
    if (doctors.length !== 1) throw new Error('Pilih satu profil Dokter melalui SAVENA_DOCTOR_ID.')

    const { rows } = await tx.query(`
      INSERT INTO savena.akun_dokter (id_pemilik, email, password_hash)
      VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id_akun
    `, [doctors[0].id_pemilik, account.email, await bcrypt.hash(account.password, 12)])
    if (!rows.length) throw new Error('Profil dokter atau email sudah memiliki akun.')
  })
  console.log('Akun dokter berhasil dibuat.')
} finally {
  await db.close()
}
