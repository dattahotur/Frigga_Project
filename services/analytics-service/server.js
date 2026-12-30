import { appFor, ok, request, serve, subs } from '../../packages/shared/http.js'
import { analyze, simulate } from './engine.js'
import { z } from 'zod'
let app = appFor('analytics')
const dashboard = async (q) => analyze(await request(q, subs + '/snapshot'))
for (let [path, key] of Object.entries({
  dashboard: '',
  leaks: 'leaks',
  'health-score': 'health',
  overlaps: 'overlaps',
  usage: 'items',
})) {
  app.get('/analytics/' + path, async (q, r) => {
    let data = await dashboard(q)
    ok(r, key ? data[key] : data)
  })
}
app.post('/analytics/simulate', async (q, r) => {
  let { ids } = z
    .strictObject({ ids: z.array(z.string().regex(/^[0-9a-f]{24}$/)).max(1000) })
    .parse(q.body)
  ok(r, simulate(await dashboard(q), ids))
})
await serve(app, 4003)
