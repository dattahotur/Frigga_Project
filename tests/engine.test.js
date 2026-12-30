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
