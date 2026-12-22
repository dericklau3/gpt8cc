import { articles, sources, topics } from './articles.js'
import { guides } from './products.js'

const information = {
  about:['关于我们','了解 GPT8.cc 的服务范围、第三方平台身份及购买流程。'],
  contact:['联系我们','查看 GPT8.cc 客服时间、联系入口和订单查询需要准备的材料。'],
  terms:['服务条款','查看 GPT8.cc 的服务说明、下单和交付规则、售后处理及用户责任。'],
  privacy:['隐私政策','了解本站访问数据、外部支付和订单信息的处理说明与联系渠道。'],
  refund:['退款与售后','查询会员开通失败、兑换异常及已交付订单的售后规则和联系方法。'],
}

export function infoLinks(prefix) {
  return '<div class="info-links">' + Object.entries(information).map(([id,[name]]) =>
    `<a href="${prefix}${id}/">${name}</a>`).join('') + '</div>'
}

export function header(blog, title, depth = 1) {
  const root = '../'.repeat(depth)
  return blog.slice(0, blog.indexOf('<main'))
    .replace(/<title>.*?<\/title>/, `<title>${title} | GPT8.cc</title>`)
    .replaceAll('src="../', `src="${root}`)
    .replaceAll('href="../', `href="${root}`)
    .replace('href="blog.css"', `href="${root}blog/blog.css"`)
    .replace('href="index.html" class="active"', `href="${root}blog/"`)
}

export function informationPages(home, blog, page, put) {
  const template = id => home.split(`<template id="${id}-content">`)[1].split('</template>')[0]
  const terms = template('terms')
  const bodies = {
    about:template('about'), terms, privacy:template('privacy'),
    refund:terms.match(/<h3>五、退款与售后<\/h3>([\s\S]+?)<\/section>/)[1] +
      '<p><a href="../contact/">联系客服核查订单</a> · <a href="../terms/">查看完整条款</a></p>',
    contact:`<h2>联系客服</h2>${template('help').replaceAll('src="assets/', 'src="../assets/')}
      <h2>查询订单前请准备</h2><p>请在原订单渠道确认商品、支付时间和交付状态。联系客服时提供订单编号与问题描述，遮挡无关个人信息，勿提交密码、验证码或完整卡密。</p>
      <p>付款和订单由第三方店铺处理。<a href="../refund/">查看退款与售后说明</a></p>`,
  }
  const actions = {plans:'../#plans', tutorial:'../#tutorial', terms:'../terms/', privacy:'../privacy/'}
  for (const [id,[name,summary]] of Object.entries(information)) {
    const content = bodies[id].replaceAll('href="blog/', 'href="../blog/')
      .replace(/<button class="about-link" data-do="(\w+)">(.*?)<\/button>/g, (_,action,text) =>
        `<a href="${actions[action]}">${text}</a>`)
      .replaceAll('本站页脚的客服微信','<a href="../contact/">客服微信</a>')
      .replaceAll('<h3>', '<h2>').replaceAll('</h3>', '</h2>')
    page('/' + id + '/', `${header(blog,name)}<main class="wrap membership article-body">
      <div class="crumb"><a href="../">首页</a> / ${name}</div><h1>${name}</h1>${content}
      </main><footer>© GPT8.cc</footer></body></html>`, summary, id==='about'?'AboutPage':id==='contact'?'ContactPage':'WebPage')
  }
  // GitHub Pages 会在任意深度的未知地址下返回同一份 404 文档。
  put('/404.html', `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <title>页面未找到 | GPT8.cc</title><link rel="stylesheet" href="/blog/blog.css"></head>
    <body><main class="wrap membership"><div class="crumb">GPT8.cc / 404</div>
    <h1>找不到这个页面</h1><p>链接可能已变更。可以从以下入口继续浏览。</p>
    <div class="product-links"><a href="/">回到首页</a><a href="/#plans">会员套餐</a>
    <a href="/blog/">搜索文章</a><a href="/contact/">联系客服</a></div></main></body></html>`, 'text/html')
}

