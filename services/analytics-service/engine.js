import { cycles, day, shift } from '../../packages/shared/catalog.js'
import { renewals } from '../../packages/shared/dates.js'
export const thresholds = [7, 30, 60]
const sum = (items) => items.reduce((n, p) => n + p.monthly, 0)
export const normalize = (p) => Math.round(p.amount / cycles[p.cycle])
export function classify(days, age) {
  if (days == null || days < 0 || days > age) return age <= 7 ? 'Insufficient History' : 'Unknown'
  return days <= thresholds[0]
    ? 'Recently Used'
    : days <= thresholds[1]
      ? 'Underused'
      : days <= thresholds[2]
        ? 'Rarely Used'
        : 'Inactive'
}
export function analyze({ plans, events = [], budget = 0, dismissed = [] }, today = day()) {
  const history = new Map(events.map((e) => [e._id, e]))
  let items = plans.map((p) => {
    let e = history.get(p._id),
      last = e ? day(e.last) : null
    let days = last ? (Date.parse(today) - Date.parse(last)) / 86400000 : null
    let age = (Date.parse(today) - Date.parse(p.activated || p.start)) / 86400000
    let usage = classify(days, age)
    let uses = e?.uses || 0,
      isPaid = !p.trial && p.status === 'Active',
      monthly = isPaid ? normalize(p) : 0
    return {
      ...p,
      monthly,
      last,
      days,
      usage,
      uses,
      browser: e?.browser || 0,
      count: e?.count || 0,
      perUse: uses && isPaid ? Math.round(monthly / uses) : null,
    }
  })
  let active = items.filter((p) => p.status === 'Active'),
    paid = active.filter((p) => !p.trial),
    monthly = sum(paid)
  let overlaps = [],
    targets = new Set(),
    hidden = new Set(dismissed)
  let sets = paid.map((p) => new Set(p.benefits.map((b) => b.toLowerCase())))
  paid.forEach((a, i) =>
    paid.slice(i + 1).forEach((b, k) => {
      let x = sets[i],
        y = sets[i + k + 1],
        shared = [...x].filter((s) => y.has(s))
      let key = [a._id, b._id].sort().join('-')
      if (!shared.length || hidden.has(key)) return
      // Resolve exact ties by ID so input order cannot change the savings total.
      let difference = a.uses - b.uses || a.monthly - b.monthly
      let target = difference < 0 || (difference === 0 && a._id > b._id) ? a : b
      targets.add(target._id)
      overlaps.push({
        key,
        a: a.name,
        b: b.name,
        shared,
        uniqueA: [...x].filter((s) => !y.has(s)),
        uniqueB: [...y].filter((s) => !x.has(s)),
        combined: a.monthly + b.monthly,
        saving: target.monthly,
        target: target.name,
      })
    }),
  )
  let leaks = [],
    categories = {},
    idle = 0,
    duplicate = 0,
    low = 0,
    known = 0
  let dates = renewals(active, today)
  for (let p of paid) {
    categories[p.category] = (categories[p.category] || 0) + p.monthly
    let reasons = []
    if (['Inactive', 'Rarely Used'].includes(p.usage)) {
      idle += p.monthly
      reasons.push(p.days + ' days since use')
    } else if (targets.has(p._id)) duplicate += p.monthly
    if (p.usage === 'Underused') {
      low++
      reasons.push(
        '' + p.uses + ' recorded visit(s) in 30 days · last used ' + p.days + ' days ago',
      )
    }
    if (p.perUse >= 30000 && p.uses <= 2) reasons.push('High cost per use (₹300 or more)')
    if (targets.has(p._id)) reasons.push('Shared benefits')
    if (reasons.length && dates.some((d) => d._id === p._id && d.date <= shift(today, 7)))
      reasons.push('Due within a week')
    if (!['Unknown', 'Insufficient History'].includes(p.usage)) known++
    if (reasons.length && !hidden.has(p._id)) leaks.push({ ...p, reasons })
  }
  let factors = {
    'Rare or inactive': Math.round((40 * idle) / (monthly || 1)),
    Overlap: Math.round((20 * duplicate) / (monthly || 1)),
    'Over budget': budget
      ? Math.min(20, Math.max(0, Math.round((20 * (monthly - budget)) / budget)))
      : 0,
    Underused: Math.round((20 * low) / (paid.length || 1)),
  }
  let score = Math.max(0, 100 - Object.values(factors).reduce((a, b) => a + b, 0))
  let coverage = Math.round((100 * known) / (paid.length || 1))
  let health = {
    score,
    factors,
    coverage,
    limited: coverage < 70 || known < 3,
    label:
      score >= 90
        ? 'Excellent'
        : score >= 75
          ? 'Good'
          : score >= 50
            ? 'Needs Improvement'
            : score >= 25
              ? 'Poor'
              : 'Critical',
  }
  return {
    today,
    items,
    monthly,
    annual: monthly * 12,
    active: active.length,
    leaks,
    overlaps,
    savings: sum(leaks),
    categories,
    health,
    budget,
    balance: budget - monthly,
    percent: budget ? Math.round((100 * monthly) / budget) : 0,
    dates,
  }
}
export function simulate(data, ids) {
  let selected = new Set(ids),
    saving = sum(data.items.filter((p) => selected.has(p._id)))
  return {
    saving,
    after: data.monthly - saving,
    reduction: data.monthly ? Math.round((100 * saving) / data.monthly) : 0,
    annual: saving * 12,
  }
}
