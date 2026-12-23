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
// https://www.google.com/supported_domains（www.google.com 已在 scripts 中）
// 再营销请求可能跳转到地区站点。CSP 不支持 www.google.*，需逐个列出。
const regions = `ad ae com.af com.ag al am co.ao com.ar as at com.au az ba com.bd be bf bg com.bh bi bj
com.bn com.bo com.br bs bt co.bw by com.bz ca cd cf cg ch ci co.ck cl cm cn com.co co.cr
com.cu cv com.cy cz de dj dk dm com.do dz com.ec ee com.eg es com.et fi com.fj fm fr ga ge
gg com.gh com.gi gl gm gr com.gt gy com.hk hn hr ht hu co.id ie co.il im co.in iq is it je
com.jm jo co.jp co.ke com.kh ki kg co.kr com.kw kz la com.lb li lk co.ls lt lu lv com.ly
co.ma md me mg mk ml com.mm mn com.mt mu mv mw com.mx com.my co.mz com.na com.ng com.ni ne
nl no com.np nr nu co.nz com.om com.pa com.pe com.pg com.ph com.pk pl pn com.pr ps pt
com.py com.qa ro ru rw com.sa com.sb sc se com.sg sh si sk com.sl sn so sm sr st com.sv td
tg co.th com.tj tl tm tn to com.tr tt com.tw co.tz com.ua co.ug co.uk com.uy co.uz com.vc
co.ve co.vi com.vn vu ws rs co.za co.zm co.zw cat`.split(/\s+/).map(suffix => `https://www.google.${suffix}`).join(' ')
const pixels = `${scripts} ${ads} https://pagead2.googlesyndication.com ${regions}`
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
