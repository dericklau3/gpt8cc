import { rm } from 'node:fs/promises'
import { assets } from './assets.js'

const files = await assets()
await rm('dist/pages', { recursive: true, force: true })
for (const [path, [, file]] of files) await Bun.write('dist/pages' + path, file)
await Bun.write('dist/pages/.nojekyll', '')
