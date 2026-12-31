import { test, expect } from '@playwright/test'
test('demo, responsive screens and personal workflow', async ({ page: p }) => {
  p.setDefaultTimeout(10000)
  let errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 160))
  })
  const click = (name) => p.getByText(name, { exact: true }).first().click({ timeout: 8000 })
  const label = (name) => p.getByLabel(name, { exact: true })
  async function shot(name) {
    await p.mouse.move(0, 0)
    await p.waitForTimeout(500)
    await p.screenshot({ path: 'docs/screenshots/' + name + '.png', animations: 'disabled' })
  }
  async function widths(name) {
    for (let width of [360, 390, 768, 1024, 1920, 1440]) {
      await p.setViewportSize({ width, height: width < 500 ? 850 : 1000 })
      await p.waitForTimeout(180)
      if (name === 'dashboard') await expect(p.locator('.demo span')).toBeVisible()
      expect
        .soft(await p.evaluate(() => document.documentElement.scrollWidth), name + width)
        .toBeLessThanOrEqual(width)
      if (width === 390) await shot('mobile-' + name)
    }
  }
  await p.goto('/')
  await p.getByText('Financial overview').waitFor({ timeout: 30000 })
  await widths('landing')
  await shot('landing')
  await click('Explore Live Demo')
  await expect(p.getByText(/Welcome back,/)).toBeVisible({ timeout: 15000 })
  await widths('dashboard')
  await shot('dashboard')
  for (let [slug, name] of [
    ['plans', 'subscriptions'],
    ['leaks', 'leaks'],
    ['simulate', 'simulator'],
    ['calendar', 'calendar'],
    ['usage', 'usage'],
    ['settings', 'settings'],
  ]) {
    await p.locator('aside a[href="/app/' + slug + '"]').click()
    if (slug === 'simulate') {
      await click('Select recommended')
      await expect(p.locator('input:checked').first()).toBeVisible()
      await expect(p.getByText(/ · [1-9][0-9]*% reduction/)).toBeVisible()
    }
    await widths(name)
    await shot(name)
  }
  await click('Logout')
  await click('Create an account')
  await shot('authentication')
  let email = 'test' + Date.now() + '@example.com'
  async function credentials() {
    await label('Email').fill(email)
    await p.locator('input[name=password]').fill('only-for-test')
  }
  await label('Full name').fill('QA Tester')
  await credentials()
  await click('Create account')
  await click('Logout')
  await credentials()
  await click('Sign in')
  await click('Add subscription')
  await p.getByRole('combobox', { name: 'Service name' }).fill('Netflix')
  await label('Amount (₹)').fill('450')
  await click('Save subscription')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await click('My Subscriptions')
  await click('Edit')
  await label('Amount (₹)').fill('500')
  await click('Save subscription')
  await click('Mark used')
  await expect(p.getByText('₹500 per use')).toBeVisible()
  await click('Delete')
  await click('Confirm')
  await expect(p.getByText(/No matching/)).toBeVisible()
  await p.setViewportSize({ width: 360, height: 800 })
  await label('Menu').click()
  await click('Logout')
  expect(errors).toEqual([])
})
