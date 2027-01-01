import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

const origin = 'https://leaklens-dattahotur.vercel.app'
const source = 'apps/chrome-extension'
const output = 'dist/chrome-extension'
await mkdir(output, { recursive: true })
for (const file of ['background.js', 'client.js', 'lens.svg', 'popup.html', 'popup.js'])
  await copyFile(source + '/' + file, output + '/' + file)

const manifest = JSON.parse(await readFile(source + '/manifest.json', 'utf8'))
manifest.name = 'LeakLens Live'
manifest.host_permissions = [origin + '/*']
await writeFile(output + '/manifest.json', JSON.stringify(manifest, null, 2) + '\n')
await writeFile(
  output + '/config.js',
  `export const home = '${origin}'\nexport const endpoint = home + '/api/v1/extension/'\n`,
)
console.log('Load unpacked in Chrome:', output)
