// Run with node tests/ui-feedback.js. Serve the in-memory UI bundle and mock every API.
import { chromium, expect } from '@playwright/test'
import { build } from 'vite'

// After npm run build, --dist reuses that exact bundle.
const output = process.argv.includes('--dist')
  ? null
  : (await build({ root: 'apps/web', logLevel: 'error', build: { write: false } })).output
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  const base = 'https://ui.invalid'
  const responses = {
    '/api/v1/auth/me': { id: 'fixture', name: 'Tester' },
    '/api/v1/analytics/dashboard': { today: '2026-12-31', dates: [], items: [], leaks: [], monthly: 0 },
  }
  const pending = Promise.withResolvers()
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/v1/auth/login')
      return route.fulfill({ status: 401, json: { error: { message: 'Invalid email or password' } } })
    if (path === '/api/v1/analytics/simulate') {
      await pending.promise
      return route.fulfill({ status: 503, json: { error: { message: 'Please try again.' } } })
    }
    if (responses[path]) return route.fulfill({ json: { data: responses[path] } })
    const name = route.request().isNavigationRequest() ? 'index.html' : path.slice(1)
    if (!output) {
      if (name !== 'index.html' && !/^assets\/[\w.-]+\.(js|css|woff2)$/.test(name))
        return route.abort()
      return route.fulfill({ path: 'apps/web/dist/' + name })
    }
    const file = output.find((item) => item.fileName === name)
    if (!file) return route.abort()
    const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' }
    return route.fulfill({
      contentType: types[name.split('.').pop()] || 'application/octet-stream',
      body: file.code ?? (typeof file.source === 'string' ? file.source : Buffer.from(file.source)),
    })
  })
  await page.goto(base + '/login')
  const toggle = page.getByRole('button', { name: 'Toggle password' })
  const password = page.locator('[name=password]')
  await toggle.press('Space')
  await expect(password).toHaveAttribute('type', 'text')
  const shown = await toggle.getAttribute('aria-pressed')
  await toggle.press('Enter')
  await expect(password).toHaveAttribute('type', 'password')
  const hidden = await toggle.getAttribute('aria-pressed')
  await page.locator('[name=email]').fill('test@example.test')
  await password.fill('fixture-only')
  await password.press('Enter')
  const alert = page.getByRole('alert')
  await expect(alert).toHaveText('Invalid email or password')
  await password.fill('short')
  await expect(alert).not.toHaveText('Invalid email or password')
  await password.press('Enter')
  await expect(password).toBeFocused()
  await expect(alert).toHaveText('Use at least 8 characters for your password.')
  const feedback = await alert.innerText()
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  const mobile = await fits()
  await page.setViewportSize({ width: 820, height: 900 })
  await page.goto(base + '/app/simulate')
  await expect(page.getByText('Add a paid plan first.')).toBeVisible()
  await expect(page.locator('.sim .loading')).toBeAttached()
  const loading = await page.getByRole('status', { name: 'Calculating savings' }).count()
  const tablet = await fits()
  pending.resolve()
  await expect(page.getByRole('alert')).toHaveText('Please try again.')
  expect({ shown, hidden, feedback, loading, mobile, tablet }).toEqual({
    shown: 'true', hidden: 'false', feedback: 'Use at least 8 characters for your password.',
    loading: 1, mobile: true, tablet: true,
  })
  const plan = { amount: 1, cycle: 'Yearly', status: 'Active', browser: 0, usage: 'Recently Used' }
  responses['/api/v1/analytics/dashboard'].items = [
    { ...plan, _id: 'a', name: 'Rounded', uses: 1, perUse: 0 },
    { ...plan, _id: 'b', name: 'Unused', uses: 0, perUse: null, usage: 'Unknown' },
    { ...plan, _id: 'c', name: 'Trial', uses: 1, perUse: null, trial: '2027-01-01' },
  ]
  await page.goto(base + '/app/usage')
  const row = (name) => page.locator('.record').filter({ hasText: name })
  await expect(row('Rounded')).toContainText('₹0 per use')
  await expect(row('Unused')).toContainText('No recorded usage')
  await expect(row('Trial')).toContainText('No recurring cost')
  console.log('Passed keyboard, validation, simulator, overflow and cost-per-use checks.')
} finally {
  await browser.close()
}
