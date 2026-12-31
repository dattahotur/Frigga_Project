import { call } from './client.js'
const local = chrome.storage.local,
  session = chrome.storage.session
const dwell = 30000,
  cooldown = 1800000
local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
chrome.alarms.create('check', { periodInMinutes: 0.5 })
let pending = Promise.resolve()
function check(reset = false) {
  pending = pending
    .then(async () => {
      if (reset) await session.remove('visit')
      let { token, sites = {}, paused, queue = [], last = {}, history = [] } = await local.get(null)
      if (!token || paused) return
      // A disconnect or relink can finish while a tab check or upload is pending.
      const stillLinked = async () => (await local.get('token')).token === token
      let [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
      let host = tab?.url?.startsWith('https://')
        ? new URL(tab.url).hostname.replace(/^www\./, '')
        : ''
      let plan = Object.hasOwn(sites, host) && sites[host]
      let now = Date.now()
      if (!plan || tab.incognito || !(await chrome.windows.get(tab.windowId)).focused)
        await session.remove('visit')
      else {
        let { visit } = await session.get('visit')
        if (visit?.tab !== tab.id || visit.plan !== plan || now - visit.seen > 90000)
          visit = { tab: tab.id, plan, start: now }
        await session.set({ visit: { ...visit, seen: now } })
        if (now - visit.start >= dwell && now - (last[plan] || 0) >= cooldown) {
          queue.push({
            plan,
            domain: host,
            eventId: crypto.randomUUID(),
            time: new Date().toISOString(),
          })
          last[plan] = now
          if (!(await stillLinked())) return
          await local.set({ queue, last })
        }
      }
      for (let event of [...queue]) {
        let current = await local.get(null)
        if (current.token !== token || current.paused) return
        if (current.sites[event.domain] === event.plan) {
          try {
            await call(token, 'usage', 'POST', event)
            history = [{ site: event.domain, time: event.time }, ...history].slice(0, 5)
            if (!(await stillLinked())) return
            await local.set({ history, sync: Date.now(), error: '' })
          } catch (e) {
            if (!(await stillLinked())) return
            await local.set({ error: e.message })
            if (e.message !== 'Plan unavailable') break
          }
        }
        if (!(await stillLinked())) return
        queue.shift()
        await local.set({ queue })
      }
    })
    .catch(() => session.remove('visit'))
  return pending
}
chrome.alarms.onAlarm.addListener(() => check())
chrome.tabs.onActivated.addListener(() => check(true))
chrome.tabs.onUpdated.addListener((id, info, tab) => {
  if (tab.active && info.status === 'loading') check(true)
})
chrome.windows.onFocusChanged.addListener(() => check(true))
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.sites || changes.paused || changes.token)) check(true)
})
