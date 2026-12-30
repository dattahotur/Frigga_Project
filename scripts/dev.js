import './setup.js'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
process.loadEnvFile()
let mongo
if (!process.env.MONGO_URI) {
  mkdirSync('.data', { recursive: true })
  mongo = await MongoMemoryServer.create({
    instance: { dbPath: process.cwd() + '/.data', storageEngine: 'wiredTiger' },
  })
  process.env.MONGO_URI = mongo.getUri()
}
let children = []
let stopping = false
async function stop(code) {
  if (stopping) return
  stopping = true
  children.forEach((p) => p.kill())
  await mongo?.stop({ doCleanup: false })
  process.exit(code)
}
for (let name of [
  'auth-service',
  'subscription-service',
  'analytics-service',
  'api-gateway',
  'web',
]) {
  let child = spawn(
    process.execPath,
    name === 'web'
      ? ['node_modules/vite/bin/vite.js', 'apps/web', '--strictPort']
      : ['services/' + name + '/server.js'],
    { stdio: 'inherit' },
  )
  children.push(child)
  child.on('exit', (code) => stop(code || 0))
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
