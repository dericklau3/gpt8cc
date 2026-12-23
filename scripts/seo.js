import { addGoogleTag } from './google-tag.js'
import { header, knowledgePages, catalog, buyingGuide, informationPages, infoLinks } from './content.js'
import { products, guides } from './products.js'

const icons = `<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="/favicon.ico">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`

const origin = 'https://gpt8.cc'
const escape = Bun.escapeHTML
const link = guide => `<a href="../${guide.slug}/">${guide.name} 套餐</a>`
const productLinks = list => `<div class="product-links">${list.map(link).join('')}</div>`

function metadata(html, path, description, type, date, updated) {
  const title = html.match(/<title>(.*?)<\/title>/)[1]
  const url = origin + path
  const publisher = { '@type': 'Organization', name: 'GPT8.cc', url: origin + '/' }
  const page = { '@type': type, name: title, url, description, inLanguage: 'zh-CN', publisher }
  if (date) Object.assign(page, {
    author: publisher, dateModified: updated, headline: html.match(/<h1>(.*?)<\/h1>/)[1], datePublished: date, mainEntityOfPage: url,
  })
  const graph = [page]
  if (path !== '/') {
    const crumbs = [['首页', '/']]
    if (date || path.startsWith('/blog/') && path !== '/blog/') crumbs.push(['AI 会员知识库', '/blog/'])
    crumbs.push([title.split(' | ')[0].split(' · ')[0], path])
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, route], i) => ({
        '@type': 'ListItem', position: i + 1, name, item: origin + route,
      })),
    })
  }
  const json = JSON.stringify({'@context':'https://schema.org', '@graph':graph}).replaceAll('<','\\u003c')
  const prefix = '../'.repeat(path.split('/').length - 2)
  html = html.replace('</footer>', infoLinks(prefix)+'</footer>')
  return html.replaceAll('href="../../index.html', 'href="../../').replaceAll('href="../index.html', 'href="../').replaceAll('href="index.html"', 'href="./"')
    .replace('</head>', () => `
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${date ? 'article' : 'website'}">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GPT8.cc">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<script type="application/ld+json">${json}</script>
</head>`)
}

function renderHome(html, posts) {
  const template = id => html.match(new RegExp(`<template id="${id}">([\\s\\S]*?)</template>`))[1]
  const card = template('product-card')
  const feature = template('feature')
  const cards = products.filter(p => !p.hideCard).map(({ name, logo, tiers, default: initial }, index) => {
    const tabs = tiers.map(([plan], i) =>
      `<button class="tier-option${i === initial ? ' active' : ''}" aria-label="${plan}" aria-pressed="${i === initial}">${plan.replace(/^Google AI /,'')}</button>`)
    const panels = tiers.map(([plan, description, price, features], i) => {
      const guide = guides.find(g => g.brand === name && (!g.tier || g.tier === plan))
      return `<div class="tier-panel"${i === initial ? '' : ' hidden'}>
        <a href="${guide.slug}/">${name} ${plan} 开通指南 →</a>
        <p>${description}</p><div class="price">¥<strong>${price}</strong><small>/ 月</small></div>
        <ul>${features.map(text => feature.replace('</li>', text + '</li>')).join('')}</ul></div>`
    })
    return card.replace('<article>', index ? '<article>' : '<article><span class="hot">热门</span>')
      .replace('<h3></h3>', `<h3>${name}</h3>`)
      .replace('class="logo"><img', `class="logo ${logo} ${logo === 'grok' ? 'dark' : logo === 'chatgpt-favicon' ? 'chatgpt-logo' : ''}"><img src="assets/${logo}.svg"`)
      .replace('<div class="tiers"></div>', `<div class="tiers" aria-label="${name} 会员档位">${tabs.join('')}</div>`)
      .replace('<!-- panels -->', panels.join(''))
  })
  const picks = [
    ['开通流程','chatgpt-plus-guonei-chongzhi-2026-wanzheng-zhinan'],
    ['套餐对比','gpt-pro-he-plus-qubie'],
    ['订单售后','chatgpt-plus-shouhou-goutong-qingdan'],
  ]
  const links = picks.map(([label, slug]) =>
    `<a href="blog/${slug}.html"><small>${label}</small>${posts.get(slug).title}</a>`)
  return html.replace(/<template id="(?:product-card|feature)">[\s\S]*?<\/template>/g, '')
    .replace('<!-- cards -->', cards.join(''))
    .replace('<!-- guides -->', `<section class="wrap block"><div class="heading"><h2>会员开通与使用指南</h2><a href="blog/">全部文章 →</a></div><div class="reading">${links.join('')}</div></section>`)
}

