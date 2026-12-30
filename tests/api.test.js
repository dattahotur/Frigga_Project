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
