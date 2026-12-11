import express from 'express'
import { createApi } from './api.js'

export function createApp(db) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', express.json({ limit: '16kb' }), createApi(db))
  app.use('/api', (error, _req, res, _next) => {
    res.status(error.status === 413 ? 413 : 400).json({ message: 'Permintaan JSON tidak valid.' })
  })
  return app
}
