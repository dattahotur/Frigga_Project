import { it, expect, beforeAll, afterAll } from 'vitest'
import supertest from 'supertest'
import { randomUUID } from 'node:crypto'
import { stack } from './stack.js'
import { suggestion, day } from '../packages/shared/catalog.js'
let server, alice, bob
beforeAll(async () => {
  server = await stack(5400)
  alice = supertest.agent(server.url)
  bob = supertest.agent(server.url)
})
afterAll(async () => server?.stop())
const send = (agent, method, path, b, status = 200, token) => {
  let req = agent[method]('/api/v1/' + path)
    .set('Origin', server.origin)
    .set('x-leaklens', '1')
  if (token) req.set('Authorization', 'Bearer ' + token)
  return req
    .send(b)
    .expect(status)
    .then((r) => r.body.data)
}
const user = { email: 'alice@example.com', name: 'Alice', password: 'test-only-password' }
const plan = {
  ...suggestion('Netflix'),
  cycle: 'Monthly',
  amount: 64900,
  renewal: day(),
  start: day(),
}
let path, id, token
it('denies anonymous access and forged origin', async () => {
  await send(alice, 'get', 'subscriptions', undefined, 401)
  await alice.post('/api/v1/auth/register').send(user).expect(403)
})
it('registers distinct users and rejects duplicates', async () => {
  await send(alice, 'post', 'auth/register', user)
  await send(bob, 'post', 'auth/register', user, 409)
  await send(bob, 'post', 'auth/register', { ...user, email: 'bob@example.com' })
})
it('logs out, rejects bad credentials and signs in', async () => {
  await send(alice, 'post', 'auth/logout', {})
  await send(alice, 'get', 'auth/me', undefined, 401)
  await send(alice, 'post', 'auth/login', { email: user.email, password: 'incorrect' }, 401)
  await send(alice, 'post', 'auth/login', { email: user.email, password: user.password })
})
it('validates and persists subscriptions', async () => {
  for (let patch of [
    { amount: -1 },
    { cycle: 'Daily' },
    { start: '2030-02-31' },
    { owner: 'spoof' },
  ])
    await send(alice, 'post', 'subscriptions', { ...plan, ...patch }, 400)
  id = (await send(alice, 'post', 'subscriptions', plan, 201))._id
  path = 'subscriptions/' + id
  expect((await send(alice, 'get', path)).name).toBe('Netflix')
  await send(alice, 'patch', path, { amount: 50000 })
  expect((await send(alice, 'get', 'subscriptions')).items[0].amount).toBe(50000)
})
it('isolates ownership across read/write and analytics', async () => {
  for (let method of ['get', 'patch', 'delete'])
    await send(bob, method, path, method === 'patch' ? { amount: 1 } : undefined, 404)
  expect((await send(bob, 'get', 'analytics/dashboard')).monthly).toBe(0)
})
it('deduplicates and calculates via internal REST', async () => {
  let b = { eventId: randomUUID() }
  await send(alice, 'post', path + '/usage', b)
  expect((await send(alice, 'post', path + '/usage', b)).recorded).toBe(false)
  expect((await send(alice, 'get', 'analytics/dashboard')).items[0].perUse).toBe(50000)
})
it('links, records, retries and revokes Chrome access', async () => {
  token = (await send(alice, 'post', 'extension/link', {})).token
  let ext = supertest(server.url)
  expect((await send(ext, 'get', 'extension/targets', undefined, 200, token))[0]._id).toBe(id)
  let b = { eventId: randomUUID(), domain: plan.domain, time: new Date().toISOString(), plan: id }
  await send(ext, 'post', 'extension/usage', b, 200, token)
  await send(ext, 'post', 'extension/usage', b, 200, token)
  expect((await send(alice, 'get', path + '/usage')).length).toBe(2)
  await send(ext, 'delete', 'extension/revoke', undefined, 200, token)
  await send(ext, 'post', 'extension/usage', b, 401, token)
})
it('deletes the subscription', async () => {
  await send(alice, 'delete', path)
  await send(alice, 'get', path, undefined, 404)
})
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
it('checks service readiness, private boundaries and expired JWTs', async () => {
  const api = supertest(server.url)
  expect((await api.get('/ready').expect(200)).body.data).toHaveLength(3)
  for (let port of [5401, 5402, 5403])
    await supertest('http://127.0.0.1:' + port)
      .get('/snapshot')
      .expect(403)
  const me = await send(alice, 'get', 'auth/me')
  const expired = jwt.sign({ sub: me.id, v: 1 }, server.secret, { expiresIn: -1 })
  await api
    .get('/api/v1/auth/me')
    .set('Cookie', 'll=' + expired)
    .expect(401)
  await alice.put('/api/v1/budget').set('Origin', server.origin).send({ amount: 1 }).expect(403)
  await alice.get('/api/v1/snapshot').expect(404)
})
it('checks malformed inputs, invalid ids, pagination and wrong currency', async () => {
  for (let path of [
    'subscriptions/invalid',
    'subscriptions?page=0',
    'subscriptions?limit=500',
    'subscriptions?unknown=true',
  ])
    await send(bob, 'get', path, undefined, 400)
  for (let patch of [
    { amount: 1.2 },
    { currency: 'USD' },
    { payment: '123456' },
    { renewal: '2026-02-31' },
  ])
    await send(bob, 'post', 'subscriptions', { ...plan, ...patch }, 400)
  await send(bob, 'post', 'analytics/simulate', { ids: ['bad'] }, 400)
})
it('searches punctuation literally and sorts and pages scoped results', async () => {
  for (let name of ['A+B', 'AxB']) await send(bob, 'post', 'subscriptions', { ...plan, name }, 201)
  expect((await send(bob, 'get', 'subscriptions?search=A%2BB')).total).toBe(1)
  expect(
    (await send(bob, 'get', 'subscriptions?limit=1&page=2&sort=name&status=Active')).items[0].name,
  ).toBe('AxB')
})
it('checks budget isolation, overlaps, dismissal and unique simulated ids', async () => {
  await send(bob, 'put', 'budget', { amount: 0 }, 400)
  await send(bob, 'put', 'budget', { amount: 100000 })
  expect(await send(alice, 'get', 'budget')).toBeNull()
  const d = await send(bob, 'get', 'analytics/dashboard')
  expect(d.balance).toBe(-29800)
  expect(d.percent).toBe(130)
  expect(d.overlaps[0].combined).toBe(129800)
  expect(d.savings).toBe(64900)
  const ids = [d.items[0]._id, d.items[0]._id]
  expect(await send(bob, 'post', 'analytics/simulate', { ids })).toEqual({
    saving: 64900,
    after: 64900,
    annual: 778800,
    reduction: 50,
  })
  await send(bob, 'post', 'dismissals', { key: d.overlaps[0].key })
  expect(await send(bob, 'get', 'analytics/overlaps')).toEqual([])
  expect((await send(bob, 'get', 'analytics/dashboard')).monthly).toBe(129800)
})
it('checks cancellation, reactivation, invalid times and Mongo persistence', async () => {
  let item = await send(alice, 'post', 'subscriptions', plan, 201)
  let url = 'subscriptions/' + item._id
  await send(alice, 'patch', url, { status: 'Cancelled' })
  await send(alice, 'post', url + '/usage', {}, 400)
  expect(await send(alice, 'get', 'renewals')).toEqual([])
  await send(alice, 'patch', url, { status: 'Active' })
  for (let time of [
    'invalid',
    '2020-01-01T00:00:00Z',
    new Date(Date.now() + 86400000).toISOString(),
  ])
    await send(alice, 'post', url + '/usage', { time }, 400)
  await send(bob, 'post', url + '/usage', {}, 404)
  await send(alice, 'post', url + '/usage', {})
  let db = await mongoose
    .createConnection(server.mongo, { dbName: 'leaklens_subscriptions' })
    .asPromise()
  try {
    let events = db.collection('usageevents')
    expect(await events.countDocuments({ plan: item._id, source: 'Manual' })).toBe(1)
    expect((await send(alice, 'get', 'analytics/usage'))[0].uses).toBe(1)
    await send(alice, 'delete', url)
    expect(await events.countDocuments({ plan: item._id })).toBe(0)
  } finally {
    await db.close()
  }
})
it('restricts demo credentials and isolates reset workspaces', async () => {
  let demo = supertest.agent(server.url)
  let first = await send(demo, 'post', 'demo/start', {})
  const original = await send(demo, 'get', 'analytics/dashboard')
  await send(demo, 'post', 'extension/link', {}, 403)
  await send(demo, 'patch', 'auth/profile', { name: 'QA' }, 403)
  let second = await send(demo, 'post', 'demo/start', {})
  expect(second.id).not.toBe(first.id)
  await send(demo, 'get', 'subscriptions/' + original.items[0]._id, undefined, 404)
  expect((await send(demo, 'get', 'analytics/health-score')).coverage).toBeGreaterThan(0)
})
it('rotates password, invalidates other sessions and revokes key', async () => {
  let other = supertest.agent(server.url)
  const credentials = { email: user.email, password: user.password }
  const response = await other
    .post('/api/v1/auth/login')
    .set('Origin', server.origin)
    .set('x-leaklens', '1')
    .send(credentials)
    .expect(200)
  expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/)
  let key = (await send(alice, 'post', 'extension/link', {})).token
  let update = { name: 'Edited', password: 'new-password' }
  await send(alice, 'patch', 'auth/profile', { ...update, current: 'bad' }, 400)
  await send(alice, 'patch', 'auth/profile', { ...update, current: user.password })
  await send(other, 'get', 'auth/me', undefined, 401)
  await send(other, 'get', 'extension/targets', undefined, 401, key)
  await send(other, 'post', 'auth/login', credentials, 401)
  expect(
    (await send(other, 'post', 'auth/login', { ...credentials, password: update.password })).name,
  ).toBe('Edited')
})
