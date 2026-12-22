const search=document.querySelector('input')
const buttons=[...document.querySelectorAll('.filters button')]
const cards=[...document.querySelectorAll('.card')]
const reset=document.querySelector('#reset')
function apply(key,save=true){
 const query=search.value.trim().toLowerCase()
 for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.key===key)
 let count=0
 for(const card of cards){
  card.hidden=!card.dataset.cats.split(',').includes(key)||!card.textContent.toLowerCase().includes(query)
  if(!card.hidden)count++
 }
 document.querySelector('[role=status]').textContent=count?(query?'找到 '+count+' 篇文章':''):'没有匹配的文章，请换个关键词。'
 reset.hidden=count>0
 if(save)history.replaceState({key,query:search.value},'')
}
buttons.forEach(b=>b.onclick=()=>apply(b.dataset.key))
search.oninput=()=>apply(document.querySelector('[aria-pressed=true]').dataset.key)
reset.onclick=()=>{search.value='';apply('all');search.focus()}
search.value=history.state?.query||''
apply(history.state?.key||'all',false)
