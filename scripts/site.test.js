import { createHash } from 'node:crypto'
import { expect, test } from 'bun:test'
import worker from '../dist/server/index.js'
import { assets } from './assets.js'

const serve = (path, method = 'GET') =>
  worker.fetch(new Request(new URL(path, 'https://example.org'), { method }))

test('构建产物逐文件匹配源码，所有页面的静态引用可访问', async () => {
  const files = await assets()
  for (const [path, [, file]] of files) {
    const response = serve(path.replace(/index\.html$/, ''))
    expect(response.status).toBe(200)
    expect(await response.bytes()).toEqual(await file.bytes())
    if (!path.endsWith('.html')) continue
    const html = await file.text()
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(link, 'https://example.org' + path.replace(/index\.html$/, ''))
      if (url.origin === 'https://example.org') expect(serve(url.pathname).status).toBe(200)
    }
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
  }
})

test('仅首页加载一次 Google Tag Manager，页面和响应头允许初始化脚本', async () => {
  const response = serve('/')
  const home = await response.text()
  const src = 'https://www.googletagmanager.com/gtm.js?id=GTM-5BBJXC3W'
  expect(home.split('</head>')[0].split(src)).toHaveLength(2)
  const init = home.split(`<script async src="${src}"></script>`)[1].trimStart().split('</script>')[0].slice('<script>'.length)
  expect(init).toContain("gtag('js', new Date())")
  const hash = createHash('sha256').update(init).digest('base64')
  const meta = home.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]
  const rules = new Map(meta.split('; ').map(rule => {
    const [name, ...sources] = rule.split(' ')
    return [name, sources]
  }))
  expect(rules.get('script-src')).toEqual(rules.get('script-src-elem').slice(0, -1))
  expect(rules.get('script-src-elem')).toEqual([
    "'self'", `'sha256-${hash}'`, 'https://www.googletagmanager.com',
    'https://www.googleadservices.com', 'https://www.google.com',
    'https://googleads.g.doubleclick.net/pagead/',
  ])
  for (const directive of ['img-src', 'connect-src']) {
    const google = rules.get(directive).filter(source => source.startsWith('https://www.google.'))
    expect(new Set(google).size).toBe(187)
    for (const suffix of ['com', 'com.hk', 'com.tw', 'com.sg', 'co.jp', 'co.uk', 'de']) {
      expect(google).toContain(`https://www.google.${suffix}`)
    }
    expect(rules.get(directive)).toContain('https://googleads.g.doubleclick.net')
  }
  expect(rules.get('connect-src')).toContain('https://ad.doubleclick.net')
  expect(rules.get('frame-src')).toEqual(['https://www.googletagmanager.com'])
  expect(response.headers.get('Content-Security-Policy')).toBe(meta + "; frame-ancestors 'none'")
  for (const path of (await assets()).keys()) {
    if (!path.endsWith('.html') || path === '/index.html') continue
    const other = serve(path.endsWith('/index.html') ? path.slice(0,-10) : path)
    expect(await other.text()).not.toContain('googletagmanager.com')
    expect(other.headers.get('Content-Security-Policy')).toContain("script-src 'self';")
    expect(other.headers.get('Content-Security-Policy')).not.toContain('doubleclick.net')
  }
})

test('首页、博客和静态资源路由', async () => {
  expect(serve('/').status).toBe(200)
  expect(serve('/blog').headers.get('Location')).toBe('/blog/')
  expect(serve('/blog/').status).toBe(200)
  expect(serve('/blog/chatgpt-plus-memory-yinsi-guanli').headers.get('Location')).toBe('/blog/chatgpt-plus-memory-yinsi-guanli.html')
  expect(serve('/app.js?v=23').status).toBe(200)
  expect(await serve('/', 'HEAD').text()).toBe('')
})

test('不公开仓库、脚本、配置或备份，拒绝写请求', () => {
  for (const path of ['/.git/config', '/.openai/hosting.json', '/_headers', '/scripts/dev.js', '/package.json', '/backups/']) {
    expect(serve(path).status).toBe(404)
  }
  expect(serve('/', 'POST').status).toBe(405)
})

