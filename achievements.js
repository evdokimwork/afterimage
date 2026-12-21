/* AFTERIMAGE — original iridescent achievement collection. No network or library mutations. */
window.Achievements=(()=>{
 'use strict';
 const defs=[
  {id:'rate-1',group:'rate',goal:1,name:'Первый штрих',rule:'Оцени 1 фильм',color:'#ffad72'},
  {id:'rate-10',group:'rate',goal:10,name:'Свой взгляд',rule:'Оцени 10 фильмов',color:'#b09aff'},
  {id:'rate-100',group:'rate',goal:100,name:'Кинокритик',rule:'Оцени 100 фильмов',color:'#75e5ef'},
  {id:'rate-250',group:'rate',goal:250,name:'Знаток кино',rule:'Оцени 250 фильмов',color:'#ff8bc7'},
  {id:'rate-500',group:'rate',goal:500,name:'Маэстро',rule:'Оцени 500 фильмов',color:'#ffc36c'},
  {id:'watch-1',group:'watch',goal:1,name:'Первый сеанс',rule:'Посмотри 1 фильм',color:'#ff9b80'},
  {id:'watch-25',group:'watch',goal:25,name:'Киномарафон',rule:'Посмотри 25 фильмов',color:'#7adfd1'},
  {id:'watch-100',group:'watch',goal:100,name:'В мире кино',rule:'Посмотри 100 фильмов',color:'#9fa9ff'},
  {id:'all-formats',group:'formats',goal:4,name:'Четыре мира',rule:'Заверши по одному фильму, сериалу, книге и игре',color:'#d2a4ff'}
 ].map((v,i)=>({...v,i}));
 const byId=new Map(defs.map(a=>[a.id,a]));
 let initialized=false, timer=0, pointer=null, bannerTimer=0;
 function list(value){
  return Array.isArray(value)?[...new Set(value.filter(id=>byId.has(id)))]:[];
 }
 function stored(){
  const raw=settings.achievements||{};
  const earned=list(raw.earned);
  return {earned,pinned:list(raw.pinned).filter(id=>earned.includes(id)).slice(0,3)};
 }
 function distinct(items){
  // Same provider ID or same normalized title/year counts once, even in an old import.
  const alias=new Map(),parents=[];
  const root=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i};
  for(const x of items){
   const i=parents.length;parents.push(i);
   const name=String(x.t||'').trim().toLocaleLowerCase('ru-RU');
   const keys=[x.id?'id:'+x.id:null,x.ext?'ext:'+x.ext:null,name?'title:'+name+'|'+String(x.y??'').trim():null].filter(Boolean);
   for(const k of keys){if(alias.has(k))parents[root(i)]=root(alias.get(k));else alias.set(k,i)}
  }
  return new Set(parents.map((_,i)=>root(i))).size;
 }
 function counts(){
  const films=data.filter(x=>x&&x.k===0);
  return {rate:distinct(films.filter(x=>Number(x.r)>0&&Number(x.r)<=10)),
   watch:distinct(films.filter(x=>x.s===2)),
   formats:new Set(data.filter(x=>x&&x.s===2&&Number.isInteger(x.k)&&x.k>=0&&x.k<4).map(x=>x.k)).size};
 }
 function art(a,extra=''){
  return '<span class="ach-art '+extra+'" aria-hidden="true" style="--ax:'+50*(a.i%3)+'%;--ay:'+50*Math.floor(a.i/3)+'%;--ac:'+a.color+'"></span>';
 }
 function persist(next){
  const previous=settings.achievements;
  settings.achievements=next;
  try{saveSettings();return true}catch{
   if(previous===undefined)delete settings.achievements;else settings.achievements=previous;
   return false;
  }
 }
 function updatePanel(){
  const panel=document.querySelector('#ach-panel');
  if(panel)panel.outerHTML=panelHTML();
  const pinHost=document.querySelector('[data-ach-host]');
  if(pinHost)pinHost.innerHTML=pins();
 }
 function notify(newIds){
  const first=byId.get(newIds[newIds.length-1]);
  document.querySelectorAll('.ach-notice').forEach(el=>el.remove());
  const el=document.createElement('div');el.className='ach-notice';
  el.setAttribute('role','status');
  el.innerHTML=art(first)+'<div><small>'+ (newIds.length===1?'Новое достижение':'Новые достижения · '+newIds.length)+'</small><strong>'+esc(first.name)+'</strong></div>';
  const dialog=document.querySelector('#modal');(dialog?.open?dialog:document.body).append(el);
  clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>el.remove(),3600);
 }
 function sync(silent=false){
  if(pointer!==null)return stored();
  const previous=stored(),c=counts(),newIds=defs.filter(d=>c[d.group]>=d.goal&&!previous.earned.includes(d.id)).map(d=>d.id);
  if(newIds.length){
   const next={earned:[...previous.earned,...newIds],pinned:previous.pinned};
   if(!persist(next))return previous;
   if(!silent){notify(newIds);updatePanel()}
   return next;
  }
  return previous;
 }
 function init(){
  if(initialized)return;
  initialized=true;sync(true);
 }
 function schedule(){
  clearTimeout(timer);
  if(pointer!==null)return;
  timer=setTimeout(()=>sync(!initialized),900);
 }
 // The personal slider saves on input. Wait until pointer release so temporary values
 // during a drag/cancel do not earn a permanent award.
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#rating')&&e.isPrimary!==false&&e.button===0){pointer=e.pointerId;clearTimeout(timer)}},true);
 function release(e){if(pointer===e.pointerId){pointer=null;schedule()}}
 document.addEventListener('pointerup',release,true);
 document.addEventListener('pointercancel',release,true);
 window.addEventListener('blur',()=>{if(pointer!==null){pointer=null;schedule()}});
 function pins(){
  const {pinned}=stored();
  return pinned.length?'<button type="button" class="ach-pins" data-ach="gallery" aria-label="Достижения: '+pinned.map(id=>esc(byId.get(id).name)).join(', ')+'">'+pinned.map(id=>art(byId.get(id))).join('')+'</button>':'';
 }
 function card(d,c,state){
  const opened=state.earned.includes(d.id),pinned=state.pinned.includes(d.id),n=Math.min(c[d.group],d.goal);
  const content='<div class="ach-visual">'+art(d)+(pinned?'<span class="ach-tick" aria-hidden="true">✓</span>':'')+'</div><strong>'+esc(d.name)+'</strong><span class="ach-rule">'+esc(d.rule)+'</span>'+
   (opened?'<span class="ach-action">'+(pinned?'Закреплено':'Закрепить')+'</span>':
    '<span class="ach-progress-label"><span>Не открыто</span><span>'+n+' / '+d.goal+'</span></span><span class="ach-meter" aria-hidden="true"><i style="width:'+100*n/d.goal+'%"></i></span>');
  const style=' style="--ac:'+d.color+';--ac-dim:'+d.color+'32"';
  return opened?'<button type="button" class="ach-card ach-earned"'+style+' data-ach="pin:'+d.id+'" aria-pressed="'+pinned+'" aria-label="'+esc(d.name+'. '+d.rule+'. '+(pinned?'Открепить':'Закрепить'))+'">'+content+'</button>':
    '<article class="ach-card ach-locked"'+style+'>'+content+'</article>';
 }
 function panelHTML(){
  const c=counts(),state=stored();
  return '<section id="ach-panel" class="ach-panel"><div class="ach-section-head"><h2>Достижения</h2><span>'+state.earned.length+' из '+defs.length+' открыто</span></div>'+
   '<div class="ach-showcase"><div><strong>Витрина профиля</strong><small>До трёх значков рядом с именем</small></div><div class="ach-slots">'+Array.from({length:3},(_,i)=>state.pinned[i]?'<button type="button" data-ach="pin:'+state.pinned[i]+'" class="ach-slot filled" aria-label="Открепить '+esc(byId.get(state.pinned[i]).name)+'">'+art(byId.get(state.pinned[i]))+'</button>':'<span class="ach-slot empty" aria-label="Свободное место"><span>+</span></span>').join('')+'</div><small class="ach-showcase-hint">'+(state.pinned.length===3?'Витрина заполнена. Нажми на значок, чтобы освободить место.':'Нажми на открытую награду, чтобы закрепить её.')+'</small></div>'+
   '<h3>Оценки фильмов</h3><div class="ach-grid">'+defs.filter(d=>d.group==='rate').map(d=>card(d,c,state)).join('')+'</div>'+
   '<h3>Просмотры и открытия</h3><div class="ach-grid">'+defs.filter(d=>d.group!=='rate').map(d=>card(d,c,state)).join('')+'</div></section>';
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ach]');
  if(!b)return;
  const [action,id]=b.dataset.ach.split(':');
  if(action==='gallery'){
   profileTab=3;sync(true);render();return;
  }
  if(action!=='pin'||!byId.has(id))return;
  const state=sync(true);
  if(!state.earned.includes(id))return;
  const wasPinned=state.pinned.includes(id);
  if(!wasPinned&&state.pinned.length>=3){toast('Убери один значок из витрины');return}
  const next={earned:state.earned,pinned:wasPinned?state.pinned.filter(v=>v!==id):[...state.pinned,id]};
  if(!persist(next)){toast('Не удалось сохранить витрину');return}
  updatePanel();
  document.querySelector('.ach-card[data-ach="pin:'+id+'"]')?.focus({preventScroll:true});
 });
 return {init,schedule,sync,pins,panelHTML};
})();
