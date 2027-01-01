import { chromium, expect } from '@playwright/test'
import { stack } from './stack.js'
import { mkdtemp, cp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import supertest from 'supertest'
import { suggestion, day } from '../packages/shared/catalog.js'
let server = await stack(5600),
  context
try {
  let agent = supertest.agent(server.url)
  let post = (route, body) =>
    agent
      .post('/api/v1/' + route)
      .set('Origin', server.origin)
      .set('x-leaklens', '1')
      .send(body)
  await post('auth/register', {
    email: 'qa@example.com',
    password: 'isolated-test',
    name: 'QA',
  }).expect(200)
  let plan = (
    await post('subscriptions', {
      ...suggestion('Netflix'),
      start: day(),
      renewal: day(),
      amount: 64900,
      cycle: 'Monthly',
    }).expect(201)
  ).body.data
  let token = (await post('extension/link', {})).body.data.token
  let dir = await mkdtemp(path.join(tmpdir(), 'lens-test-'))
  await cp('apps/chrome-extension', dir, { recursive: true })
  // Headless Chromium cannot interact with the optional Chrome host prompt.
  // Pregrant just the fixture origins in the disposable test copy.
  let manifestPath = path.join(dir, 'manifest.json')
  let manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  let fixtureOrigins = manifest.optional_host_permissions.filter((o) => o.includes('netflix.com'))
  manifest.host_permissions.push(...fixtureOrigins)
  manifest.optional_host_permissions = manifest.optional_host_permissions.filter(
    (o) => !fixtureOrigins.includes(o),
  )
  await writeFile(manifestPath, JSON.stringify(manifest))
  // Identify each worker lifetime in this disposable profile.
  const background = path.join(dir, 'background.js')
  await writeFile(
    background,
    'chrome.storage.local.set({boot: crypto.randomUUID()})\n' +
      (await readFile(background, 'utf8')),
  )
  let config = path.join(dir, 'config.js')
  await writeFile(config, (await readFile(config, 'utf8')).replace('localhost:4000', 'localhost:5600'))
  let client = path.join(dir, 'client.js')
  await writeFile(
    client,
    (await readFile(client, 'utf8')).replace(
      'let r = await fetch',
      `if (path === 'usage' && !(await chrome.storage.local.get('online')).online) {
        await chrome.storage.local.set({failedOnce: body.eventId})
        throw new Error('Simulated offline')
      }
      let r = await fetch`,
    ),
  )
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  })
  let worker =
    context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker', { timeout: 12000 }))
  let p = await context.newPage()
  p.setDefaultTimeout(8000)
  await p.goto(worker.url().split('/background.js')[0] + '/popup.html')
  await p.locator('#key').fill(token)
  await p.locator('#connect').click()
  await p.getByText(/Netflix/).waitFor()
  // Exercise the popup's denied permission path before using the fixture grant.
  await p.evaluate(() => {
    chrome.permissions.contains = async () => false
    chrome.permissions.request = async () => {
      throw new Error('Permission unavailable')
    }
  })
  await p.locator('#sites input').click()
  await expect(p.locator('#error')).toContainText('Grant site permission')
  await expect(p.locator('#sites input')).not.toBeChecked()
  await p.reload()
  await p.locator('#sites input').check()
  await expect
    .poll(() =>
      worker.evaluate(async () => Object.keys((await chrome.storage.local.get('sites')).sites)),
    )
    .toContain('netflix.com')
  await p.waitForTimeout(1200)
  await expect(p.locator('#sites input')).toBeChecked()
  const cdp = await context.newCDPSession(p)
  await cdp.send('ServiceWorker.enable')
  const state = () => p.evaluate(() => chrome.storage.local.get(['boot', 'failedOnce', 'queue']))
  const initial = await state()
  await context.route('https://www.netflix.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Local test fixture</h1>' }),
  )
  let tab = await context.newPage()
  await tab.goto('https://www.netflix.com/')
  await tab.bringToFront()
  let history = async () =>
    (await agent.get('/api/v1/subscriptions/' + plan._id + '/usage')).body.data
  await expect
    .poll(async () => (await state()).failedOnce, { timeout: 110000, intervals: [2000] })
    .toBeTruthy()
  const queued = await state()
  expect(queued.queue).toHaveLength(1)
  expect(await history()).toHaveLength(0)
  await cdp.send('ServiceWorker.stopAllWorkers')
  await p.evaluate(() => chrome.storage.local.set({ online: true }))
  // The normal periodic alarm must wake a new worker and flush the original event.
  await expect
    .poll(async () => (await state()).boot, { timeout: 85000, intervals: [2000] })
    .not.toBe(queued.boot)
  console.log('Worker restarted after offline enqueue', initial.boot === queued.boot)
  await expect
    .poll(async () => (await history()).length, { timeout: 155000, intervals: [5000] })
    .toBe(1)
  const firstAttempt = await p.evaluate(
    async () => (await chrome.storage.local.get('failedOnce')).failedOnce,
  )
  expect(firstAttempt).toBeTruthy()
  expect((await history())[0].eventId).toBe(firstAttempt)
  expect(firstAttempt).toBe(queued.queue[0].eventId)
  expect((await state()).queue).toHaveLength(0)
  await tab.reload()
  await tab.waitForTimeout(35000)
  expect((await history()).length).toBe(1)
  await p.bringToFront()
  await p.reload()
  await p.locator('#pause').click()
  await p.getByText('Resume tracking').waitFor()
  await p.locator('#pause').click()
  await p.getByText('Pause tracking').waitFor()
  await p.locator('#disconnect').click()
  await p.locator('#key').waitFor()
  console.log(
    'Extension linked, foreground event delivered, refresh deduplicated, paused and revoked.',
  )
} finally {
  await context?.close()
  await server.stop()
}