const faq = {
  'chatgpt-plus':[['手机已经订阅，网页还要购买吗？','先用同一账号核对会员状态。若收据来自应用商店，请在原商店核对续订，避免重复订阅。'],['Plus 可以支付 API 账单吗？','ChatGPT 个人订阅与开发平台的 API 用量分开计费。']],
  'chatgpt-pro':[['下单时只写 Pro 够吗？','请确认具体 Pro 档位、使用额度和周期。本站展示一个参考档位，实际可选项以账号和订单为准。'],['如何判断升级生效？','用原账号查看方案全名及下次扣款日，再检查需要的研究或编程工具额度。']],
  'claude-pro':[['Pro 与 Max 如何选？','先记录长文分析和连续开发时的用量提醒。如果每周多次在交付前中断，再核算 Max 的差价。'],['有会员仍提示付费怎么办？','检查 Claude Code 当前登录身份和组织，确认是否使用了另行计费的开发平台凭据。']],
  gemini:[['Google AI 订阅后为什么看不到办公入口？','确认 Gmail、Docs 和 Google One 当前账号一致，并检查所在地区、语言与组织设置。'],['存储空间够用，视频也够用吗？','存储和生成额度分开计算。按每个镜头试做次数估算用量，再检查目标模型的点数消耗。']],
  grok:[['在 X 里使用和独立网页购买一样吗？','请分别核对账号、目标入口和商品说明，避免默认两个入口共享全部权益。'],['能否用月费判断开发工具额度？','请核对具体工具、用量周期及超额处理方式，单看月费无法确定可执行的任务数。']],
}

export function buyingGuide(guide, product) {
  const rows = product.tiers.map(([name,usage,price]) =>
    `<tr><th scope="row">${name}</th><td>¥${price}</td><td>${usage}</td></tr>`).join('')
  return `<h2>${guide.brand} 档位对比</h2><table><thead><tr><th>档位</th><th>参考月费</th><th>适用场景</th></tr></thead><tbody>${rows}</tbody></table>
    <h2>常见问题</h2>${faq[guide.slug].map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
    <p><a href="../blog/${guide.brand.toLowerCase()}/">更多 ${guide.brand} 教程</a> · <a href="../refund/">退款与售后</a></p>`
}

function existingTags(id) {
  const tags = id === 'ai-huiyuan-jiage-kanfa' ? ['comparison'] : ['chatgpt']
  if (/qubie|zhi-bu-zhide|zenme-xuan|shihe/.test(id)) tags.push('comparison')
  if (/chongzhi|xufei|qian-2026|shouhou/.test(id)) tags.push('recharge')
  if (/shouhou|kadian|anquan-jiancha/.test(id)) tags.push('troubleshooting')
  return tags
}

function articleCard({id,title,description,tags,date}) {
  const cats = ['all','gpt']
  if (tags.includes('comparison')) cats.push('choose')
  if (tags.includes('recharge')) cats.push('open','newbie')
  if (/order|payment/.test(id)) cats.push('pay')
  return `<a class="card" data-cats="${cats.join(',')}" href="${id}.html"><div class="meta"><b>${topics[tags[0]][0]}</b><span>${date}</span></div><h2>${title}</h2><p>${description}</p></a>`
}

export function catalog(blog) {
  const posts = new Map(articles.map(post => [post.id, {...post, card:articleCard(post)}]))
  for (const [card,id,title,description] of blog.matchAll(/<a class="card"[^>]*href="([\w-]+)\.html"[^>]*>.*?<h2>(.*?)<\/h2><p>(.*?)<\/p><\/a>/gs)) {
    if (posts.has(id)) throw new Error('重复文章 ' + id)
    posts.set(id, {id, title, description, card, tags:existingTags(id)})
  }
  return posts
}

