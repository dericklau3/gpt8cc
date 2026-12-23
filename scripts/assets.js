import { homePolicy } from './google-tag.js'
import { optimize } from './optimize.js'
import { generatePages } from './seo.js'
import { extname } from 'node:path'
import { lstatSync } from 'node:fs'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

// 开发和打包共用公开文件清单，工作区、配置和隐藏文件不进入站点。
export async function assets() {
  const files = new Map()
  const paths = new Bun.Glob('**/*').scanSync({ cwd: 'public', onlyFiles: true })
  for (const path of [...paths].sort()) {
    if (path === '_headers') continue
    const name = 'public/' + path
    const type = types[extname(path)] || (path.endsWith('-LICENSE') && 'text/plain')
    if (!type || !lstatSync(name).isFile()) throw new Error('请检查公开文件 ' + name)
    files.set('/' + path, [type, Bun.file(name)])
  }
  return optimize(await generatePages(files))
}

export async function securityHeaders() {
  const [scope, ...lines] = (await Bun.file('public/_headers').text()).trim().split('\n')
  if (scope.trim() !== '/*') throw new Error('安全响应头必须覆盖整个站点')
  const headers = new Headers()
  for (const line of lines) {
    const i = line.indexOf(':')
    if (i < 1) throw new Error('无效的响应头配置')
    headers.set(line.slice(0, i).trim(), line.slice(i + 1).trim())
  }
  const policy = Object.fromEntries(headers)
  return { policy, homeCsp: homePolicy(policy['content-security-policy']) }
}