test('站点地图与所有页面的规范地址、摘要、结构化数据一致', async () => {
  const origin = 'https://gpt8.cc'
  const xml = serve('/sitemap.xml')
  expect(xml.headers.get('Content-Type')).toContain('application/xml')
  const urls = [...(await xml.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1])
  expect(await serve('/robots.txt').text()).toContain('Sitemap: ' + origin + '/sitemap.xml')
  const titles = new Set()
  const summaries = new Set()
  const paths = [...(await assets()).keys()].filter(p => p.endsWith('.html') && p !== '/404.html')
  expect(urls.sort()).toEqual(paths.map(p => origin + p.replace(/index\.html$/, '')).sort())
  for (const url of urls) {
    const path = new URL(url).pathname
    const html = await serve(path).text()
    expect(html.match(/<link rel="canonical"[^>]*>/g)).toEqual([`<link rel="canonical" href="${url}">`])
    expect(html).toContain(`<meta property="og:url" content="${url}">`)
    const title = html.match(/<title>(.+?)<\/title>/)[1]
    const summary = html.match(/<meta name="description" content="([^"]+)">/)[1]
    titles.add(title)
    summaries.add(summary)
    const [page, crumbs] = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
    expect(page.url).toBe(url)
    expect(page.name).toBe(title)
    expect(Bun.escapeHTML(page.description)).toBe(summary)
    if (path !== '/') expect(crumbs.itemListElement.at(-1).item).toBe(url)
    if (path.endsWith('.html')) {
      expect(page['@type']).toBe('BlogPosting')
      expect(page.datePublished).toMatch(/^\d{4}-\d\d-\d\d$/)
    }
  }
  expect(titles.size).toBe(paths.length)
  expect(summaries.size).toBe(paths.length)
})

test('首页仅展示 ChatGPT 和 Claude 的五档月费，所有产品指南仍可访问', async () => {
  const { products, guides } = await import('./products.js')
  const home = await serve('/').text()
  const cards = home.split('id="products">')[1].split('<p class="plan-note">')[0]
  expect([...cards.matchAll(/<h3>(.*?)<\/h3>/g)].map(m => m[1])).toEqual(['ChatGPT', 'Claude'])
  expect([...cards.matchAll(/<strong>(\d+)<\/strong>/g)].map(m => Number(m[1]))).toEqual([148, 730, 191, 770, 1500])
  for (const {slug, brand, tier} of guides) {
    const visible = brand === 'ChatGPT' || brand === 'Claude'
    expect(cards.includes(`href="${slug}/"`)).toBe(visible)
    expect(serve('/' + slug + '?a=1').headers.get('Location')).toBe('/' + slug + '/?a=1')
    const html = await serve('/' + slug + '/').text()
    expect(html).toContain('前往第三方店铺')
    for (const [plan,,price] of products.find(p => p.name === brand).tiers) {
      if (tier && tier !== plan) continue
      expect(html).toContain(`<h3>${brand} ${plan}</h3><strong>¥${price} / 月</strong>`)
      if (visible) expect(cards).toContain(`<strong>${price}</strong>`)
    }
  }
})

test('别名永久跳转并保留参数，未知页面显示 404 且不进入索引', async () => {
  for (const [from,to] of [['/index.html','/'],['/blog/claude/index.html','/blog/claude/'],['/blog/claude','/blog/claude/']]) {
    const response = serve(from+'?from=test')
    expect(response.status).toBe(308)
    expect(response.headers.get('Location')).toBe(to+'?from=test')
  }
  const missing = serve('/blog/missing/page')
  expect(missing.status).toBe(404)
  expect(await missing.text()).toContain('content="noindex"')
  expect(await serve('/missing','HEAD').text()).toBe('')
  expect(await serve('/sitemap.xml').text()).not.toContain('/404.html')
})

