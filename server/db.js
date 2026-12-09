import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { seedDemo, updateDemoOwnerPhones } from './seed.js'

export async function openDatabase() {
  const directory = resolve(process.env.SAVENA_DATA_DIR || '.demo/postgres')
  let database
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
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
    await database.transaction(async (tx) => {
      if (process.env.DATABASE_URL) await tx.query('SELECT pg_advisory_xact_lock(624261)')
      const { rows: [state] } = await tx.query(`
        SELECT to_regnamespace('savena') AS schema, to_regclass('savena.antrian_demo') AS queue
      `)
      if (state.queue) {
        await updateDemoOwnerPhones(tx)
        return
      }
      if (state.schema) throw new Error('Pilih database demo kosong. Skema savena sudah ada di database ini.')
      const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')
      await tx.exec(schema.replace(/^BEGIN;\s*/m, '').replace(/^COMMIT;\s*$/m, ''))
      await tx.exec(await readFile(new URL('../db/queue.sql', import.meta.url), 'utf8'))
      await seedDemo(tx)
    })
  } catch (error) {
    await database.close()
    throw error
  }
  return database
}
