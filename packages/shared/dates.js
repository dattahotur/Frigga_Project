import { cycles, shift } from './catalog.js'
export function occurrence(anchor, months) {
  let date = new Date(anchor)
  let end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0))
  end.setUTCDate(Math.min(date.getUTCDate(), end.getUTCDate()))
  return end.toISOString().slice(0, 10)
}
export function renewals(plans, today) {
  const list = []
  const horizon = shift(today, 366)
  for (let p of plans.filter((p) => p.status === 'Active')) {
    if (p.trial) {
      if (p.trial >= today && p.trial <= horizon)
        list.push({ ...p, date: p.trial, type: 'Trial ends' })
      continue
    }
    let step = cycles[p.cycle],
      a = new Date(p.renewal),
      b = new Date(today)
    let diff = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
    for (let i = Math.max(0, Math.floor(diff / step)) * step; ; i += step) {
      let date = occurrence(p.renewal, i)
      if (date > horizon || (!p.auto && i > 0)) break
      if (date >= today) list.push({ ...p, date, type: p.auto ? 'Renewal' : 'Manual review' })
    }
  }
  return list.sort((x, y) => x.date.localeCompare(y.date))
}
