import fs from 'node:fs'
import { randomBytes } from 'node:crypto'
if (!fs.existsSync('.env'))
  fs.writeFileSync(
    '.env',
    fs
      .readFileSync('.env.example', 'utf8')
      .replaceAll('GENERATE', () => randomBytes(40).toString('hex')),
    { flag: 'wx' },
  )
