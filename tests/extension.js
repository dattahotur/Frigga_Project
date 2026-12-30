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
  let client = path.join(dir, 'client.js')
  await writeFile(
    client,
    (await readFile(client, 'utf8')).replace('localhost:4000', 'localhost:5600'),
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
  await p.locator('#sites input').check()
  await expect
    .poll(() =>
      worker.evaluate(async () => Object.keys((await chrome.storage.local.get('sites')).sites)),
    )
    .toContain('netflix.com')
  await p.waitForTimeout(1200)
  await expect(p.locator('#sites input')).toBeChecked()
  await p.screenshot({
    path: 'docs/screenshots/extension.png',
    clip: { x: 0, y: 0, width: 356, height: 390 },
  })
  await context.route('https://www.netflix.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Local test fixture</h1>' }),
  )
  let tab = await context.newPage()
  await tab.goto('https://www.netflix.com/')
  await tab.bringToFront()
  let history = async () =>
    (await agent.get('/api/v1/subscriptions/' + plan._id + '/usage')).body.data
  await expect
    .poll(async () => (await history()).length, { timeout: 105000, intervals: [5000] })
    .toBe(1)
  await tab.reload()
  await tab.waitForTimeout(35000)
  expect((await history()).length).toBe(1)
  await p.bringToFront()
  await p.reload()
  await p.locator('#pause').click()
  await p.getByText('Resume tracking').waitFor()
  await p.locator('#disconnect').click()
  await p.locator('#key').waitFor()
  console.log(
    'Extension linked, foreground event delivered, refresh deduplicated, paused and revoked.',
  )
} finally {
  await context?.close()
  await server.stop()
}
