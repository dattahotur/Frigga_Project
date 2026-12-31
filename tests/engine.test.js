import { it, expect } from 'vitest'
import { analyze, normalize, classify, simulate } from '../services/analytics-service/engine.js'
import { occurrence } from '../packages/shared/dates.js'
it.each([
  ['Monthly', 1000],
  ['Quarterly', 333],
  ['Yearly', 83],
])('normalizes %s', (cycle, n) => expect(normalize({ cycle, amount: 1000 })).toBe(n))
it.each([
  [7, 'Recently Used'],
  [8, 'Underused'],
  [30, 'Underused'],
  [31, 'Rarely Used'],
  [60, 'Rarely Used'],
  [61, 'Inactive'],
  [null, 'Unknown'],
  [-1, 'Unknown'],
])('classifies %s', (d, s) => expect(classify(d, 90)).toBe(s))
it('handles new plans', () => expect(classify(null, 3)).toBe('Insufficient History'))
it.each([
  [1, '2024-02-29'],
  [2, '2024-03-31'],
  [13, '2025-02-28'],
])('anchors %i months', (n, s) => expect(occurrence('2024-01-31', n)).toBe(s))
let plan = {
  name: 'A',
  start: '2024-01-01',
  renewal: '2025-01-01',
  status: 'Active',
  _id: 'a',
  cycle: 'Monthly',
  amount: 64900,
  benefits: ['Video'],
}
let data = analyze(
  {
    plans: [
      plan,
      { ...plan, _id: 'b' },
      { ...plan, _id: 'c', trial: '2025-01-09' },
      { ...plan, _id: 'd', status: 'Cancelled' },
    ],
    events: [
      { _id: 'a', uses: 2, last: '2024-12-20' },
      { _id: 'b', last: '2024-04-01' },
    ],
    budget: 100000,
  },
  '2025-01-01',
)
it('excludes trials and cancellations', () => expect(data.monthly).toBe(129800))
it('computes cost per use', () =>
  expect(data.items.map((p) => p.perUse)).toEqual([32450, null, null, null]))
it('overlap and inactivity counted once', () => {
  expect(data.overlaps).toHaveLength(1)
  expect(data.savings).toBe(129800)
  expect(simulate(data, ['a', 'a', 'c']).saving).toBe(64900)
})
it('budget and health', () => {
  expect(data.balance).toBe(-29800)
  expect(data.health.score).toBe(64)
})
it('omits past trial alerts and includes today without charging trials', () => {
  let d = analyze(
    {
      plans: [
        { ...plan, trial: '2024-12-31' },
        { ...plan, _id: 'b', trial: '2025-01-01' },
      ],
    },
    '2025-01-01',
  )
  expect(d.dates.map((p) => p._id)).toEqual(['b'])
  expect(d.monthly).toBe(0)
})
it('handles empty reports with limited confidence', () => {
  let d = analyze({ plans: [] })
  expect(d.health.limited).toBe(true)
  expect(d.percent).toBe(0)
  expect(simulate(d, []).reduction).toBe(0)
})
it('normalizes annual paise and limits inactive spend to one penalty', () => {
  let d = analyze(
    {
      plans: [{ ...plan, cycle: 'Yearly', amount: 149900 }],
      events: [{ _id: 'a', last: '2024-01-01' }],
    },
    '2025-01-01',
  )
  expect([d.monthly, d.annual, d.savings, d.health.score]).toEqual([12492, 149904, 12492, 60])
})
it('keeps unique benefits and ignores unrelated plans', () => {
  let d = analyze({
    plans: [
      plan,
      { ...plan, _id: 'b', benefits: ['video', 'Shopping'] },
      { ...plan, _id: 'c', benefits: ['Notes'] },
    ],
  })
  expect(d.overlaps).toHaveLength(1)
  expect(d.overlaps[0].uniqueB).toEqual(['shopping'])
})
it('projects quarterly month ends and only one manual payment', () => {
  let d = analyze(
    {
      plans: [
        { ...plan, auto: true, cycle: 'Quarterly', renewal: '2024-01-31' },
        { ...plan, _id: 'b', auto: false },
      ],
    },
    '2024-04-01',
  )
  expect(d.dates.filter((p) => p._id === 'a').map((p) => p.date)).toEqual([
    '2024-04-30',
    '2024-07-31',
    '2024-10-31',
    '2025-01-31',
  ])
  expect(d.dates.filter((p) => p._id === 'b')).toHaveLength(1)
})
it('uses the same inclusive 366-day window for trial and paid dates', () => {
  const plans = [
    { ...plan, trial: '2026-01-02' },
    { ...plan, _id: 'b', trial: '2026-01-03' },
    { ...plan, _id: 'c', renewal: '2026-01-03' },
  ]
  expect(analyze({ plans }, '2025-01-01').dates.map((p) => p.date)).toEqual(['2026-01-02'])
})
it('keeps tied overlap savings stable across plan order and counts a shared target once', () => {
  const plans = [
    plan,
    { ...plan, _id: 'b', benefits: ['Music'] },
    { ...plan, _id: 'c', benefits: ['Video', 'Music'] },
  ]
  for (const order of [plans, [...plans].reverse()]) {
    const d = analyze({ plans: order }, '2025-01-01')
    expect(d.overlaps).toHaveLength(2)
    expect(d.savings).toBe(64900)
    expect(simulate(d, ['c', 'c']).saving).toBe(64900)
  }
})
it('distinguishes zero rounded cost from zero usage and rounds half paise up', () => {
  const plans = [1, 6, 18].map((amount, i) => ({
    ...plan, _id: String(i), cycle: 'Yearly', amount,
  }))
  const events = ['0', '1'].map((_id) => ({ _id, last: '2025-01-01', uses: 2 }))
  const d = analyze({ plans, events }, '2025-01-01')
  expect(d.items.map((p) => p.monthly)).toEqual([0, 1, 2])
  expect(d.items.map((p) => p.perUse)).toEqual([0, 1, null])
})
it('combines monthly and yearly spend and ignores pre-reactivation use for classification', () => {
  const plans = [
    { ...plan, amount: 19900, activated: '2024-12-25' },
    { ...plan, _id: 'b', cycle: 'Yearly', amount: 120000, activated: '2024-12-24' },
  ]
  const events = plans.map(({ _id }) => ({ _id, last: '2024-12-23', uses: 1 }))
  const d = analyze({ plans, events }, '2025-01-01')
  expect([d.monthly, d.annual]).toEqual([29900, 358800])
  expect(d.items.map((p) => p.usage)).toEqual(['Insufficient History', 'Unknown'])
})
