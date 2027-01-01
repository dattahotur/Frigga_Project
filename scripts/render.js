import { spawn } from 'node:child_process'

const { PORT, WEB_ORIGIN, INTERNAL_KEY, JWT_SECRET, AUTH_MONGO_URI, SUB_MONGO_URI } = process.env
if (!PORT || !WEB_ORIGIN || !INTERNAL_KEY || !JWT_SECRET || !AUTH_MONGO_URI || !SUB_MONGO_URI)
  throw Error('Missing Render service configuration')

// Only the gateway listens externally. Internal URLs use the shared loopback defaults.
const children = []
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) child.kill('SIGTERM')
}
function start(name, settings) {
  const args = ['--import', './scripts/render-errors.js', 'services/' + name + '/server.js']
  const child = spawn(process.execPath, args, {
    env: { NODE_ENV: 'production', INTERNAL_KEY, SERVICE_NAME: name, ...settings },
    stdio: ['ignore', 'inherit', 'ignore'],
  })
  children.push(child)
  child.once('error', () => stop(1))
  child.once('exit', () => {
    if (!stopping) {
      console.error(name + ' stopped unexpectedly. Check service settings and database access.')
      stop(1)
    }
  })
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
start('auth-service', { MONGO_URI: AUTH_MONGO_URI, JWT_SECRET })
start('subscription-service', { MONGO_URI: SUB_MONGO_URI })
start('analytics-service', {})
start('api-gateway', { PORT, WEB_ORIGIN, BIND: '0.0.0.0' })
