import { call, home, origins } from './client.js'
const local = chrome.storage.local,
  $ = (id) => document.getElementById(id)
$('dashboard').href = home + '/app'
let { token, paused, sites = {}, history: visits = [], sync, error } = await local.get(null)
$('error').textContent = error || ''
async function attempt(fn) {
  try {
    await fn()
  } catch (e) {
    $('error').textContent = e.message
  }
}
$('connect').onclick = () =>
  attempt(async () => {
    let key = $('key').value.trim()
    await call(key, 'targets')
    await local.set({ token: key, paused: false, sites: {}, error: '' })
    location.reload()
  })
if (token) {
  $('login').hidden = true
  $('account').hidden = false
  $('pause').textContent = paused ? 'Resume tracking' : 'Pause tracking'
  $('pause').onclick = async () => {
    await local.set({ paused: !paused })
    location.reload()
  }
  $('recent').textContent = 'Last sync · ' + (sync ? new Date(sync).toLocaleString() : 'None')
  for (let v of visits)
    $('recent').append(
      document.createElement('br'),
      v.site + ' · ' + new Date(v.time).toLocaleString(),
    )
  $('disconnect').onclick = () =>
    attempt(async () => {
      $('disconnect').disabled = true
      await local.clear()
      await chrome.storage.session.clear()
      for (let domain of Object.keys(sites))
        await chrome.permissions.remove({ origins: origins(domain) }).catch(() => false)
      try {
        await call(token, 'revoke', 'DELETE')
      } catch (e) {
        if (e.message !== 'Key expired or revoked')
          await local.set({ error: 'Disconnected locally. Revoke the key in your dashboard.' })
      }
      location.reload()
    })
  attempt(async () => {
    let plans = await call(token, 'targets')
    if (!plans.length) $('sites').textContent = 'Add a supported website domain to an active plan.'
    for (let p of plans) {
      let label = document.createElement('label'),
        box = document.createElement('input')
      box.type = 'checkbox'
      box.checked = sites[p.domain] === p._id
      box.onchange = async () => {
        let permission = { origins: origins(p.domain) }
        if (box.checked) {
          try {
            if (
              !(await chrome.permissions.contains(permission)) &&
              !(await chrome.permissions.request(permission))
            ) {
              box.checked = false
              return
            }
          } catch {
            box.checked = false
            $('error').textContent = 'Grant site permission in Chrome to enable this domain.'
            return
          }
          sites[p.domain] = p._id
        } else {
          delete sites[p.domain]
          await chrome.permissions.remove(permission).catch(() => false)
        }
        await local.set({ sites })
        location.reload()
      }
      label.append(box, ' ' + p.name + ' · ' + p.domain)
      $('sites').append(label)
    }
  })
}
