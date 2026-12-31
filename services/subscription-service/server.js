import { appFor, ok, fail, serve } from '../../packages/shared/http.js'
import { Plan, Event, Budget, Dismiss, input, money } from './models.js'
import { day, domains, shift } from '../../packages/shared/catalog.js'
import { renewals } from '../../packages/shared/dates.js'
import { seed } from './demo.js'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
const app = appFor('subscriptions'),
  id = z.string().regex(/^[0-9a-f]{24}$/)
const scope = (q) => ({ owner: q.uid, expires: q.expiry })
const owner = (q) => ({ owner: q.uid })
const find = async (q, value = q.params.id) => {
  let p = await Plan.findOne({ ...owner(q), _id: id.parse(value) }).lean()
  if (!p) fail(404, 'Subscription not found')
  return p
}
app.post('/seed', async (q, r) => {
  if (!q.expiry) fail(403, 'Demo only')
  await seed(scope(q))
  ok(r, true)
})
app.get('/subscriptions', async (q, r) => {
  let { page, limit, search, status, sort } = z
    .strictObject({
      page: z.coerce.number().int().min(1).max(100000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().max(60).optional(),
      status: z.enum(['Cancelled', 'Active']).optional(),
      sort: z.enum(['name', 'amount', 'renewal']).default('name'),
    })
    .parse(q.query)
  let filter = owner(q)
  if (search) filter.name = { $regex: RegExp.escape(search), $options: 'i' }
  if (status) filter.status = status
  ok(r, {
    items: await Plan.find(filter)
      .sort({ [sort]: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    total: await Plan.countDocuments(filter),
  })
})
app.post('/subscriptions', async (q, r) =>
  ok(r, await Plan.create({ ...scope(q), ...input.parse(q.body) }), 201),
)
app.get('/subscriptions/:id', async (q, r) => ok(r, await find(q)))
app.patch('/subscriptions/:id', async (q, r) => {
  let p = await find(q)
  let fields = Object.fromEntries(Object.keys(input.shape).map((k) => [k, p[k]]))
  let update = input.parse({ ...fields, ...z.record(z.string(), z.unknown()).parse(q.body) })
  if (update.status === 'Active' && p.status === 'Cancelled') update.activated = day()
  await Plan.updateOne({ ...owner(q), _id: p._id }, update)
  ok(r, await find(q))
})
app.delete('/subscriptions/:id', async (q, r) => {
  let p = await find(q)
  await Plan.deleteOne({ ...owner(q), _id: p._id })
  await Event.deleteMany({ ...owner(q), plan: q.params.id })
  ok(r, true)
})
app.get('/subscriptions/:id/usage', async (q, r) => {
  await find(q)
  ok(
    r,
    await Event.find({ ...owner(q), plan: q.params.id })
      .sort({ time: -1 })
      .limit(100),
  )
})
app.post(['/subscriptions/:id/usage', '/extension/usage'], async (q, r) => {
  let browser = !q.params.id
  let shape = z.strictObject({
    eventId: z.uuid().default(() => randomUUID()),
    time: z.iso.datetime().default(() => new Date().toISOString()),
  })
  let b = (
    browser
      ? shape.extend({
          plan: id,
          domain: z.enum(domains),
          eventId: z.uuid(),
          time: z.iso.datetime(),
        })
      : shape
  ).parse(q.body || {})
  let p = await find(q, b.plan || q.params.id)
  if (
    p.status !== 'Active' ||
    (browser && p.domain !== b.domain) ||
    Date.parse(b.time) > Date.now() ||
    day(b.time) < p.start
  )
    fail(400, 'Check usage date, service and status')
  let result = await Event.updateOne(
    { ...owner(q), eventId: b.eventId },
    {
      $setOnInsert: {
        ...scope(q),
        plan: String(p._id),
        time: b.time,
        source: browser ? 'Browser' : 'Manual',
      },
    },
    { upsert: true },
  )
  ok(r, { recorded: !!result.upsertedCount })
})
app.get('/extension/targets', async (q, r) =>
  ok(
    r,
    await Plan.find({ ...owner(q), status: 'Active', domain: { $in: domains } }, 'name domain'),
  ),
)
app.get('/budget', async (q, r) => ok(r, await Budget.findOne(owner(q))))
app.put('/budget', async (q, r) =>
  ok(
    r,
    await Budget.findOneAndUpdate(
      owner(q),
      { ...scope(q), ...z.strictObject({ amount: money }).parse(q.body) },
      { upsert: true, returnDocument: 'after' },
    ),
  ),
)
app.post('/dismissals', async (q, r) => {
  let key = z
    .string()
    .regex(/^[a-f0-9]{24}(-[a-f0-9]{24})?$/)
    .parse(q.body?.key)
  await Dismiss.updateOne({ ...owner(q), key }, scope(q), { upsert: true })
  ok(r, true)
})
app.get('/renewals', async (q, r) => ok(r, renewals(await Plan.find(owner(q)).lean(), day())))
app.get('/snapshot', async (q, r) => {
  const recent = { $gte: ['$time', new Date(shift(day(), -29) + 'T00:00:00+05:30')] }
  let filter = owner(q)
  let [plans, events, budget, dismissed] = await Promise.all([
    Plan.find(filter).lean(),
    Event.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$plan',
          last: { $max: '$time' },
          count: { $sum: 1 },
          uses: { $sum: { $cond: [recent, 1, 0] } },
          browser: { $sum: { $cond: [{ $and: [recent, { $eq: ['$source', 'Browser'] }] }, 1, 0] } },
        },
      },
    ]),
    Budget.findOne(filter),
    Dismiss.distinct('key', filter),
  ])
  ok(r, { plans, events, budget: budget?.amount || 0, dismissed })
})
await serve(app, 4002, 'subscriptions')
