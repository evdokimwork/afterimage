/* Guided, non-destructive onboarding. Spotlights the real UI. */
(()=>{
"use strict";
const qs=s=>document.querySelector(s);
const steps=[
 {page:0,target:'[data-m="setup"]',title:'AFTERMATCH',body:'Не знаешь, что выбрать? Настрой подборку по своим вкусам, а затем выбери победителя из кандидатов.',color:'#ff9f70',center:true},
 {page:0,target:'[data-sw="open"]',title:'AFTERSWIPE',body:'Листай предложения, отмечай знакомые произведения и сохраняй то, что хочется посмотреть, прочитать или пройти.',color:'#83d6ed',center:true},
 {page:0,target:'[data-am="open"]',title:'AFTERMARK',body:'Оцени то, что уже завершено, и сохраняй личные впечатления. Заметки останутся твоими.',color:'#f59bd4',center:true},
 {page:1,target:'#nav [data-a="page:1"]',title:'Библиотека',body:'Твои планы, завершённые произведения и оценки. Фильтруй фильмы, сериалы, книги и игры.',color:'#7ad7ed'},
 {page:5,target:'#nav [data-a="page:5"]',title:'Друзья',body:'Добавляй друзей по @нику, читай их отзывы, смотри открытые библиотеки и сравнивай культурные ауры.',color:'#b7a5ed'},
 {page:4,target:'.hub .subnav',title:'Твой профиль',body:'Любимое, топы, статистика, культурная аура и достижения. Закрепи до трёх наград рядом с именем.',color:'#c7b1ee',center:true}
];
let root=null,index=-1,raf=0,oldInert=[],running=false,loading=false;
function setBehind(value){
 if(value){oldInert=[];for(const el of [qs('main'),qs('#nav')])if(el){oldInert.push([el,el.inert,el.getAttribute('aria-hidden')]);el.inert=true;el.setAttribute('aria-hidden','true')}}
 else{for(const [el,inert,aria] of oldInert){el.inert=inert;if(aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',aria)}oldInert=[]}
}
function selectPage(n){
 if(page!==n){page=n;cat=filter=-1;profileTab=0;q='';render()}
 else if(n===4&&profileTab!==0){profileTab=0;render()}
}
function makeRoot(){
 root=document.createElement('div');root.id='ai-tour';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
 root.setAttribute('aria-label','Знакомство с AFTERIMAGE');document.body.appendChild(root);
 root.addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(!b)return;const a=b.dataset.tour;
 if(a==='skip'||a==='finish')finish();
 else if(a==='start')show(0);
 else if(a==='next')show(index+1);
 else if(a==='back')show(index-1);
 });
 root.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();finish()}
 if(e.key==='Tab'){const nodes=[...root.querySelectorAll('button:not([disabled])')];if(!nodes.length)return;const i=nodes.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();nodes[nodes.length-1].focus()}else if(!e.shiftKey&&(i===nodes.length-1||i===-1)){e.preventDefault();nodes[0].focus()}}
 });
 window.addEventListener('resize',reposition);window.addEventListener('scroll',reposition,{passive:true});
 window.visualViewport?.addEventListener('resize',reposition);
}
function focusFirst(){root?.querySelector('[data-tour="start"],[data-tour="next"],[data-tour="finish"]')?.focus({preventScroll:true})}
function begin(){
 if(running||document.documentElement.classList.contains('beta-locked'))return;
 const modal=qs('#modal');if(modal?.open)modal.close();running=true;index=-1;setBehind(true);makeRoot();
 root.className='tour-welcome';
 root.innerHTML='<div class="tour-welcome-shell"><span class="tour-brand">AFTERIMAGE.</span><div class="tour-orbit" aria-hidden="true"><i></i><i></i><i></i><div class="tour-spark">✦</div></div><div class="tour-intro"><h1>Добро пожаловать<br>в AFTERIMAGE.</h1><p>Здесь начинается твоя культурная история. Давай познакомимся с приложением?</p></div><button type="button" class="beta-action" data-tour="start">Я готов!</button><button type="button" class="beta-quiet" data-tour="skip">Пропустить обучение</button></div>';
 focusFirst();
}
function show(i){
 if(!running)return;if(i<0){finish();return}if(i>=steps.length){finish();return}
 index=i;const s=steps[i];selectPage(s.page);
 root.className='tour-spotlight';root.style.setProperty('--tour-color',s.color);
 root.innerHTML='<div class="tour-highlight" aria-hidden="true"></div><div class="tour-callout"><span class="tour-arrow" aria-hidden="true"></span><div class="tour-meta"><span>'+String(i+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0')+'</span><button type="button" data-tour="skip">Пропустить</button></div><h2>'+s.title+'</h2><p>'+s.body+'</p><div class="tour-controls">'+(i>0?'<button type="button" class="tour-back" data-tour="back" aria-label="Предыдущий шаг">‹</button>':'')+'<button type="button" class="tour-next" data-tour="'+(i===steps.length-1?'finish':'next')+'">'+(i===steps.length-1?'Начать пользоваться':'Далее')+'</button></div></div>';
 if(s.center){const el=qs(s.target);if(el)el.scrollIntoView({block:'center',behavior:'instant'})}
 else window.scrollTo(0,0);
 position();focusFirst();
 // Layout changes from font loading and mobile browser chrome are measured again.
 requestAnimationFrame(()=>{if(running&&index===i)position()});
}
function reposition(){if(!running||index<0||raf)return;raf=requestAnimationFrame(()=>{raf=0;position()})}
function position(){
 if(!root||index<0)return;
 const s=steps[index],el=qs(s.target),hi=root.querySelector('.tour-highlight'),popup=root.querySelector('.tour-callout');
 if(!hi||!popup)return;
 // If the target is momentarily absent, the instruction remains usable.
 if(!el){hi.style.display='none';popup.style.setProperty('--cx',Math.max(14,(innerWidth-340)/2)+'px');popup.style.setProperty('--cy',Math.max(14,innerHeight/2-100)+'px');popup.classList.add('no-arrow');return}
 hi.style.display='';popup.classList.remove('no-arrow');
 const vw=document.documentElement.clientWidth,vh=window.innerHeight;
 const r=el.getBoundingClientRect(),pad=5;
 let l=Math.max(5,r.left-pad),t=Math.max(5,r.top-pad),rr=Math.min(vw-5,r.right+pad),bb=Math.min(vh-5,r.bottom+pad);
 const width=Math.max(1,rr-l),height=Math.max(1,bb-t);
 hi.style.left=l+'px';hi.style.top=t+'px';hi.style.width=width+'px';hi.style.height=height+'px';hi.style.borderRadius=(s.center?'20px':'18px');
 const pw=Math.min(340,vw-32);popup.style.width=pw+'px';
 const ph=popup.getBoundingClientRect().height,margin=15,above=t-ph-margin,below=bb+margin;
 const putBelow=below+ph<=vh-14||(above<14&&vh-bb>t);
 const top=Math.max(12,Math.min(vh-ph-12,putBelow?below:above));
 const left=Math.max(12,Math.min(vw-pw-12,l+width/2-pw/2));
 popup.style.setProperty('--cx',left+'px');popup.style.setProperty('--cy',top+'px');
 popup.style.setProperty('--arrow-x',Math.max(18,Math.min(pw-18,l+width/2-left))+'px');
 popup.classList.toggle('below',putBelow);
}
function finish(){
 if(!running)return;
 running=false;setBehind(false);cancelAnimationFrame(raf);raf=0;
 window.removeEventListener('resize',reposition);window.removeEventListener('scroll',reposition);window.visualViewport?.removeEventListener('resize',reposition);
 root?.remove();root=null;
 // Complete the optional guide without modifying the library, sharing, or profile.
 selectPage(0);window.scrollTo(0,0);
 window.AfterimageCloud.tourState('finish').catch(()=>{});
}
async function maybeStart(){
 if(loading||running)return;loading=true;
 try{const done=await window.AfterimageCloud.tourState('status');if(done===false&&!running)begin()}catch{}finally{loading=false}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-extra="tour"]'))begin()});
window.AfterimageTour={maybeStart,begin};
})();
