import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { setTimeout as pause } from 'node:timers/promises'
export async function stack(base, web = false) {
  let db = await MongoMemoryServer.create()
  const url = (n) => 'http://127.0.0.1:' + (base + n)
  let children = []
  const stop = async () => {
    children.forEach((c) => c.kill())
    await db.stop()
  }
  let env = {
    ...process.env,
    MONGO_URI: db.getUri(),
    JWT_SECRET: randomBytes(32).toString('hex'),
    INTERNAL_KEY: randomBytes(32).toString('hex'),
    AUTH_URL: url(1),
    SUB_URL: url(2),
    ANALYTICS_URL: url(3),
    GATEWAY_URL: url(0),
    WEB_ORIGIN: 'http://localhost:' + (base + 4),
    BIND: '127.0.0.1',
    VITE_API_URL: '/api/v1',
  }
  for (let [i, name] of [
    'api-gateway',
    'auth-service',
    'subscription-service',
    'analytics-service',
    ...(web ? ['web'] : []),
  ].entries()) {
    let child = spawn(
      process.execPath,
      i === 4
        ? ['node_modules/vite/bin/vite.js', 'apps/web', '--port', String(base + 4), '--strictPort']
        : ['services/' + name + '/server.js'],
      { env: { ...env, PORT: base + i }, stdio: ['ignore', 'ignore', 'inherit'] },
    )
    children.push(child)
  }
  for (let n = 0; n < 150; n++) {
    await pause(200)
    if (children.some((c) => c.exitCode !== null)) break
    if (
      await fetch(url(0) + '/ready')
        .then((r) => r.ok)
        .catch(() => false)
    )
      return { stop, origin: env.WEB_ORIGIN, url: url(0) }
  }
  await stop()
  throw Error('Test stack failed to start')
}
