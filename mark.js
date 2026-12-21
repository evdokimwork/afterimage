/* AFTERMARK — a local-only, reversible rating session. */
(()=>{
'use strict';
let root=null,session=null,openingScroll=0,previousFocus=null;
const dialog=$('#modal');
const icons={
 close:'<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>',
 next:'<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6M3 12h12M20 5v14"/></svg>',
 undo:'<svg viewBox="0 0 24 24"><path d="m9 15-5-5 5-5M4 10h10a5 5 0 0 1 0 10h-3"/></svg>',
 note:'<svg viewBox="0 0 24 24"><path d="M5 4h14v12H9l-4 4zM8 8h8M8 12h5"/></svg>',
 info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>',
 all:'<svg viewBox="0 0 32 32"><rect x="3" y="3" width="10" height="10" rx="3"/><rect x="19" y="3" width="10" height="10" rx="3"/><rect x="3" y="19" width="10" height="10" rx="3"/><rect x="19" y="19" width="10" height="10" rx="3"/></svg>'
};
const eligible=x=>!!x&&x.s===2&&!(Number(x.r)>0)&&typeof x.id==='string';
const items=k=>data.filter(x=>eligible(x)&&(k===-1||x.k===k));
const category=k=>k===-1?'Всё':types[k];
const live=id=>data.find(x=>x.id===id);
const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:1});
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const fieldCache=new Map();
function makeField(promo){
 const c=document.createElement('canvas'),w=promo?520:420,h=promo?260:700;const scale=2;c.width=w*scale;c.height=h*scale;c.className='am-field';c.setAttribute('aria-hidden','true');
 const ctx=c.getContext('2d');if(!ctx)return c;ctx.scale(scale,scale);
 ctx.fillStyle='#100914';ctx.fillRect(0,0,w,h);
 function lamp(x,y,rx,ry,angle,stops){
  ctx.save();ctx.translate(w*x,h*y);ctx.rotate(angle);ctx.scale(w*rx,h*ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);stops.forEach(([p,color])=>g.addColorStop(p,color));
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 ctx.globalCompositeOperation='screen';
 lamp(.96,.27,.68,.78,-.56,[[0,'#ff994a'],[.18,'#c24651'],[.48,'#691650'],[1,'#0000']]);
 lamp(.76,.67,.67,.48,-.4,[[0,'#e843ad'],[.19,'#9b286f'],[.53,'#43225b'],[1,'#0000']]);
 lamp(.9,.22,.46,.085,-.77,[[0,'#fff0c1'],[.18,'#ff974f'],[.48,'#c64c63'],[1,'#0000']]);
 lamp(.86,.64,.50,.10,-.62,[[0,'#ffd3e5'],[.11,'#ff7f9d'],[.40,'#b73581'],[1,'#0000']]);
 lamp(.35,.91,.53,.42,-.45,[[0,'#523d9a'],[.35,'#492144'],[1,'#0000']]);
 ctx.globalCompositeOperation='source-over';
 ctx.setTransform(1,0,0,1,0,0);let seed=81247,im=ctx.getImageData(0,0,c.width,c.height),p=im.data;
 for(let i=0;i<p.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const g=((seed>>>8)/16777216-.5)*36;p[i]+=g;p[i+1]+=g;p[i+2]+=g}
 ctx.putImageData(im,0,0);return c
}
function field(host,promo){
 if(!host||host.querySelector(':scope > .am-field'))return;
 const key=promo?'promo':'game';
 if(!fieldCache.has(key))fieldCache.set(key,makeField(promo));
 const original=fieldCache.get(key),canvas=original.cloneNode();canvas.getContext('2d')?.drawImage(original,0,0);host.prepend(canvas)
}
function promo(){field($('.markhero'),true)}
new MutationObserver(promo).observe($('#view'),{childList:true,subtree:true});promo();
function head(k){return '<div class="am-head"><div><strong>AFTERMARK.</strong>'+(k==null?'':'<small>'+esc(category(k))+'</small>')+'</div><button class="am-icon" data-am="exit" aria-label="Закрыть">'+icons.close+'</button></div>'}
function open(){
 if(root||dialog.open||document.body.classList.contains('swipemode')||document.body.classList.contains('matchmode'))return;
 openingScroll=window.scrollY;previousFocus=document.activeElement;previousFocus?.blur();
 globalController?.abort();clearTimeout(globalTimer);
 root=document.createElement('section');root.className='am-overlay';root.setAttribute('role','region');root.setAttribute('aria-label','AFTERMARK');
 document.body.append(root);document.body.classList.add('markmode');field(root,false);
 root.insertAdjacentHTML('beforeend','<div class="am-pulse" aria-hidden="true"></div><div class="am-shell"></div>');setup();
}
function close(){
 if(!root)return;
 if(dialog.open)dialog.close();
 session=null;root.remove();root=null;document.body.classList.remove('markmode');render();window.scrollTo(0,openingScroll);
 if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});else $('.markhero')?.focus({preventScroll:true});
}
function setup(){
 session=null;
 const all=items(-1).length;
 root.querySelector('.am-shell').innerHTML=head(null)+'<div class="am-intro"><h1>Оставь свою<br>отметку.</h1><p>Оцени завершённое. Только твои впечатления.</p></div><div class="am-categories">'+[-1,0,1,2,3].map(k=>{
  const count=items(k).length;return '<button class="am-kind '+(k===-1?'am-all':'')+'" data-am="kind:'+k+'" '+(count?'':'disabled')+' style="--kind:'+(k===-1?'#ffc396':ink[k])+'">'+(k===-1?icons.all:glyph(k))+'<span><strong>'+esc(category(k))+'</strong><small>'+count+' без оценки</small></span><i>›</i></button>'
 }).join('')+'</div>'+(all?'':'<p class="am-empty-hint">Пока нет завершённых произведений без оценки.</p>')+'<p class="am-setup-foot">Оценки сохраняются в твоей библиотеке.</p>';
}
function begin(k){
 if(![-1,0,1,2,3].includes(k)||!items(k).length)return;
 session={kind:k,queue:shuffle([...new Set(items(k).map(x=>x.id))]),index:0,history:[],rated:0,skipped:0,score:0,note:'',busy:false,current:null};
 show();
}
function current(s){return s&&live(s.current)}
function resetDraft(s,x){s.score=0;s.note=String(x?.n??'');s.current=x?.id||null}
function progress(s){
 const total=s.queue.length,at=Math.min(s.index,total);
 return '<div class="am-progress-copy" aria-live="polite"><span>Оценено <b>'+s.rated+'</b> · Пропущено '+s.skipped+'</span><span>'+at+' / '+total+'</span></div><div class="am-progress" role="progressbar" aria-label="Карточек обработано" aria-valuenow="'+at+'" aria-valuemax="'+total+'"><i style="width:'+(total?100*at/total:0)+'%"></i></div>'
}
function show(restore=false){
 if(!root||!session)return;
 const s=session;
 while(s.index<s.queue.length&&!eligible(live(s.queue[s.index])))s.index++;
 const x=live(s.queue[s.index]);
 if(!restore||!x||x.id!==s.current)resetDraft(s,x);
 const shell=root.querySelector('.am-shell');
 root.style.setProperty('--am-energy','0');
 if(!x||s.index>=s.queue.length){
  shell.innerHTML=head(s.kind)+progress(s)+'<div class="am-finish"><div class="am-finish-icon">'+icons.check+'</div><h1>'+(s.rated?'Отметки сохранены.':'На сегодня всё.')+'</h1><p>Оценено: '+s.rated+' · Пропущено: '+s.skipped+'</p>'+(s.skipped?'<p>Пропущенные карточки вернутся в новой сессии.</p>':'<p>В этой категории больше нет неоценённых произведений.</p>')+'<button class="am-confirm" data-am="categories">Выбрать категорию</button><button data-am="exit">На главную</button>'+(s.history.length?'<button data-am="undo">'+icons.undo+' Отменить последнее действие</button>':'')+'</div>';
  return
 }
 const meta=[x.y,formatNames[x.k],x.genre||x.author].filter(Boolean).join(' · ');
 shell.innerHTML=head(s.kind)+progress(s)+'<article class="am-card '+(x.k===3?'am-wide':'')+'" aria-label="'+esc(x.t)+'"><img class="am-poster" src="'+esc(x.img||x.back||'placeholder.svg')+'" alt="" onerror="this.onerror=null;this.src=\'placeholder.svg\'"><div class="am-card-shade"></div><div class="am-card-copy"><h2>'+esc(x.t)+'</h2><p>'+esc(meta)+'</p></div><button class="am-info am-icon" data-am="info" aria-label="Информация">'+icons.info+'</button></article><section class="am-rating"><div class="am-rating-head"><div><small>Моя оценка</small><span class="am-value" id="am-value">—</span><span class="am-denom"> / 10</span></div><button class="am-note" data-am="note" aria-label="Комментарий">'+icons.note+'<span id="am-note-label">'+(s.note?'Комментарий ✓':'Комментарий')+'</span></button></div><div class="am-track"><div class="am-ticks" aria-hidden="true">'+Array.from({length:21},(_,i)=>'<i style="--tick:hsl('+(240+i*9)+',100%,65%)"></i>').join('')+'</div><input id="am-range" type="range" min="0" max="10" step=".5" value="'+s.score+'" aria-label="Моя оценка"></div><div class="am-scale-labels"><span>Без оценки</span><span>10</span></div></section><div class="am-actions"><button data-am="skip">'+icons.next+'Пропустить</button><button class="am-confirm" data-am="confirm" disabled>'+icons.check+'Оценить</button></div><div class="am-tools"><button data-am="undo" '+(s.history.length?'':'disabled')+'>'+icons.undo+' Отменить</button><button data-am="categories">Категория ⌄</button></div>';
 paintScore(s)
}
function paintScore(s){
 const v=root?.querySelector('#am-value'),range=root?.querySelector('#am-range');if(!v||!range)return;
 v.textContent=s.score?fmt(s.score):'—';
 range.value=s.score;range.setAttribute('aria-valuetext',s.score?fmt(s.score)+' из 10':'Без оценки');
 root.querySelectorAll('.am-ticks i').forEach((el,i)=>el.classList.toggle('lit',s.score>0&&i<=s.score*2));
 root.querySelector('[data-am=confirm]').disabled=s.busy||!(s.score>0);
 root.style.setProperty('--am-energy',String(s.score/10));
}
function restoreField(x,field,val,present){if(present)x[field]=val;else delete x[field]}
function snapshot(x){return {r:x.r,n:x.n,hasR:Object.prototype.hasOwnProperty.call(x,'r'),hasN:Object.prototype.hasOwnProperty.call(x,'n')}}
function applySnapshot(x,v){restoreField(x,'r',v.r,v.hasR);restoreField(x,'n',v.n,v.hasN)}
function advance(type){
 const s=session;if(!s||s.busy||dialog.open)return;
 const x=current(s);
 if(!eligible(x)){show();return}
 if(type==='rate'&&(!Number.isFinite(s.score)||s.score<.5||s.score>10||s.score*2%1!==0))return;
 const tx={type,id:x.id,index:s.index,score:s.score,note:s.note,before:snapshot(x)};
 if(type==='rate'){
  x.r=s.score;
  if(s.note!==String(x.n??''))x.n=s.note;
  try{save()}catch{applySnapshot(x,tx.before);toast('Не удалось сохранить оценку');return}
  tx.after=snapshot(x);s.rated++;
 }else s.skipped++;
 s.history.push(tx);s.index++;s.busy=true;
 const card=root.querySelector('.am-card'),pulse=root.querySelector('.am-pulse');
 if(motion()){card?.classList.add('am-leave');if(type==='rate'){pulse.classList.remove('flash');void pulse.offsetWidth;pulse.classList.add('flash')}}
 const next=()=>{if(session!==s||!root)return;s.busy=false;show()};
 if(motion())setTimeout(next,180);else next()
}
function undo(){
 const s=session;if(!s||s.busy||dialog.open)return;
 const tx=s.history[s.history.length-1];if(!tx)return;
 const x=live(tx.id);
 if(!x||x.s!==2){toast('Произведение больше не в завершённом');return}
 if(tx.type==='rate'){
  const now=snapshot(x);if(now.r!==tx.after.r||now.n!==tx.after.n){toast('Оценка или комментарий уже изменены');return}
  applySnapshot(x,tx.before);try{save()}catch{applySnapshot(x,now);toast('Не удалось отменить оценку');return}s.rated--;
 }else{if(!eligible(x)){toast('Произведение уже оценено');return}s.skipped--}
 s.history.pop();s.index=tx.index;s.current=tx.id;s.score=tx.score;s.note=tx.note;show(true)
}
function note(){
 const s=session,x=current(s);if(!s||s.busy||!eligible(x)||dialog.open)return;
 modal('<div class="am-note-head"><h2>Личный комментарий</h2><button class="plain-close" data-a="close" aria-label="Закрыть">×</button></div><p>'+esc(x.t)+'</p><textarea id="am-note-text" maxlength="8000" rows="5" placeholder="Что запомнилось?">'+esc(s.note)+'</textarea><p class="muted">Комментарий сохранится вместе с оценкой.</p><button class="primary" data-am="noteapply">Готово</button>');
 dialog.className='am-note-dialog';sizeNote();
}
function sizeNote(){
 if(!dialog.matches('.am-note-dialog[open]'))return;
 const vv=window.visualViewport;
 if(!vv)return;
 const bottom=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
 dialog.style.setProperty('--am-keyboard',bottom+'px');dialog.style.setProperty('--am-note-height',Math.max(160,vv.height-30)+'px');
}
window.visualViewport?.addEventListener('resize',sizeNote);window.visualViewport?.addEventListener('scroll',sizeNote);
document.addEventListener('input',e=>{if(e.target.id==='am-range'&&root&&session&&!session.busy){session.score=Number(e.target.value);paintScore(session)}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-am]');if(!b||b.disabled)return;
 const [action,v]=b.dataset.am.split(':');
 if(action==='open'){open();return}if(!root)return;
 if(action==='exit'){close();return}
 if(action==='noteapply'&&session&&dialog.matches('.am-note-dialog[open]')){
  session.note=$('#am-note-text').value;dialog.close();const label=root.querySelector('#am-note-label');if(label)label.textContent=session.note?'Комментарий ✓':'Комментарий';return
 }
 if(dialog.open||session?.busy)return;
 if(action==='kind')begin(Number(v));
 else if(action==='categories')setup();
 else if(action==='confirm')advance('rate');
 else if(action==='skip')advance('skip');
 else if(action==='undo')undo();
 else if(action==='note')note();
 else if(action==='info'&&eligible(current(session)))openPrepared(current(session),false,null,false,'mark');
});
document.addEventListener('keydown',e=>{if(root&&!dialog.open&&e.key==='Escape'){e.preventDefault();close()}});
})();
