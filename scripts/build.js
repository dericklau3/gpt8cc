import { isBinaryAsset } from './handler.js'
import { rm } from 'node:fs/promises'
import { assets, securityHeaders } from './assets.js'

const files = []
for (const [path, [type, file]] of await assets()) {
  const data = isBinaryAsset(type)
    ? Buffer.from(await file.arrayBuffer()).toString('base64')
    : await file.text()
  files.push([path, [type, data]])
}

const result = await Bun.build({
  entrypoints: ['./scripts/worker.js'],
  target: 'browser',
  format: 'esm',
  define: {
    SITE_FILES: JSON.stringify(files),
    SITE_HEADERS: JSON.stringify(await securityHeaders()),
  },
})
if (!result.success) throw new AggregateError(result.logs, 'Worker 构建失败')
await rm('dist', { recursive: true, force: true })
await Bun.write('dist/server/index.js', result.outputs[0])
await Bun.write('dist/.openai/hosting.json', Bun.file('.openai/hosting.json'))
console.log('已打包 ' + files.length + ' 个静态文件')
