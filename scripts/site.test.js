import { expect, test } from 'bun:test'
import worker from '../dist/server/index.js'
import { assets } from './assets.js'

const serve = (path, method = 'GET') =>
  worker.fetch(new Request(new URL(path, 'https://example.org'), { method }))

test('构建产物逐文件匹配源码，所有页面的静态引用可访问', async () => {
  const files = assets()
  for (const [path, [, file]] of files) {
    const response = serve(path)
    expect(response.status).toBe(200)
    expect(await response.bytes()).toEqual(await file.bytes())
    if (!path.endsWith('.html')) continue
    const html = await file.text()
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(link, 'https://example.org' + path)
      if (url.origin === 'https://example.org') expect(serve(url.pathname).status).toBe(200)
    }
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
  }
})

test('首页、博客和静态资源路由', async () => {
  expect(serve('/').status).toBe(200)
  expect(serve('/blog').headers.get('Location')).toBe('/blog/')
  expect(serve('/blog/').status).toBe(200)
  expect(serve('/blog/chatgpt-plus-memory-yinsi-guanli').status).toBe(200)
  expect(serve('/app.js?v=23').status).toBe(200)
  expect(await serve('/', 'HEAD').text()).toBe('')
})

test('不公开仓库、脚本、配置或备份，拒绝写请求', () => {
  for (const path of ['/.git/config', '/.openai/hosting.json', '/_headers', '/scripts/dev.js', '/package.json', '/backups/']) {
    expect(serve(path).status).toBe(404)
  }
  expect(serve('/', 'POST').status).toBe(405)
})
