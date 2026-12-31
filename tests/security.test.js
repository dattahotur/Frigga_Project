import { randomUUID } from 'node:crypto'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import express from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

const origin = 'https://web.invalid'
const owner = new mongoose.Types.ObjectId().toString()
const secret = randomUUID()
const cookie = 'll=' + jwt.sign({ sub: owner, v: 0 }, secret, { expiresIn: '1h' })
const apps = {}
const user = { id: owner, version: 0 }

beforeEach(() => {
  user.version = 0
})

// Run Express and its error handlers without opening sockets or connecting to MongoDB.
function dispatch(app, method, url, headers, body) {
  const socket = new Socket()
  Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' })
  const req = new IncomingMessage(socket)
  Object.assign(req, { method, url, headers: { ...headers } })
  if (body) {
    req.headers['content-length'] = String(Buffer.byteLength(body))
    req.push(Buffer.from(body))
  }
  req.push(null)
  req.complete = true
  const res = new ServerResponse(req)
  return new Promise((resolve) => {
    res.end = (data) => {
      res.emit('finish')
      resolve({ status: res.statusCode, headers: res.getHeaders(), data })
    }
    app(req, res)
  })
}

const send = (method, path, headers = {}, body = {}) =>
  dispatch(apps[4000], method, '/api/v1/' + path,
    { origin, 'x-leaklens': '1', 'content-type': 'application/json', ...headers },
    method === 'POST' ? JSON.stringify(body) : undefined)

beforeAll(async () => {
  vi.stubEnv('WEB_ORIGIN', origin).stubEnv('JWT_SECRET', secret).stubEnv('INTERNAL_KEY', randomUUID())
  vi.stubEnv('MONGO_URI', 'mock').stubEnv('PORT', '').stubEnv('TRUST_PROXY', '')
  vi.stubEnv('AUTH_URL', 'http://auth.invalid:4001').stubEnv('SUB_URL', 'http://subs.invalid:4002')
  vi.spyOn(express.application, 'listen').mockImplementation(function (port) {
    apps[port] = this
    return { close() {} }
  })
  vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose)
  vi.spyOn(mongoose.Model, 'init').mockResolvedValue()
  await import('../services/auth-service/server.js')
  await import('../services/subscription-service/server.js')
  await import('../services/api-gateway/server.js')
  const User = mongoose.model('User')
  const Credential = mongoose.model('ExtensionCredential')
  let credential
  vi.spyOn(User, 'findOne').mockImplementation(({ _id, version }) =>
    _id === owner && version === user.version ? user : null)
  vi.spyOn(User, 'findById').mockImplementation((id) => id === owner ? user : null)
  vi.spyOn(User, 'updateOne').mockImplementation((filter, update) => {
    if (filter._id === owner) user.version += update.$inc.version
  })
  vi.spyOn(Credential, 'updateOne').mockImplementation((filter, data) => {
    credential = { ...filter, ...data }
  })
  vi.spyOn(Credential, 'findOne').mockImplementation(({ digest, expires }) =>
    credential?.digest === digest && credential.expires > expires.$gt ? credential : null)
  vi.spyOn(Credential, 'deleteOne').mockImplementation((filter) => {
    if (filter.owner === credential?.owner) credential = undefined
  })
  vi.spyOn(mongoose.model('Subscription'), 'find').mockResolvedValue([])
  vi.stubGlobal('fetch', async (url, options) => {
    const { port, pathname } = new URL(url)
    const result = await dispatch(apps[port], options.method, pathname, options.headers, options.body)
    return new Response(result.data, { status: result.status })
  })
})