test('分类、文章、发布日期、站内导航和参考资料完整', async () => {
  const { articles,topics } = await import('./articles.js')
  const blog = await serve('/blog/').text()
  const sitemap = await serve('/sitemap.xml').text()
  for (const slug of Object.keys(topics)) {
    expect(blog).toContain(`href="${slug}/"`)
    const html = await serve('/blog/'+slug+'/').text()
    expect(html.match(/class="card"/g).length).toBeGreaterThanOrEqual(2)
  }
  for (const post of articles) {
    const path = '/blog/'+post.id+'.html'
    const html = await serve(path).text()
    expect(html).toContain('官方参考资料')
    expect(html).toContain('"author":{"@type":"Organization"')
    expect(html).toContain('延伸阅读')
    expect(sitemap).toContain(path+'</loc><lastmod>'+(post.updated || post.date)+'</lastmod>')
  }
  const pending = ['/']
  const seen = new Set()
  while (pending.length) {
    const path = pending.pop()
    if (seen.has(path)) continue
    seen.add(path)
    const html = await serve(path).text()
    for (const [,href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      const url = new URL(href,'https://gpt8.cc'+path)
      if (url.origin === 'https://gpt8.cc') pending.push(url.pathname)
    }
  }
  expect([...seen].sort()).toEqual([...sitemap.matchAll(/<loc>https:\/\/gpt8\.cc([^<]+)<\/loc>/g)].map(m=>m[1]).sort())
})

test('站内样式脚本带内容指纹，只有带指纹的资源长期缓存', async () => {
  for (const path of ['/','/blog/']) {
    const html = await serve(path).text()
    const urls = [...html.matchAll(/(?:href|src)="([^"]+\.(?:js|css))"/g)]
    expect(urls).toHaveLength(2)
    for (const [,src] of urls) {
      const url = new URL(src,'https://gpt8.cc'+path)
      const response = serve(url.pathname)
      const hash = Bun.hash(await response.text()).toString(16).padStart(16,'0')
      expect(src).toContain('-'+hash+'.')
      expect(response.headers.get('Cache-Control')).toContain('immutable')
    }
  }
  for (const path of ['/','/app.js','/sitemap.xml','/blog/']) {
    expect(serve(path).headers.get('Cache-Control')).toBe('no-cache')
  }
})

test('首页对话保留主题跳转，滚动区只显示时间和对话', async () => {
  const html = await serve('/').text()
  const section = html.split('<section id="scenarios"')[1].split('<section id="faq"')[0]
  expect(section).toContain('<strong>会员充值反馈</strong>')
  expect(section).not.toContain('chat-toggle')
  expect(section.match(/class="chat-logo" src="assets\/brand\.svg/g)).toHaveLength(4)
  expect(section.match(/<small>gpt8\.cc 客服<\/small>/g)).toHaveLength(4)
  for (const name of ['林先生','周女士','陈先生','许女士']) {
    expect(section).toContain('>'+name[0]+'</b><div><small>'+name+'</small>')
  }
  expect(section.match(/class="chat-line reply"/g)).toHaveLength(4)
  for (const key of ['plans','pay','code','order']) {
    expect(section).toContain(`href="#case-${key}"`)
    expect(section.split(`id="case-${key}"`)).toHaveLength(2)
  }
  const stream = section.split('<div id="chat-stream"')[1].split('<div class="chat-bottom">')[0]
  expect(stream.match(/<time>\d\d:\d\d<\/time>/g)).toHaveLength(4)
  expect(stream).not.toContain('<a ')
  expect(stream).not.toContain('<h3>')
  expect(section).toContain('href="contact/"')
  expect(html).not.toContain('"@type":"Review"')
})

test('全站图标声明与实际 PNG、ICO 尺寸一致', async () => {
  const icons = new Map([['/apple-touch-icon.png',180]])
  for (const n of [48,96,192]) icons.set(`/favicon-${n}x${n}.png`,n)
  for (const [path, size] of icons) {
    const response = serve(path)
    expect(response.headers.get('Content-Type')).toBe('image/png')
    const png = Buffer.from(await response.arrayBuffer())
    expect(png.readUInt32BE(16)).toBe(size)
    expect(png.readUInt32BE(20)).toBe(size)
  }
  const response = serve('/favicon.ico')
  expect(response.headers.get('Content-Type')).toBe('image/x-icon')
  const ico = Buffer.from(await response.arrayBuffer())
  expect(ico.readUInt16LE(2)).toBe(1)
  expect(ico.readUInt16LE(4)).toBe(3)
  for (const [i,n] of [16,32,48].entries()) {
    const offset = ico.readUInt32LE(6 + 16*i + 12)
    expect(ico.readUInt32BE(offset+16)).toBe(n)
    expect(ico.readUInt32BE(offset+20)).toBe(n)
  }
  for (const [path,[type,file]] of await assets()) {
    if (!type.startsWith('text/html')) continue
    const head = (await file.text()).split('</head>')[0]
    expect(head.match(/<link rel="icon"/g)).toHaveLength(4)
    expect(head).toContain('href="/favicon.ico"')
    for (const [url,n] of icons) {
      expect(head).toContain(`sizes="${n}x${n}" href="${url}"`)
    }
    expect(head).toContain('rel="apple-touch-icon"')
  }
})