function articleHtml(post, blog) {
  const {title,date,description,sections,refs} = post
  const body = sections.map(([heading,text],i) => `<h2 id="section-${i}">${heading}</h2><p>${text}</p>`).join('')
  const links = refs.map(key => `<li><a href="${sources[key][1]}">${sources[key][0]}</a></li>`).join('')
  return `${header(blog,title)}<main class="reader"><div class="crumb"><a href="./">AI 会员知识库</a> / ${topics[post.tags[0]][0]}</div>
    <article><h1>${title}</h1><div class="meta">${date}</div><div class="article-body"><p>${description}</p>${body}<h2>官方参考资料</h2><ul>${links}</ul></div></article>
    <aside><b>文章目录</b>${sections.map(([heading],i) => `<a href="#section-${i}">${heading}</a>`).join('')}</aside>
    </main><footer>© GPT8.cc · <a href="./">全部文章</a></footer></body></html>`
}

export async function knowledgePages(files, blog, posts, page) {
  for (const path of files.keys()) {
    if (!path.startsWith('/blog/') || !path.endsWith('.html') || path === '/blog/index.html') continue
    const post = posts.get(path.slice(6,-5))
    if (!post || post.sections) throw new Error('博客缺少列表条目或地址冲突 ' + path)
  }
  const list = [...posts.values()]
  for (const post of list) {
    const path = '/blog/' + post.id + '.html'
    let html = post.sections ? articleHtml(post,blog) : await files.get(path)[1].text()
    const date = html.match(/<div class="meta">(\d{4}-\d{2}-\d{2})/)[1]
    const updated = post.updated || html.match(/data-updated="([0-9-]+)"/)?.[1]
    for (const value of [date, updated ?? date]) {
      if (!Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value || value < date) {
        throw new Error('文章日期有误 '+path)
      }
    }
    const products = guides.filter(g => post.tags.includes(g.brand.toLowerCase()))
    const tags = post.tags.map(tag => `<a href="${tag}/">${topics[tag][0]}</a>`)
    const links = products.map(g => `<a href="../${g.slug}/">${g.name} 套餐</a>`)
    const recommendations = list.filter(other => other.id !== post.id && !html.includes(`href="${other.id}.html"`))
      .map(other => ({other, score:other.tags.reduce((n,t) => n + (post.tags.includes(t) ? (t==='chatgpt'?1:3) : 0),0)}))
      .filter(item => item.score > 0).sort((a,b) => b.score-a.score).slice(0,3)
      .map(({other}) => `<a href="${other.id}.html">${other.title}</a>`).join('')
    html = html.replace('</article>', `<div class="product-links">${tags.join('')}${links.join('')}</div></article>`)
      .replace('<div class="meta">'+date, `<div class="meta">GPT8.cc · 发布于 ${date}${updated ? ' · 更新于 '+updated : ''}`)
    if (recommendations) html = html.includes('<section class="more">')
      ? html.replace('<h2>延伸阅读</h2>', '<h2>延伸阅读</h2>'+recommendations)
      : html.replace('</main>', `<section class="more"><h2>延伸阅读</h2>${recommendations}</section></main>`)
    page(path,html,post.description,'BlogPosting',date,updated)
  }
  const nav = []
  for (const [slug,[title,description]] of Object.entries(topics)) {
    const selected = list.filter(post => post.tags.includes(slug))
    if (selected.length < 2) continue
    nav.push(`<a href="${slug}/">${title} (${selected.length})</a>`)
    const cards = selected.map(p => p.card.replace('href="','href="../')).join('')
    page('/blog/'+slug+'/', `${header(blog,title,2)}<main class="wrap">
      <div class="intro"><div><div class="crumb"><a href="../../">首页</a> / <a href="../">知识库</a></div>
      <h1>${title}</h1><p>${description}</p></div></div><section class="cards">${cards}</section>
      </main><footer><a href="../">返回全部文章</a></footer></body></html>`, description,'CollectionPage')
  }
  return blog.replace('<div class="filters">', `<div class="topic-links">${nav.join('')}</div><div class="filters">`)
    .replace(/<section class="cards">[\s\S]*?<\/section>/, `<section class="cards">${list.map(p=>p.card).join('\n')}</section>`)
    .replace(/data-key="(\w+)"([^>]+>[^<]+<span>)\d+/g, (_,key,rest) =>
      `data-key="${key}"${rest}${list.filter(p => p.card.match(/data-cats="([^"]+)"/)[1].split(',').includes(key)).length}`)
}
