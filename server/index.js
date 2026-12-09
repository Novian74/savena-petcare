import express from 'express'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { openDatabase } from './db.js'
import { createApi } from './api.js'

const built = process.argv.includes('--built')
const port = Number(process.env.PORT || 5173)
const db = await openDatabase()
const app = express()
const httpServer = createServer(app)
app.disable('x-powered-by')
app.use('/api', express.json({ limit: '16kb' }), createApi(db))
app.use('/api', (error, _req, res, _next) => {
  res.status(error.status === 413 ? 413 : 400).json({ message: 'Permintaan JSON tidak valid.' })
})

let vite
if (built) {
  app.use(express.static(resolve('dist')))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')))
} else {
  const { createServer: createVite } = await import('vite')
  vite = await createVite({ server: { middlewareMode: true, hmr: { server: httpServer } } })
  app.use(vite.middlewares)
}

httpServer.listen(port, '127.0.0.1', () => {
  console.log(`Savena Petcare · http://localhost:${port} · ${process.env.DATABASE_URL ? 'PostgreSQL' : 'PostgreSQL lokal (PGlite)'}`)
})

httpServer.on('error', async (error) => {
  console.error(error.message)
  await vite?.close()
  await db.close()
  process.exitCode = 1
})

async function shutdown() {
  await vite?.close()
  httpServer.close(async () => {
    await db.close()
    process.exitCode = 0
  })
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
