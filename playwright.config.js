export default {
  testDir: 'tests/e2e',
  timeout: 120000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5304',
    channel: process.env.PW_CHANNEL || 'chrome',
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  },
  webServer: { command: 'node tests/browser.js', url: 'http://localhost:5304', timeout: 180000 },
}
