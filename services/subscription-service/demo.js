import { Plan, Event, Budget, input } from './models.js'
import { day, shift, suggestion } from '../../packages/shared/catalog.js'
import { randomUUID } from 'node:crypto'
export async function seed(scope) {
  const today = day()
  await Budget.create({ ...scope, amount: 250000 })
  await Promise.all(
    [
      ['Netflix', 649, 2, 1, 6],
      ['Spotify', 119, 5, 3, 10],
      ['Amazon Prime', 1499, 18, 43, 1, 'Yearly'],
      ['ChatGPT', 1999, 9, 2, 8],
      ['Canva', 499, 3, 4, 1, 'Monthly', true],
      ['Google One', 390, 15, 72, 1, 'Quarterly'],
      ['Notion', 650, 23, 21, 1],
      ['YouTube Premium', 149, 6, 16, 2],
    ].map(async ([name, amount, due, last, count, cycle = 'Monthly', trial = false]) => {
      let renewal = shift(today, due)
      let p = await Plan.create({
        ...scope,
        ...input.parse({
          ...suggestion(name),
          amount: amount * 100,
          cycle,
          start: shift(today, -100),
          renewal,
          trial: trial ? renewal : null,
        }),
      })
      await Event.insertMany(
        Array.from({ length: count }, (_, i) => ({
          ...scope,
          plan: p.id,
          eventId: randomUUID(),
          time: new Date(Date.now() - (last + i) * 86400000),
          source: i % 2 || !p.domain.match(/netflix|spotify|chatgpt/) ? 'Manual' : 'Browser',
        })),
      )
    }),
  )
}
