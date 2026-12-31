import { it, expect, beforeAll, afterAll } from 'vitest'
import { randomUUID } from 'node:crypto'
import { stack } from './stack.js'
import { day, suggestion } from '../packages/shared/catalog.js'
let server, cookie, usage
async function call(path, body, status = 200) {
  let r = await fetch(server.url + '/api/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Cookie: cookie || '',
      Origin: server.origin,
      'x-leaklens': '1',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  })
  if (r.headers.has('set-cookie')) cookie = r.headers.get('set-cookie').split(';')[0]
  let result = await r.json()
  expect(r.status, path + ' ' + result.error?.message).toBe(status)
  return result.data
}
beforeAll(async () => {
  server = await stack(5700)
  await call('auth/register', { name: 'QA', email: 'burst@example.com', password: 'isolated-load' })
  let plan = await call(
    'subscriptions',
    { ...suggestion('Netflix'), cycle: 'Monthly', start: day(), renewal: day(), amount: 60000 },
    201,
  )
  usage = 'subscriptions/' + plan._id + '/usage'
})
afterAll(async () => server?.stop())
it('deduplicates simultaneous retries of one usage event', async () => {
  const eventId = randomUUID()
  const results = await Promise.all(Array.from({ length: 12 }, () => call(usage, { eventId })))
  expect(results.filter((x) => x.recorded)).toHaveLength(1)
  expect(await call(usage)).toHaveLength(1)
})
it('handles 96 mixed authenticated requests at concurrency eight', async () => {
  const latency = []
  const start = performance.now()
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let i = 0; i < 12; i++) {
        let then = performance.now()
        switch (i % 4) {
          case 0:
            expect((await call(usage, { eventId: randomUUID() })).recorded).toBe(true)
            break
          case 1:
            expect((await call('subscriptions')).total).toBe(1)
            break
          case 2:
            expect((await call('analytics/dashboard')).monthly).toBe(60000)
            break
          case 3:
            expect((await call('analytics/simulate', { ids: [] })).after).toBe(60000)
            break
        }
        latency.push(performance.now() - then)
      }
    }),
  )
  const seconds = (performance.now() - start) / 1000
  latency.sort((a, b) => a - b)
  console.log(
    '96 requests',
    seconds.toFixed(2),
    'seconds',
    (96 / seconds).toFixed(1),
    'req/s; p50/p95/max ms',
    ...[47, 91, 95].map((i) => Math.round(latency[i])),
  )
  expect((await call('analytics/dashboard')).items[0].uses).toBe(25)
})
it('reports outage and recovers with existing cookie and Mongo records', async () => {
  const before = await call(usage)
  const resume = await server.interruptSubscriptions()
  expect((await fetch(server.url + '/ready')).status).toBe(503)
  await call('analytics/dashboard', undefined, 503)
  await call(usage, { eventId: randomUUID() }, 503)
  expect((await call('auth/me')).name).toBe('QA')
  const start = performance.now()
  await resume()
  console.log('Recovery to ready ms', Math.round(performance.now() - start))
  expect(await call(usage)).toHaveLength(before.length)
  expect((await call('analytics/dashboard')).items[0].uses).toBe(before.length)
  expect((await call(usage, {})).recorded).toBe(true)
})
