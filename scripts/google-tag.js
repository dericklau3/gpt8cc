import { createHash } from 'node:crypto'

const init = `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
`
const hash = createHash('sha256').update(init).digest('base64')
const gtm = 'https://www.googletagmanager.com'
const scripts = `${gtm} https://www.googleadservices.com https://www.google.com`
const ads = 'https://googleads.g.doubleclick.net'
const pixels = `${scripts} ${ads} https://pagead2.googlesyndication.com`
// https://developers.google.com/tag-platform/security/guides/csp
// 保留 Google Ads 官方来源，额外允许实际被拦截的 /pagead/ 脚本。
const elements = `'self' 'sha256-${hash}' ${scripts}`

// 静态页面和 Worker 使用同一套首页策略，只许可这段初始化代码。
export function homePolicy(policy) {
  return policy
    .replace("script-src 'self'", `script-src ${elements}; script-src-elem ${elements} ${ads}/pagead/`)
    .replace("img-src 'self'", `img-src 'self' ${pixels}`)
    .replace("connect-src 'none'", `connect-src ${pixels} https://ad.doubleclick.net`)
    .replace("frame-src 'none'", `frame-src ${gtm}`)
}

export function addGoogleTag(html) {
  return html.replace(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/, (_, policy) =>
    `<meta http-equiv="Content-Security-Policy" content="${homePolicy(policy)}">
<script async src="${gtm}/gtm.js?id=GTM-5BBJXC3W"></script>
<script>${init}</script>`)
}