afterAll(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it.each(['', '/'])('requires extension credentials with suffix "%s"', async (suffix) => {
  const targets = await send('GET', 'extension/targets' + suffix, { cookie })
  const head = await send('HEAD', 'extension/targets' + suffix, { cookie })
  const usage = await send('POST', 'extension/usage' + suffix, { cookie })
  expect([targets.status, head.status, usage.status]).toEqual([403, 403, 403])
})

it('rejects foreign origins, missing CSRF headers and unknown fields', async () => {
  const foreign = await send('POST', 'extension/link', { cookie, origin: 'https://other.invalid' })
  expect(foreign.status).toBe(403)
  expect(foreign.headers['access-control-allow-origin']).toBe(origin)
  expect((await send('POST', 'extension/link', { cookie, 'x-leaklens': '' })).status).toBe(403)
  const invalid = await send('POST', 'auth/login', {}, {
    email: 'security@example.test', password: randomUUID(), owner,
  })
  expect(invalid.status).toBe(400)
})

it('scopes targets to the credential owner and enforces revocation', async () => {
  const link = await send('POST', 'extension/link', { cookie })
  expect(link.status).toBe(200)
  const headers = { authorization: 'Bearer ' + JSON.parse(link.data).data.token, 'x-owner': 'other' }
  expect((await send('GET', 'extension/targets', headers)).status).toBe(200)
  expect((await send('POST', 'extension/usage', headers)).status).toBe(400)
  expect(mongoose.model('Subscription').find).toHaveBeenLastCalledWith(
    expect.objectContaining({ owner }), 'name domain')
  expect((await send('GET', 'auth/me', headers)).status).toBe(401)
  expect((await send('DELETE', 'extension/revoke', { cookie })).status).toBe(200)
  expect((await send('GET', 'extension/targets', headers)).status).toBe(401)
})

it('rejects modified and logged-out sessions', async () => {
  expect((await send('GET', 'auth/me', { cookie: cookie + 'x' })).status).toBe(401)
  expect((await send('POST', 'auth/logout', { cookie })).status).toBe(200)
  expect((await send('GET', 'auth/me', { cookie })).status).toBe(401)
})

it('throttles repeated invalid login requests', async () => {
  const statuses = []
  for (let i = 0; i < 16; i++) {
    const result = await send('POST', 'auth/login')
    statuses.push(result.status)
  }
  expect(statuses[0]).toBe(400)
  expect(statuses[15]).toBe(429)
})

it('disconnects locally and warns when remote revocation fails', async () => {
  const state = { token: randomUUID(), sites: { 'example.test': 'plan' }, queue: [{}] }
  const local = {
    get: async () => ({ ...state }),
    clear: async () => { for (const key of Object.keys(state)) delete state[key] },
    set: async (data) => Object.assign(state, data),
  }
  const session = { clear: vi.fn() }
  const permissions = { remove: vi.fn().mockResolvedValue(true) }
  const nodes = {}
  let clearedBeforeRevoke = false
  vi.stubGlobal('chrome', { storage: { local, session }, permissions })
  vi.stubGlobal('document', { getElementById: (id) => nodes[id] ??= {} })
  vi.stubGlobal('location', { reload: vi.fn() })
  vi.stubGlobal('fetch', async (url, options) => {
    if (options.method === 'DELETE') {
      clearedBeforeRevoke = !state.token && !state.queue && !state.sites
      throw Error('offline')
    }
    return Response.json({ data: [] })
  })
  await import('../apps/chrome-extension/popup.js')
  await nodes.disconnect.onclick()
  expect(clearedBeforeRevoke).toBe(true)
  expect(Boolean(state.token || state.queue || state.sites)).toBe(false)
  expect(session.clear).toHaveBeenCalled()
  expect(permissions.remove).toHaveBeenCalledWith({
    origins: ['https://example.test/*', 'https://www.example.test/*'],
  })
  expect(state.error || nodes.error.textContent).toMatch(/revoke.*dashboard/i)
})

it('ignores a late upload failure after disconnect clears the queue', async () => {
  const event = { domain: 'example.test', plan: 'plan' }
  let state = { token: randomUUID(), sites: { [event.domain]: event.plan }, queue: [event, event] }
  const local = {
    setAccessLevel: vi.fn(),
    get: async () => structuredClone(state),
    set: async (data) => Object.assign(state, data),
  }
  const listener = { addListener: vi.fn() }
  const onAlarm = { addListener: vi.fn() }
  vi.stubGlobal('chrome', {
    storage: { local, session: { remove: vi.fn() }, onChanged: listener },
    alarms: { create: vi.fn(), onAlarm },
    tabs: { query: async () => [], onActivated: listener, onUpdated: listener },
    windows: { onFocusChanged: listener },
  })
  const disconnected = { error: 'Revoke the key in your dashboard.' }
  vi.stubGlobal('fetch', async () => {
    state = { ...disconnected }
    return new Response(null, { status: 404 })
  })
  await import('../apps/chrome-extension/background.js')
  await onAlarm.addListener.mock.calls[0][0]()
  expect(state).toEqual(disconnected)
})
