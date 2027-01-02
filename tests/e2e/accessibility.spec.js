import { test, expect } from '@playwright/test'
import { createRequire } from 'node:module'
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
// These checks only read demo data. Reuse one session across isolated browser
// contexts so fast CI runs stay below the real gateway's authentication limit.
let demoCookies
async function demo(p) {
  if (demoCookies) {
    await p.context().addCookies(demoCookies)
    await p.goto('/app')
  } else {
    await p.goto('/')
    await p.getByText('Explore Live Demo').click()
  }
  await expect(p.locator('.demo')).toBeVisible()
  demoCookies ??= await p.context().cookies()
}
test('WCAG A and AA automated page checks', async ({ page: p }) => {
  const failures = []
  async function audit(name) {
    if (process.env.QA_OVERLAYS_ONLY && !/dialog|popup|drawer/.test(name)) return
    await p.mouse.move(0, 0)
    await p.waitForTimeout(350)
    if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: axePath })
    let issues = await p.evaluate(async () => {
      const result = await window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
      return result.violations.map((v) => [
        v.id,
        v.nodes.length,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ])
    })
    console.log(name, JSON.stringify(issues))
    if (issues.length) failures.push(name)
  }
  for (const path of ['/', '/login', '/register']) {
    await p.goto(path)
    await expect(p.locator('h1')).toBeVisible()
    await audit(path)
  }
  await demo(p)
  await audit('overview')
  await p.getByLabel('Profile', { exact: true }).click()
  await audit('profile popup')
  await p.getByLabel('Notifications').click()
  await audit('notifications popup')
  await p.keyboard.press('Escape')
  await expect(p.getByLabel('Notifications')).toBeFocused()
  await p.getByText('Add subscription', { exact: true }).click()
  await audit('dialog')
  await p.keyboard.press('Escape')
  for (let slug of ['plans', 'usage', 'simulate', 'leaks', 'calendar', 'extension', 'settings']) {
    await p.locator('aside a[href="/app/' + slug + '"]').click()
    await expect(p.locator('main section').first()).toBeVisible()
    if (slug === 'calendar') {
      // At month end all upcoming demo renewals can fall in the next month.
      const due = p.locator('.calendar button.has').first()
      if (!(await due.count())) await p.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(due).toHaveText(/^\d+ \d+ due$/)
    }
    await audit(slug)
  }
  await p.setViewportSize({ width: 390, height: 850 })
  await p.getByLabel('Menu', { exact: true }).click()
  await audit('drawer')
  expect(failures).toEqual([])
})
test('keyboard dialog escape and close restore focus', async ({ page: p }) => {
  await demo(p)
  const trigger = p.getByText('Add subscription', { exact: true })
  for (const key of ['Escape', 'Enter']) {
    await trigger.focus()
    await p.keyboard.press('Enter')
    const close = p.getByLabel('Close', { exact: true })
    await expect(close).toBeFocused()
    await p.keyboard.press('Shift+Tab')
    await expect(p.getByText('Save subscription')).toBeFocused()
    await p.keyboard.press('Tab')
    await p.keyboard.press(key)
    await expect(trigger).toBeFocused({ timeout: 1400 })
  }
})
test('mobile keyboard drawer focus and navigation', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 850 })
  await demo(p)
  const toggle = p.getByLabel('Menu', { exact: true })
  await toggle.focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('aside a.active')).toBeFocused({ timeout: 1400 })
  await p.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await p.keyboard.press('Enter')
  await p.keyboard.press('Tab')
  await p.keyboard.press('Enter')
  await expect(p).toHaveURL(/plans$/)
  await expect(toggle).toBeFocused()
})
test('profile and notification popups restore trigger focus', async ({ page: p }) => {
  await demo(p)
  for (let name of ['Profile', 'Notifications']) {
    let button = p.getByLabel(name, { exact: true })
    await button.focus()
    await p.keyboard.press('Space')
    await expect(p.locator('.popup a')).toBeFocused({ timeout: 1400 })
    await p.keyboard.press('Escape')
    await expect(button).toBeFocused()
    await expect(p.locator('.popup')).toHaveCount(0)
    await button.click()
    await expect(p.locator('.popup')).toBeVisible()
    const search = p.getByRole('searchbox')
    await search.click()
    await expect(p.locator('.popup')).toHaveCount(0)
    await expect(search).toBeFocused()
  }
})
test('contrast, focus ring, keyboard chart period and collapsed sidebar', async ({ page: p }) => {
  await demo(p)
  const trigger = p.getByText('Add subscription', { exact: true })
  const contrast = async (el) =>
    el.evaluate((node) => {
      const css = getComputedStyle(node)
      function luminance(value) {
        return value
          .match(/\d+/g)
          .slice(0, 3)
          .reduce((sum, x, i) => {
            const s = Number(x) / 255
            return (
              sum +
              [0.2126, 0.7152, 0.0722][i] *
                (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)
            )
          }, 0.05)
      }
      const a = luminance(css.color),
        b = luminance(css.backgroundColor)
      return Math.max(a, b) / Math.min(a, b)
    })
  expect(await contrast(trigger)).toBeGreaterThanOrEqual(4.5)
  const link = p.getByText('View all', { exact: true })
  await link.hover()
  await expect.poll(() => contrast(link)).toBeGreaterThanOrEqual(4.5)
  await p.mouse.move(0, 0)
  const period = p.getByLabel('Projection period')
  await period.focus()
  await p.keyboard.press('End')
  await expect(period).toHaveValue('12')
  await p.keyboard.press('Tab')
  const focused = p.locator(':focus')
  await expect(focused).toHaveCSS('outline-style', 'solid')
  const menu = p.getByLabel('Menu', { exact: true })
  await menu.focus()
  await p.keyboard.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await p.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await p.setViewportSize({ width: 390, height: 800 })
  await expect(p.locator('aside')).toBeHidden()
  await menu.press('Space')
  await expect(p.locator('.workspace')).toHaveAttribute('inert', '')
  await p.locator('aside button').focus()
  await p.keyboard.press('Tab')
  await expect(p.locator('aside .logo')).toBeFocused()
  await p.keyboard.press('Shift+Tab')
  await expect(p.locator('aside button')).toBeFocused()
})
