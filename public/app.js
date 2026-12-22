const $=s=>document.querySelector(s)
const rate=6.7083
const converted=usd=>Math.ceil(usd*rate)
const products=[
 {name:'ChatGPT',logo:'chatgpt-favicon',default:0,tiers:[
  ['Plus','日常问答、写作与多模态创作',converted(20),['进阶推理与文件分析','图像生成与编辑','Codex 编程辅助']],
  ['Pro','高强度研究、推理与软件开发',converted(100),['专业推理模式','更高深度研究额度','更高 Codex 使用额度']]
 ]},
 {name:'Claude',logo:'claude-color',default:0,tiers:[
  ['Pro','长文分析、内容写作与编程',converted(22),['长文档阅读与总结','Claude Code 编程','项目知识空间']],
  ['Max','面向频繁使用和复杂开发任务',converted(110),['较高使用额度（Pro 5倍）','Claude Code 高强度使用','新功能优先访问']],
  ['Ultra','适合重度研究与专业开发',converted(220),['每周额度为 Pro 10倍','已验证账户无五小时限制','新模型与功能优先体验']]
 ]},
 {name:'Gemini',logo:'gemini-color',default:0,tiers:[
  ['Google AI Pro','深度研究与 Google 办公创作',converted(20),['Gemini 深度研究','Gmail 与 Docs AI 助手','5 TB 云存储']],
  ['Google AI Ultra','更高额度的多模态创作与研究',converted(65),['更高 Gemini 使用额度','Google Flow 视频创作','高级 Google AI 工具']]
 ]},
 {name:'Grok',logo:'grok',default:0,tiers:[
  ['Premium','实时资讯、社交热点及智能问答',converted(30),['实时网页与 X 信息检索','支持 Grok Bot 与 Grok Build','基础付费档 4倍额度']],
  ['Super','适合高频问答与编程代理任务',converted(100),['基础付费档 15倍额度','Grok Build 编程代理','支持 Grok Bot']],
  ['Ultra','高强度 AI 研究与自动化开发',converted(200),['基础付费档 50倍额度','高额度 Grok Build','支持 Grok Bot']]
 ]}
]
const redeemUrl=new URL('https://redeemgpt.com/')
redeemUrl.searchParams.set('utm_source',location.hostname)
redeemUrl.searchParams.set('utm_medium','hero')
document.querySelectorAll('[data-redeem-link]').forEach(a=>a.href=redeemUrl.href)

function renderProduct(product,index){
 const card=$('#product-card').content.firstElementChild.cloneNode(true)
 if(index===0){
  const badge=document.createElement('span')
  badge.className='hot'
  badge.textContent='热门'
  card.prepend(badge)
 }
 card.querySelector('h3').textContent=product.name
 const logo=card.querySelector('.logo')
 logo.classList.add(product.logo)
 if(product.logo==='chatgpt-favicon')logo.classList.add('chatgpt-logo')
 if(product.logo==='grok')logo.classList.add('dark')
 logo.querySelector('img').src='assets/'+product.logo+'.svg'
 const tabs=card.querySelector('.tiers')
 tabs.setAttribute('aria-label',product.name+' 会员档位')
 function selectTier(selected){
  const [plan,description,price,features]=product.tiers[selected]
  card.querySelector('.plan-name small').textContent=plan
  card.querySelector('p').textContent=description
  card.querySelector('.price strong').textContent=price
  card.querySelector('ul').replaceChildren(...features.map(text=>{
   const item=$('#feature').content.firstElementChild.cloneNode(true)
   item.append(text)
   return item
  }))
  Array.from(tabs.children).forEach((button,j)=>{
   button.classList.toggle('active',selected===j)
   button.setAttribute('aria-pressed',String(selected===j))
  })
 }
 product.tiers.forEach(([plan],j)=>{
  const button=document.createElement('button')
  button.className='tier-option'
  button.textContent=plan.replace(/^Google AI /,'')
  button.setAttribute('aria-label',plan)
  button.addEventListener('click',()=>selectTier(j))
  tabs.append(button)
 })
 selectTier(product.default)
 return card
}
$('#products').replaceChildren(...products.map(renderProduct))

const modal=$('dialog')
function show(title,templateId){
 const heading=$('#dialog-heading').content.cloneNode(true)
 heading.querySelector('h2').textContent=title
 const body=document.getElementById(templateId).content.cloneNode(true)
 $('#panel').replaceChildren(heading,body)
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
const picture=$('#picture')
const actions=Object.freeze({
 zoom:button=>{
  const source=button.querySelector('img')
  const image=picture.querySelector('img')
  image.src=source.src
  image.alt=source.alt
  picture.showModal()
  picture.scrollTo(0,0)
 },
 shrink:()=>picture.close(),
 tutorial:()=>show('ChatGPT Plus 兑换图解','redeem-tutorial-content'),
 about:()=>show('关于 gpt8.cc','about-content'),
 terms:()=>show('服务条款','terms-content'),
 privacy:()=>show('隐私政策','privacy-content'),

 menu:()=>$('nav').classList.toggle('open'),
 close:()=>modal.close(),
 plans:()=>{modal.close();location.hash='plans'},
 guide:()=>{modal.close();location.hash='guide'},
 faq:()=>{modal.close();location.hash='faq'},
 help:()=>show('联系客服','help-content'),
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]')
 if(b?.dataset.do!=='menu')$('nav').classList.remove('open')
 if(b && Object.hasOwn(actions,b.dataset.do))actions[b.dataset.do](b)
 if(e.target===modal)modal.close()
 if(e.target===picture||e.target===picture.querySelector('img'))picture.close()
})
function highlight(){
 const links=[...document.querySelectorAll('nav a[href^="#"]')]
 let current=links.filter(a=>$(a.hash).getBoundingClientRect().top<=120).pop()
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)current=links.at(-1)
 links.forEach(a=>a.classList.toggle('on',a===current))
}
addEventListener('scroll',highlight);highlight()
