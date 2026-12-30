import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const origin = 'http://localhost:5173'
const ready = await fetch('http://localhost:4000/ready')
assert.equal(ready.status, 200)
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto(origin)
  await page.getByText('Explore Live Demo', { exact: true }).click()
  await page.getByText(/Welcome back,/).waitFor()
  await page.reload()
  await page.getByText(/Welcome back,/).waitFor()
  await page.getByText('Logout', { exact: true }).click()
  await page.getByText('Sign in', { exact: true }).waitFor()
  console.log('Local gateway ready. Demo creation, SPA reload and logout passed.')
} finally {
  await browser.close()
}
