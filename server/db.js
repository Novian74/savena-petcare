import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { seedDemo, updateDemoOwnerPhones } from './seed.js'
import { seedBoarding } from './boarding.js'

export async function openDatabase() {
  const directory = resolve(process.env.SAVENA_DATA_DIR || '.demo/postgres')
  let database
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 15000,
      enableChannelBinding: true,
    })
    pool.on('error', (error) => console.error('Koneksi PostgreSQL terputus:', error.code || error.message))
    database = {
      query: (sql, values) => pool.query(sql, values),
      async transaction(work) {
        const client = await pool.connect()
        try {
          await client.query('BEGIN')
          const result = await work({
            query: (sql, values) => client.query(sql, values),
            exec: (sql) => client.query(sql),
          })
          await client.query('COMMIT')
          return result
        } catch (error) {
          await client.query('ROLLBACK')
          throw error
        } finally {
          client.release()
        }
      },
      close: () => pool.end(),
    }
  } else {
    await mkdir(directory, { recursive: true })
    const postgres = await PGlite.create(directory)
    database = {
      query: (sql, values) => postgres.query(sql, values),
      transaction: (work) => postgres.transaction(work),
      close: () => postgres.close(),
    }
  }

  try {
    if (process.env.DATABASE_URL) {
      const { rows: [state] } = await database.query(`
        SELECT count(*)::int AS tables FROM information_schema.tables
        WHERE table_schema = 'savena' AND table_name IN (
          'pemilik', 'hewan', 'akun_dokter', 'ref_diagnosa', 'rekam_medis_ambulator',
          'antrian_demo', 'ref_kandang', 'persetujuan_penitipan', 'sanitasi_kandang',
          'konfigurasi_klinik'
        )
      `)
      if (state.tables !== 10) throw new Error('Skema Savena di PostgreSQL belum lengkap.')
      return database
    }

    const seedFixtures = process.env.SAVENA_SEED_FIXTURES === '1'
    await database.transaction(async (tx) => {
      const { rows: [state] } = await tx.query(`
        SELECT to_regnamespace('savena') AS schema, to_regclass('savena.antrian_demo') AS queue,
          to_regclass('savena.sanitasi_kandang') AS sanitation,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'savena' AND table_name = 'rekam_medis_ambulator'
              AND column_name = 'diagnosa_catatan'
          ) AS has_diagnosis_note
      `)
      if (state.queue) {
        if (!state.has_diagnosis_note) {
          await tx.exec(`
            ALTER TABLE savena.rekam_medis_ambulator
              ADD COLUMN IF NOT EXISTS diagnosa_catatan text,
              ALTER COLUMN bb_kg DROP NOT NULL,
              ALTER COLUMN suhu_c DROP NOT NULL
          `)
        }
        if (seedFixtures) await updateDemoOwnerPhones(tx)
      } else {
        if (!state.schema) {
          const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')
          await tx.exec(schema.replace(/^BEGIN;\s*/m, '').replace(/^COMMIT;\s*$/m, ''))
        }
        await tx.exec(await readFile(new URL('../db/queue.sql', import.meta.url), 'utf8'))
        if (!state.schema && seedFixtures) await seedDemo(tx)
      }
      if (!state.sanitation) {
        await tx.exec(await readFile(new URL('../db/boarding.sql', import.meta.url), 'utf8'))
        if (seedFixtures) await seedBoarding(tx)
      }
    })
  } catch (error) {
    await database.close()
    throw error
  }
  return database
}
