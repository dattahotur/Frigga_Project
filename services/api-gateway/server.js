import {
  appFor,
  auth,
  analytics,
  subs,
  request,
  serve,
  env,
  ok,
  fail,
} from '../../packages/shared/http.js'
import cors from 'cors'
import cookies from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
const app = appFor('gateway'),
  origin = new URL(env.WEB_ORIGIN).origin
if (env.NODE_ENV === 'production' && !origin.startsWith('https://')) throw Error('HTTPS required')
if (env.TRUST_PROXY) app.set('trust proxy', Number(env.TRUST_PROXY))
const limit = (limit) =>
  rateLimit({ windowMs: 60000, limit, handler: () => fail(429, 'Too many requests. Try later.') })
app.use(cors({ origin, credentials: true }), cookies(), limit(300))
app.get('/ready', async (q, r) =>
  ok(r, await Promise.all([auth, subs, analytics].map((url) => request(q, url + '/health')))),
)
app.use(['/api/v1/auth/register', '/api/v1/auth/login', '/api/v1/demo/start'], limit(15))
app.use('/api/v1', async (q, r) => {
  const path = q.path,
    route = q.method + ' ' + path
  if (!/^\/[a-z0-9/-]+$/.test(path) || path.includes('//')) fail(404, 'Invalid endpoint')
  const extension =
    ['GET /extension/targets', 'POST /extension/usage', 'DELETE /extension/revoke'].includes(
      route,
    ) && q.get('authorization')?.startsWith('Bearer ')
  if (
    !extension &&
    q.method !== 'GET' &&
    (q.get('origin') !== origin || q.get('x-leaklens') !== '1')
  )
    fail(403, 'Check allowed origin')
  const setSession = (data) => {
    r.cookie('ll', data.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https:'),
      maxAge: data.user.expires ? 7200000 : 604800000,
    })
    return ok(r, data.user)
  }
  if (['POST /auth/register', 'POST /auth/login', 'POST /demo/start'].includes(route)) {
    let data = await request(q, auth + path, 'POST', q.body)
    if (data.user.expires) {
      q.uid = data.user.id
      q.expiry = data.user.expires
      await request(q, subs + '/seed', 'POST')
    }
    return setSession(data)
  }
  if (extension)
    q.uid = await request(q, auth + '/credential', 'POST', {
      token: q.get('authorization').slice(7),
    })
  else {
    if (!q.cookies.ll) fail(401, 'Sign in to continue')
    let user = await request(q, auth + '/verify', 'POST', { token: q.cookies.ll })
    if (route === 'GET /auth/me') return ok(r, user)
    q.uid = user.id
    q.expiry = user.expires
  }
  if (!extension && /^\/extension\/(usage|targets)\/?$/.test(path))
    fail(403, 'Extension token required')
  let target = [
    'POST /auth/logout',
    'PATCH /auth/profile',
    'POST /extension/link',
    'DELETE /extension/revoke',
  ].includes(route)
    ? auth
    : path.startsWith('/analytics/')
      ? analytics
      : /^\/(subscriptions|budget|renewals|dismissals|extension\/(usage|targets))(\/|$)/.test(path)
        ? subs
        : null
  if (!target) fail(404, 'Unknown endpoint')
  let result = await request(q, target + q.url, q.method, q.method === 'GET' ? undefined : q.body)
  if (path === '/auth/profile') return setSession(result)
  if (path === '/auth/logout') r.clearCookie('ll')
  ok(r, result, route === 'POST /subscriptions' ? 201 : 200)
})
await serve(app, 4000)
