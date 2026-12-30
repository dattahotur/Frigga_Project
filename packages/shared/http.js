import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
export const env = process.env
export const key = z.string().min(32).parse(env.INTERNAL_KEY)
export const auth = env.AUTH_URL || 'http://127.0.0.1:4001',
  subs = env.SUB_URL || 'http://127.0.0.1:4002',
  analytics = env.ANALYTICS_URL || 'http://127.0.0.1:4003'
export function fail(status, message, code = 'REQUEST_ERROR') {
  throw Object.assign(new Error(message), { status, publicCode: code })
}
export const ok = (r, data, status = 200) =>
  r.status(status).json({ success: true, message: 'OK', data })
export function appFor(name) {
  const app = express()
  app.use(helmet(), (q, r, next) => {
    q.id = name === 'gateway' ? randomUUID() : q.get('x-request-id') || randomUUID()
    r.set('x-request-id', q.id).set('Cache-Control', 'no-store')
    r.on('finish', () =>
      console.log(JSON.stringify({ name, id: q.id, method: q.method, status: r.statusCode })),
    )
    next()
  })
  app.get('/health', (q, r) => ok(r, { name }))
  if (name !== 'gateway')
    app.use((q, r, next) => {
      if (q.get('x-key') !== key) fail(403, 'Private endpoint')
      q.uid = q.get('x-owner')
      if (name !== 'auth' && !/^[a-f0-9]{24}$/.test(q.uid)) fail(401, 'Sign in again')
      q.expiry = q.get('x-demo') || undefined
      next()
    })
  app.use(express.json({ limit: '24kb' }))
  return app
}
export async function request(q, url, method = 'GET', data) {
  try {
    let response = await fetch(url, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-key': key,
        'x-owner': q.uid || '',
        'x-demo': q.expiry || '',
        'x-request-id': q.id,
      },
      body: data == null ? undefined : JSON.stringify(data),
      signal: AbortSignal.timeout(8000),
    })
    let result = await response.json()
    if (!response.ok) fail(response.status, result.error.message, result.error.code)
    return result.data
  } catch (e) {
    if (e.publicCode) throw e
    fail(503, 'Service unavailable. Please try again shortly.')
  }
}
export async function serve(app, port, db) {
  app.use(() => fail(404, 'Resource not found'))
  app.use((e, q, r, next) => {
    let [status, code, message] = e.issues
      ? [400, 'VALIDATION_ERROR', (e.issues[0].path.join('.') + ' ' + e.issues[0].message).trim()]
      : e.code === 11000
        ? [409, 'DUPLICATE', 'Record already exists']
        : e.publicCode
          ? [e.status, e.publicCode, e.message]
          : e.status === 400 || e.status === 413
            ? [e.status, 'BAD_BODY', 'Check your request body']
            : [500, 'INTERNAL', 'Unable to complete request']
    if (status === 500) console.error(q.id, e.name)
    r.status(status).json({ success: false, error: { code, message } })
  })
  if (db) {
    if (!env.MONGO_URI) throw Error('Missing MONGO_URI')
    await mongoose.connect(env.MONGO_URI, {
      dbName: 'leaklens_' + db,
      serverSelectionTimeoutMS: 5000,
    })
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  }
  const server = app.listen(Number(env.PORT || port), env.BIND || '127.0.0.1', () =>
    console.log('Ready', port),
  )
  for (let sig of ['SIGTERM', 'SIGINT'])
    process.on(sig, () =>
      server.close(async () => {
        await mongoose.disconnect()
        process.exit()
      }),
    )
}