function landing(guide, blog, home, posts) {
  const {name, slug, brand, tier, intro, question, advice, check, related} = guide
  const product = products.find(p => p.name === brand)
  const shop = home.match(/<a class="btn" href="(https:[^"]+)"[^>]*>立即购买/)[1]
  const offers = product.tiers.filter(([plan]) => !tier || tier === plan)
    .map(([plan, description, price, features]) => `
      <section><h3>${brand} ${plan}</h3><strong>¥${price} / 月</strong><p>${description}</p>
      <ul>${features.map(text => `<li>${text}</li>`).join('')}</ul>
      <a href="${shop}" target="_blank" rel="noopener noreferrer">前往第三方店铺</a></section>`)
  const tutorials = [...posts.values()].filter(p => p.sections && p.tags[0] === brand.toLowerCase())
  const ids = [...related,...tutorials.map(p=>p.id)]
  return `${header(blog,name+' 充值与开通指南、套餐价格')}<main class="wrap membership">
    <div class="crumb"><a href="../">首页</a> / ${name}</div>
    <h1>${name} 充值与开通指南</h1><p>${intro}</p>
    <h2>套餐与参考月费</h2><div class="offers">${offers.join('')}</div>
    <p>GPT8.cc 提供选购指引。实际价格、权益、有效期和退款条件以第三方店铺的商品说明及结账页为准。</p>
    <h2>${question}</h2><p>${advice}</p>
    <h2>如何开通或续费？</h2><ol><li>${check}</li>
    <li>进入店铺，选择 ${name} 对应商品，核对订阅周期、交付方式和实付金额，保存订单号。</li>
    <li>按订单说明完成开通，在原账号的订阅页面核对档位和到期日。若未到账，请先联系店铺核查订单，避免重复付款。</li></ol>
    ${buyingGuide(guide,product)}
    <section class="more"><h2>相关阅读</h2>${ids.map(id => `<a href="../blog/${id}.html">${posts.get(id).title}</a>`).join('')}</section>
    <h2>其他会员套餐</h2>${productLinks(guides.filter(g => g.slug !== slug))}
    </main><footer>© GPT8.cc · <a href="../#faq">常见问题</a> · <a href="../blog/">会员知识库</a></footer></body></html>`
}

// 只转换 HTML。图片等资源在生成页面时保持为惰性文件引用。
export async function generatePages(files) {
  const urls = []
  function put(path, content, type) {
    if (type === 'text/html') {
      content = content.replace(/<link rel="icon"[^>]*>/g, '').replace('</head>', icons + '\n</head>')
    }
    files.set(path, [type + '; charset=utf-8', new File([content], path)])
  }
  function page(path, html, description, type, date, updated) {
    const modified = updated || date
    urls.push(`  <url><loc>${origin + path}</loc>${modified ? '<lastmod>'+modified+'</lastmod>' : ''}</url>`)
    put(path.endsWith('/') ? path + 'index.html' : path, metadata(html, path, description, type, date, updated), 'text/html')
  }
  const home = await files.get('/index.html')[1].text()
  const blog = await files.get('/blog/index.html')[1].text()
  const posts = catalog(blog)
  const index = await knowledgePages(files, blog, posts, page)
  informationPages(home,blog,page,put)
  page('/', addGoogleTag(renderHome(home,posts)), '查看 ChatGPT、Claude、Gemini、Grok 的会员套餐、参考月费和购买渠道，了解开通流程、自助兑换及订单常见问题。', 'WebSite')
  page('/blog/', index,
    '查找 ChatGPT Plus 开通、续费与售后教程，比较 AI 会员套餐，学习文件分析、搜索、编程与隐私管理。', 'CollectionPage')
  for (const guide of guides) page('/' + guide.slug + '/', landing(guide,blog,home,posts), guide.intro, 'WebPage')
  put('/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, 'text/plain')
  put('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.sort().join('\n')}
</urlset>\n`, 'application/xml')
  return files
}
