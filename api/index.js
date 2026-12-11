import { createApp } from '../server/app.js'
import { openDatabase } from '../server/db.js'

let connection

async function database() {
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    throw Object.assign(new Error('Portal dokter belum tersedia.'), { status: 503 })
  }
  connection ??= openDatabase().catch((error) => {
    connection = undefined
    throw error
  })
  return connection
}

export default createApp({
  query: async (sql, values) => (await database()).query(sql, values),
  transaction: async (work) => (await database()).transaction(work),
})
