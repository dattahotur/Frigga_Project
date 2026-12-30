import { stack } from './stack.js'
let { stop } = await stack(5300, true)
process.on('SIGTERM', async () => {
  await stop()
  process.exit()
})
process.on('SIGINT', async () => {
  await stop()
  process.exit()
})
