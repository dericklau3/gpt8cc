const $=s=>document.querySelector(s)
const redeemUrl=new URL('https://redeemgpt.com/')
redeemUrl.searchParams.set('utm_source',location.hostname)
redeemUrl.searchParams.set('utm_medium','hero')
document.querySelectorAll('[data-redeem-link]').forEach(a=>a.href=redeemUrl.href)

for(const card of document.querySelectorAll('#products article')){
 const tabs=card.querySelectorAll('.tier-option')
 const panels=card.querySelectorAll('.tier-panel')
 function select(index){
  tabs.forEach((tab,i)=>{
   tab.classList.toggle('active',i===index)
   tab.setAttribute('aria-pressed',String(i===index))
   panels[i].hidden=i!==index
  })
 }
 tabs.forEach((tab,i)=>tab.addEventListener('click',()=>select(i)))
}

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

function openTutorial(){
 if(location.hash==='#tutorial')actions.tutorial()
}
addEventListener('hashchange',openTutorial)
openTutorial()

// 只移动已有的对话节点，避免生成重复的正文、链接或锚点。
function setupConversations(){
 const stream=$('#chat-stream')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let resumeTimer,paused=false
 let visible=false,hover=false,frame=0,previous=0,distance=0

 function animate(now){
  if(previous)distance+=Math.min(now-previous,100)*0.024
  previous=now
  if(distance>=1){
   const step=Math.floor(distance)
   distance-=step
   const first=stream.firstElementChild
   const height=first.offsetHeight
   const next=stream.scrollTop+step
   if(next>=height){
    stream.append(first)
    stream.scrollTop=next-height
   }else stream.scrollTop=next
  }
  frame=requestAnimationFrame(animate)
 }

 function refresh(){
  cancelAnimationFrame(frame)
  previous=0
  if(!motion.matches && !paused && visible && !hover && !document.hidden && !stream.matches(':focus-visible') && !stream.querySelector(':focus')){
   frame=requestAnimationFrame(animate)
  }
 }
 function pauseForReading(){
  clearTimeout(resumeTimer)
  paused=true
  refresh()
  resumeTimer=setTimeout(()=>{paused=false;refresh()},6000)
 }
 stream.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'){hover=true;refresh()}
 })
 stream.addEventListener('pointerleave',()=>{hover=false;refresh()})
 stream.addEventListener('pointerdown',pauseForReading)
 stream.addEventListener('touchmove',pauseForReading,{passive:true})
 stream.addEventListener('wheel',pauseForReading,{passive:true})
 stream.addEventListener('focusin',refresh)
 stream.addEventListener('focusout',()=>queueMicrotask(refresh))
 document.addEventListener('visibilitychange',refresh)
 motion.addEventListener('change',refresh)
 for(const link of document.querySelectorAll('.case-topics a')){
  link.addEventListener('click',event=>{
   event.preventDefault()
   pauseForReading()
   stream.scrollTo({top:$(link.hash).offsetTop,behavior:motion.matches?'instant':'smooth'})
  })
 }
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  refresh()
 }).observe(stream)
 if(location.hash.startsWith('#case-'))pauseForReading()
}
setupConversations()
