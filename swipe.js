/* AFTERSWIPE — independent, paginated library game. Dismissed items persist separately; library schema unchanged. */
(()=>{
'use strict';
let game=null,root=null,openingScroll=0,serial=0;
const modalEl=$('#modal'),mot=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const seenText=['Смотрел','Смотрел','Прочитано','Пройдено'];
const skipText=['Не предлагать','Не предлагать','Не предлагать','Не предлагать'];
const icons={
 left:'<svg viewBox="0 0 24 24"><path d="m14 5-7 7 7 7M7 12h13"/></svg>',
 right:'<svg viewBox="0 0 24 24"><path d="m10 5 7 7-7 7M17 12H4"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>',
 undo:'<svg viewBox="0 0 24 24"><path d="M9 15 4 10l5-5M4 10h10a5 5 0 0 1 0 10h-3"/></svg>',
 info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>',
 close:'<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>'
};
function alive(s){return game===s&&!!root?.isConnected}
function norm(v){return String(v??'').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function names(x){return [...new Set([x.t,x.originalTitle].map(norm).filter(Boolean))]}
function yearOf(x){let y=String(x.y||'').trim();return /^\d{4}$/.test(y)&&Number(y)>0?y:''}
function keys(x){
 let out=[],id=String(x.ext||'').trim();
 if(id)out.push(x.k+':ext:'+id);
 if(x.id)out.push(x.k+':local:'+x.id);
 // Older records may have a catalogue ID only in remote (without ext).
 let provider=x.k<2?'tmdb':x.k===3?'rawg':null,remote=String(x.remote??'').trim();
 if(provider&&/^\d+$/.test(remote))out.push(x.k+':ext:'+provider+':'+remote);
 let imdb=String(x.imdbId||x.imdb||'').trim();
 if(x.k<2&&/^tt\d+$/.test(imdb))out.push(x.k+':imdb:'+imdb);
 let year=yearOf(x);
 for(const t of names(x)){
  if(year)out.push(x.k+':title:'+t+':'+year);
  if(x.k===2&&x.author){
   for(const a of String(x.author).split(',').map(norm).filter(Boolean))out.push('2:author:'+t+':'+a);
  }
  if(!id&&!year&&!x.author)out.push(x.k+':title:'+t+':');
 }
 return [...new Set(out)];
}
function equal(a,b){
 if(a.k!==b.k)return false;
 const ak=keys(a),bk=new Set(keys(b));
 if(ak.some(k=>bk.has(k)))return true;
 const overlap=names(a).some(t=>names(b).includes(t)),ay=yearOf(a),by=yearOf(b);
 // Match manual/older records with incomplete metadata; keep different-year remakes apart.
 return overlap&&(!ay||!by||ay===by);
}
function stored(x){return data.find(y=>equal(x,y))}
// Keep only catalogue identity, not posters or descriptions. Separate from the library.
const dismissedStorage='af-swipe-dismissed';
let dismissed=[],dismissedRaw=null,dismissedKeys=new Set(),dismissedNames=new Set(),dismissedUnknownYear=new Set();
function identity(x){
 const r={k:x.k,t:x.t};
 for(const k of ['ext','remote','imdbId','imdb','originalTitle','y','author']){
  if(x[k]!==null&&x[k]!==undefined&&['string','number'].includes(typeof x[k]))r[k]=x[k];
 }
 return r;
}
function indexDismissal(x){
 for(const k of keys(x))dismissedKeys.add(k);
 for(const t of names(x)){
  const key=x.k+':'+t;dismissedNames.add(key);
  if(!yearOf(x))dismissedUnknownYear.add(key);
 }
}
function setDismissedState(items){
 dismissed=items;dismissedKeys.clear();dismissedNames.clear();dismissedUnknownYear.clear();
 for(const x of items)indexDismissal(x);
}
function readDismissed(){
 try{
  const raw=window.AfterimageCloud.storage.getItem(dismissedStorage)||'[]';
  if(raw===dismissedRaw)return;
  const rows=JSON.parse(raw);
  if(Array.isArray(rows)){setDismissedState(rows.filter(x=>x&&Number.isInteger(x.k)&&x.k>=0&&x.k<=3&&typeof x.t==='string'&&x.t.trim()));dismissedRaw=raw}
 }catch{/* Preserve the last known state if storage cannot be read. */}
}
function isDismissed(x){
 if(keys(x).some(k=>dismissedKeys.has(k)))return true;
 const missingYear=!yearOf(x);
 return names(x).some(t=>(missingYear?dismissedNames:dismissedUnknownYear).has(x.k+':'+t));
}
function commitDismissed(items){
 try{const raw=JSON.stringify(items);window.AfterimageCloud.storage.setItem(dismissedStorage,raw);dismissedRaw=raw;return true}
 catch{return false}
}
function dismiss(x){
 // Re-read before mutation to avoid losing an exclusion made in another open tab.
 readDismissed();
 if(isDismissed(x))throw Error('Это произведение уже исключено.');
 const entry={...identity(x),token:window.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)};
 if(!commitDismissed([...dismissed,entry]))throw Error('Не удалось сохранить исключение. Освободи место в браузере.');
 dismissed.push(entry);indexDismissal(entry);return entry;
}
function restoreDismissal(entry){
 readDismissed();
 const next=dismissed.filter(x=>x.token!==entry.token);
 if(next.length===dismissed.length)return true;
 if(!commitDismissed(next))return false;
 setDismissedState(next);return true;
}
readDismissed();
window.addEventListener('storage',e=>{if(e.key===dismissedStorage||e.key===null)readDismissed()});
function eligible(x){return typeof x?.t==='string'&&!!x.t.trim()&&!isDismissed(x)&&!stored(x)}
function enqueue(s,items){
 for(let x of items){
  if(!eligible(x))continue;
  const kk=keys(x);
  if(kk.some(k=>s.known.has(k)))continue;
  kk.forEach(k=>s.known.add(k));s.queue.push(x);
 }
}
function createSources(k){
 const source=(name,missing=false)=>({name,p:1,done:false,error:false,missing,retryAt:0,failures:0,lastStatus:0,window:null,windows:[]});
 if(k===0||k===1)return [source('TMDB',!settings.tmdb)];
 if(k===3)return [source('RAWG',!settings.rawg)];
 return [source('Open Library'),...(settings.googlebooks?[source('Google Books')]:[])];
}
async function request(s,url){
 const c=new AbortController(),abort=()=>c.abort();
 s.controller.signal.addEventListener('abort',abort,{once:true});
 if(s.controller.signal.aborted)c.abort();
 let t=setTimeout(abort,15000);
 try{
  let res=await fetch(url,{signal:c.signal});
  if(!res.ok){
   let err=Error('HTTP '+res.status);err.status=res.status;
   const val=res.headers?.get?.('Retry-After');
   if(val){const sec=Number(val);err.retryAfter=Number.isFinite(sec)?Math.max(0,sec*1000):Math.max(0,Date.parse(val)-Date.now())}
   throw err;
  }
  let body=await res.json();if(body.error||body.success===false)throw Error('Каталог недоступен');return body;
 }finally{clearTimeout(t);s.controller.signal.removeEventListener('abort',abort)}
}
function tmdbWindows(){
 const now=new Date().getFullYear(),windows=[];
 // The unrestricted popularity list is depth-limited. Explore narrower release windows next.
 windows.push({lo:(now+1)+'-01-01',hi:'2100-12-31',year:null});
 for(let y=now;y>=1870;y--)windows.push({lo:y+'-01-01',hi:y+'-12-31',year:y});
 return windows;
}
function advanceTmdb(src,capped){
 if(!src.window&&capped)src.windows=tmdbWindows();
 else if(src.window?.year&&capped){
  const y=src.window.year,months=Array.from({length:12},(_,i)=>{
   const m=String(i+1).padStart(2,'0'),end=new Date(y,i+1,0).getDate();
   return {lo:y+'-'+m+'-01',hi:y+'-'+m+'-'+end,year:null};
  });
  src.windows.unshift(...months);
 }
 if(src.windows.length){src.window=src.windows.shift();src.p=1;src.done=false}
 else src.done=true;
}
function russianBook(x){
 const a=mapRemote(2,x),ed=x.editions?.docs?.find(v=>v.language?.includes('rus')&&/[а-яё]/i.test(v.title||''));
 if(ed){a.t=ed.title;if(ed.key){a.fallbackImg=a.img;a.img='https://covers.openlibrary.org/b/olid/'+ed.key.split('/').pop()+'-M.jpg?default=false'}}
 a.genre=bookGenres.filter(g=>(x.subject||[]).some(z=>String(z).toLowerCase().includes(g[1]))).slice(0,3).map(g=>g[0]).join(' · ');
 return a;
}
async function getPage(s,src){
 let p=src.p,k=s.kind,j,items=[],last=false;
 if(src.name==='TMDB'){
  const q=new URLSearchParams({api_key:settings.tmdb,language:'ru-RU',sort_by:'popularity.desc',include_adult:'false',page:String(p)});
  if(src.window){const date=k===0?'primary_release_date':'first_air_date';q.set(date+'.gte',src.window.lo);q.set(date+'.lte',src.window.hi)}
  j=await request(s,'https://api.themoviedb.org/3/discover/'+(k===0?'movie':'tv')+'?'+q);
  if(!Array.isArray(j.results))throw Error('Некорректный ответ');
  items=j.results.filter(v=>!v.adult).map(v=>mapRemote(k,v));
  const pages=Number(j.total_pages),capped=p>=500;
  last=!j.results.length||capped||(Number.isFinite(pages)?p>=pages:j.results.length<20);
  if(last){advanceTmdb(src,capped&&j.results.length>0);return items}
 }else if(src.name==='RAWG'){
  const q=new URLSearchParams({key:settings.rawg,page_size:'24',ordering:'-added',page:String(p)});
  j=await request(s,'https://api.rawg.io/api/games?'+q);
  if(!Array.isArray(j.results))throw Error('Некорректный ответ');
  items=j.results.map(v=>mapRemote(3,v));last=!j.results.length||(!j.next&&p*24>=Number(j.count||0));
 }else if(src.name==='Open Library'){
  const q=new URLSearchParams({q:'language:rus',lang:'ru',sort:'readinglog',limit:'24',page:String(p),fields:'key,title,author_name,first_publish_year,cover_i,subject,ratings_average,editions,editions.key,editions.title,editions.language'});
  j=await request(s,'https://openlibrary.org/search.json?'+q);
  if(!Array.isArray(j.docs))throw Error('Некорректный ответ');
  items=j.docs.map(russianBook).filter(v=>/[а-яё]/i.test(v.t||''));
  last=!j.docs.length||p*24>=Number(j.numFound??j.num_found??Infinity);
 }else{
  const q=new URLSearchParams({q:'subject:fiction',langRestrict:'ru',printType:'books',maxResults:'24',startIndex:String((p-1)*24),key:settings.googlebooks});
  j=await request(s,'https://www.googleapis.com/books/v1/volumes?'+q);
  if(!Array.isArray(j.items)&&j.totalItems>0)throw Error('Некорректный ответ');
  items=(j.items||[]).map(mapGoogleBook).filter(v=>/[а-яё]/i.test(v.t||''));
  last=!(j.items||[]).length||p*24>=Number(j.totalItems||0);
 }
 src.p++;src.done=last;return items;
}
const BUFFER_LOW=6,BUFFER_TARGET=12;
function pendingSources(s){return s.sources.filter(v=>!v.done&&!v.error&&!v.missing)}
function available(s){return pendingSources(s).filter(v=>v.retryAt<=Date.now())}
function currentSourceNames(s){return s.sources.filter(v=>!v.missing).map(v=>v.name).join(' · ')}
function failSource(src,e){
 const status=Number(e?.status)||0;src.lastStatus=status;
 // Invalid credentials/access or a rejected request require attention; temporary failures do not.
 if([400,401,403,404,405,422].includes(status)){src.error=true;return}
 src.failures++;
 const backoff=Math.min(60000,1500*Math.pow(2,Math.min(6,src.failures-1)));
 src.retryAt=Date.now()+Math.max(backoff,Number(e?.retryAfter)||0,status===429?3000:0);
}
function wake(s,at){
 if(!alive(s))return;
 if(s.wakeTimer&&s.wakeAt<=at)return;
 clearTimeout(s.wakeTimer);s.wakeAt=at;
 s.wakeTimer=setTimeout(()=>{s.wakeTimer=0;s.wakeAt=0;kick(s)},Math.min(2147483647,Math.max(50,at-Date.now())));
}
async function refill(s){
 if(!alive(s)||s.fetching||s.queue.length>=BUFFER_TARGET||navigator.onLine===false||Date.now()<s.nextBatchAt)return;
 if(!available(s).length)return;
 s.fetching=true;let scanned=0;
 try{
  // Yield between small batches even when every page contains excluded items.
  for(let n=0;n<5&&alive(s)&&s.queue.length<BUFFER_TARGET&&navigator.onLine!==false;n++){
   const source=available(s);if(!source.length)break;
   let src=source[s.sourceCursor++%source.length];scanned++;
   try{
    let items=await getPage(s,src);
    if(!alive(s))return;
    src.failures=0;src.retryAt=0;src.lastStatus=0;enqueue(s,items);
   }catch(e){if(!alive(s))return;failSource(src,e)}
   warm(s);present(s);
  }
  // Automatically continue; this is only a network pacing delay, not a game limit.
  if(alive(s)&&scanned>=5&&s.queue.length<BUFFER_TARGET)s.nextBatchAt=Date.now()+1000;
 }finally{
  s.fetching=false;if(alive(s)){warm(s);kick(s)}
 }
}
function getRows(x,t=x.rate,o=null){
 if(x.k<2)return ratingSources(t,o).filter(v=>v.n!==null).map(v=>({label:v.badge,n:v.n}));
 let rows=[],n=numScore(t);
 if(n!==null)rows.push({label:x.k===3?'RAWG':x.ext?.startsWith('googlebooks:')?'Google Books':'Open Library',n});
 if(x.k===3&&Number(x.metacritic)>0&&Number(x.metacritic)<=100)rows.push({label:'MC',n:Number(x.metacritic)/10});
 return rows;
}
function prepare(s,x){
 if(s.ready.has(x))return s.ready.get(x);
 const record={value:null,promise:null};
 record.promise=(async()=>{
  const ratingJob=x.k<2&&settings.omdb?bounded(matchRatings(x),2800,null):Promise.resolve(null);
  let original=x.img||x.back||'',coverURL=await decodeCover(original);
  if(coverURL==='placeholder.svg'&&x.fallbackImg)coverURL=await decodeCover(x.fallbackImg);
  const c=coverURL!=='placeholder.svg'?coverURL:'';
  let [colors,r]=await Promise.all([
   c?(paletteCache.has(c)?Promise.resolve(paletteCache.get(c)):bounded(palette(c),2300,['#256da0','#7954b2'])):Promise.resolve(['#256da0','#7954b2']),
   ratingJob
  ]);
  if(c){paletteCache.set(c,colors);if(paletteCache.size>300)paletteCache.delete(paletteCache.keys().next().value)}
  return {cover:c,colors,rows:getRows(x,r?.t??x.rate,r?.o??null)};
 })().catch(()=>({cover:'',colors:['#256da0','#7954b2'],rows:getRows(x)})).then(v=>{record.value=v;return v});
 s.ready.set(x,record);return record;
}
function warm(s){
 if(!alive(s))return;
 s.queue=s.queue.filter(x=>{if(eligible(x))return true;s.ready.delete(x);return false});
 for(let x of s.queue.slice(0,2))prepare(s,x);
 let back=root.querySelector('.sw-back');
 if(back&&s.current){
  let x=s.queue[0],entry=x&&s.ready.get(x);
  if(entry)entry.promise.then(v=>{
   if(!alive(s)||!back.isConnected||s.queue[0]!==x||!eligible(x)||s.busy||s.drag)return;
   setBack(back,v);
  });
 }
}
function setBack(back,p){
 const img=back.querySelector('img');
 if(p?.cover){if(img.getAttribute('src')!==p.cover)img.src=p.cover;img.hidden=false}
 else {img.hidden=true;img.removeAttribute('src')}
}
function scoreHTML(p){
 if(!p.rows.length)return '<span class="sw-no-score">Нет оценок</span>';
 let avg=p.rows.reduce((a,b)=>a+b.n,0)/p.rows.length;
 return '<div class="sw-rating"><span class="sw-score">✦ '+avg.toLocaleString('ru-RU',{maximumFractionDigits:1})+'<small>/10</small></span><span class="sw-sources">'+p.rows.map(v=>'<span>'+esc(v.label)+'</span>').join('')+'</span></div>';
}
function setText(s,text){if(alive(s))root.querySelector('.sw-feedback').textContent=text||''}
function statusText(x){let old=stored(x);return old?.s===0?'В желаемом':old&&old.s!==2?status(old):''}
function chooseCategory(){
 root.innerHTML='<div class="sw-shell sw-setup"><div class="sw-head"><strong>AFTERSWIPE.</strong><button class="sw-close" data-sw="exit" aria-label="Закрыть">'+icons.close+'</button></div><div class="sw-intro"><h1>Вспомни<br>любимые истории.</h1><p>Выбери категорию — и пополняй библиотеку.</p></div><div class="sw-types">'+types.map((t,i)=>'<button data-sw="kind:'+i+'" style="--sw-color:'+ink[i]+'">'+glyph(i)+'<strong>'+esc(t)+'</strong></button>').join('')+'</div><div class="sw-explain"><span>'+icons.left+'<span>Не предлагать</span></span><span>'+icons.right+'<span>Завершено</span></span></div></div>';
 paintField(root,null,false);
}
function open(){
 if(root)return;
 readDismissed();
 openingScroll=window.scrollY;document.activeElement?.blur();globalController?.abort();clearTimeout(globalTimer);
 root=document.createElement('section');root.className='sw-overlay';
 root.setAttribute('role','region');root.setAttribute('aria-label','AFTERSWIPE');
 document.body.append(root);document.body.classList.add('swipemode');
 chooseCategory();
}
function stop(){
 if(game){game.controller.abort();game=null}
 if(root){root.remove();root=null}
 document.body.classList.remove('swipemode');page=0;render();
 window.scrollTo(0,openingScroll);
}
function begin(k){
 if(!root||!Number.isInteger(k)||k<0||k>3)return;
 readDismissed();
 if(game)game.controller.abort();
 game={id:++serial,kind:k,controller:new AbortController(),sources:createSources(k),queue:[],known:new Set(),ready:new Map(),sourceCursor:0,current:null,preparing:false,fetching:false,nextBatchAt:0,wakeTimer:0,wakeAt:0,busy:false,drag:null,last:null,added:0,total:0};
 let s=game;
 s.controller.signal.addEventListener('abort',()=>clearTimeout(s.wakeTimer),{once:true});
 root.innerHTML='<div class="sw-shell"><div class="sw-head"><div class="sw-head-label"><strong>AFTERSWIPE.</strong><small>'+esc(types[k])+'</small></div><button class="sw-close" data-sw="exit" aria-label="Закрыть">'+icons.close+'</button></div><div class="sw-session"><span id="swCount">Отмечено 0</span><button data-sw="categories">Категория ⌄</button></div><div class="sw-deck" aria-live="polite"></div><div class="sw-controls"><button data-sw="skip" class="sw-no">'+icons.left+'<span>'+skipText[k]+'</span></button><button data-sw="wish" class="sw-wish">'+eye+'<span>В желаемое</span></button><button data-sw="seen" class="sw-yes">'+icons.right+'<span>'+seenText[k]+'</span></button></div><div class="sw-extras"><button data-sw="undo" aria-label="Отменить последнее действие">'+icons.undo+'Отменить</button><button data-sw="info">'+icons.info+'Информация</button></div><div class="sw-feedback" role="status" aria-live="polite"></div></div>';
 paintField(root,null,false);refreshControls(s);
 kick(s)
}
function refreshControls(s){
 if(!alive(s))return;
 let card=!!s.current&&!!s.prepared&&!s.preparing&&!s.busy,old=s.current&&stored(s.current);
 for(let a of ['skip','seen','wish','info','undo']){
  const b=root.querySelector('[data-sw="'+a+'"]');if(!b)continue;
  b.disabled=a==='undo'?!s.last||s.busy:!card;
  if(a==='wish'&&card){
   b.querySelector('span').textContent=old?.s===0?'В желаемом':old?'В библиотеке':'В желаемое';
   if(old&&old.s!==0)b.disabled=true;
  }
 }
 $('#swCount').textContent='Отмечено '+s.added;
}
function showState(s,type){
 if(!alive(s)||s.current&&s.prepared)return;
 let deck=root.querySelector('.sw-deck'),heading='',message='',actions='';
 if(type==='loading'){
  heading='Подбираем карточки';message=currentSourceNames(s)||'Каталоги';
 }else if(type==='waiting'){
  const offline=navigator.onLine===false,rate=pendingSources(s).some(v=>v.lastStatus===429),retry=pendingSources(s).some(v=>v.failures>0);
  heading=offline?'Ждём интернет':rate?'Ждём ответ каталога':retry?'Восстанавливаем связь':'Ищем дальше';
  message=offline?'Карточки появятся автоматически, когда вернётся сеть.':rate?'Каталог временно ограничил запросы. Продолжим автоматически.':retry?'Повторяем запрос автоматически. Твои отметки сохранены.':'Исключённые и сохранённые карточки не повторяются.';
 }else{
  const missing=s.sources.every(v=>v.missing),blocked=s.sources.find(v=>v.error);
  if(missing){heading='Нужен ключ каталога';message='Подключи '+s.sources.map(v=>v.name).join(', ')+' в настройках.';actions='<button data-sw="exit">На главную</button>'}
  else if(blocked){const status=blocked.lastStatus;heading=status===401||status===403?'Нет доступа к каталогу':'Каталог отклонил запрос';message=blocked.name+' (HTTP '+status+'). '+(status===401||status===403?'Проверь ключ и доступ к источнику в настройках.':'Попробуй повторить позже.')+' Твои отметки сохранены.';actions='<button class="sw-solid" data-sw="retry">Повторить запрос</button><button data-sw="exit">На главную</button>'}
  else{heading='Новых карточек пока нет';message='Доступные подборки исчерпаны. Исключённые не повторяются.';actions='<button class="sw-solid" data-sw="restart">Проверить снова</button>'}
  actions+='<button data-sw="categories">Другая категория</button>';
 }
 const stamp=type+'|'+heading+'|'+message;
 if(deck.querySelector('.sw-state')?.dataset.state!==stamp){
  deck.innerHTML='<div class="sw-state" data-state="'+esc(stamp)+'">'+(type==='end'?'':loadingDots())+'<h2>'+esc(heading)+'</h2><p>'+esc(message)+'</p>'+actions+'</div>';
 }
 refreshControls(s);
}
function kick(s){
 if(!alive(s))return;
 present(s);
 const showing=!!s.current||s.preparing||s.busy;
 if(s.fetching){if(!showing)showState(s,'loading');return}
 if(s.queue.length>=BUFFER_LOW||s.busy)return;
 const pending=pendingSources(s);
 if(!pending.length){if(!showing)showState(s,'end');return}
 const now=Date.now(),offline=navigator.onLine===false;
 const nextAt=Math.max(s.nextBatchAt,Math.min(...pending.map(v=>v.retryAt)),offline?now+15000:0);
 if(nextAt>now){
  if(!showing)showState(s,'waiting');
  wake(s,nextAt);return
 }
 clearTimeout(s.wakeTimer);s.wakeTimer=0;s.wakeAt=0;
 if(!showing)showState(s,'loading');
 refill(s);
}
async function present(s){
 if(!alive(s)||s.current||s.preparing||s.busy)return;
 let x;
 while(s.queue.length){let item=s.queue.shift();if(eligible(item)){x=item;break}s.ready.delete(item)}
 if(!x)return;
 s.current=x;s.preparing=true;s.prepared=null;
 if(!s.ready.get(x)?.value)showState(s,'loading');refreshControls(s);
 let p=await prepare(s,x).promise;
 if(!alive(s)||s.current!==x)return;
 if(!eligible(x)){s.ready.delete(x);s.current=null;s.preparing=false;s.prepared=null;kick(s);return}
 s.prepared=p;s.preparing=false;drawCard(s);
 warm(s);
 kick(s);
}
function drawCard(s){
 if(!alive(s)||!s.current||!s.prepared)return;
 let x=s.current,p=s.prepared,deck=root.querySelector('.sw-deck');
 let year=x.y|| (x.editionYear?'Изд. '+x.editionYear:'');
 let genres=libraryGenres(x).slice(0,3).join(' · ')||x.genre||x.author||'';
 let meta=[year,genres].filter(Boolean).join(' · ');
 deck.innerHTML='<div class="sw-back" aria-hidden="true"><img alt="" hidden></div><article class="sw-card '+(x.k===3?'landscape':'')+'" aria-label="'+esc(x.t)+'" tabindex="0"><div class="sw-poster">'+(p.cover?'<img draggable="false" alt="" src="'+esc(p.cover)+'">':'<div class="sw-no-cover">'+glyph(x.k)+'<small>Нет обложки</small></div>')+'</div><div class="sw-shade"></div><div class="sw-copy">'+(statusText(x)?'<div class="sw-entry-status">'+esc(statusText(x))+'</div>':'')+'<h2>'+esc(x.t)+'</h2><p>'+esc(meta||formatNames[x.k])+'</p>'+scoreHTML(p)+'</div><div class="sw-choice" aria-hidden="true"></div></article>';
 let card=deck.querySelector('.sw-card'),img=card.querySelector('.sw-poster img');
 if(img)img.onerror=()=>{img.parentElement.innerHTML='<div class="sw-no-cover">'+glyph(x.k)+'<small>Нет обложки</small></div>'};
 card.style.setProperty('--sw-card-color',p.colors[0]);card.style.setProperty('--sw-card-color2',p.colors[1]);
 if(mot())card.classList.add('sw-enter');
 bindDrag(s,card);paintField(root,p.colors,false);refreshControls(s);
}
function updateLibrary(next){
 const prev=data;data=next;
 try{save();return true}catch{data=prev;return false}
}
function transact(s,action){
 const x=s.current,p=s.prepared;
 if(stored(x))throw Error('Это произведение уже есть в библиотеке.');
 let after=null,removed=null;
 if(action==='skip'){removed=dismiss(x)}else{
  const remote={...x};for(let k of ['id','r','s','p','n','f','finishedAt'])delete remote[k];
  if(p.cover)remote.img=p.cover;
  if(p.rows.length)remote.platformRating={value:p.rows.reduce((n,r)=>n+r.n,0)/p.rows.length,sources:p.rows.length,at:Date.now()};
  after={...remote,id:window.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),s:action==='seen'?2:0,r:0,p:action==='seen'?100:0,n:'',f:false,finishedAt:action==='seen'?Date.now():null};
  if(!updateLibrary([...data,after]))throw Error('Не удалось сохранить. Освободи место в браузере.');
 }
 return {item:x,prepared:p,before:null,after,removed,changed:!!after,action};
}
function transition(card,x,y,angle,opacity){
 if(!card)return Promise.resolve();
 card.classList.remove('sw-enter');card.style.transition=mot()?'transform .24s cubic-bezier(.25,.7,.25,1), opacity .24s ease':'none';
 card.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg)';card.style.opacity=opacity;
 return new Promise(r=>setTimeout(r,mot()?245:0))
}
async function decide(s,action,dx=0){
 if(!alive(s)||s.busy||s.preparing||!s.current||!s.prepared||modalEl.open)return;
 if(!eligible(s.current)){s.ready.delete(s.current);s.current=null;s.prepared=null;s.drag=null;root.querySelector('.sw-deck').textContent='';kick(s);return}
 s.busy=true;refreshControls(s);
 let oldLast=s.last,tx;
 try{tx=transact(s,action)}
 catch(e){setText(s,e.message);s.busy=false;resetDrag(s,root.querySelector('.sw-card'));refreshControls(s);return}
 s.last=tx;s.total++;if(tx.changed)s.added++;
 if(oldLast&&oldLast.item!==s.current)s.ready.delete(oldLast.item);
 setText(s,action==='seen'?'Добавлено в завершённое':action==='wish'?(tx.changed?'Добавлено в желаемое':'Уже в желаемом'):'Больше не предложим');
 refreshControls(s);
 let card=root.querySelector('.sw-card'),direction=action==='skip'?-1:1;
 if(card){
  showChoice(card,action,1);
  if(action==='wish')await transition(card,0,-Math.max(root.clientHeight,480),-4,0);
  else await transition(card,direction*Math.max(window.innerWidth*1.35,Math.abs(dx)+160),direction*45,direction*22,0);
 }
 if(!alive(s))return;
 s.current=null;s.prepared=null;s.busy=false;s.drag=null;
 // Between cards only a ready card or the loading state is visible.
 root.querySelector('.sw-deck').textContent='';kick(s);refreshControls(s);
}
function undo(s){
 if(!alive(s)||s.busy||!s.last)return;
 let tx=s.last;
 if(tx.removed&&!restoreDismissal(tx.removed)){setText(s,'Не удалось отменить исключение');return}
 if(tx.after){
  const n=data.findIndex(x=>x.id===tx.after.id),next=[...data];
  if(n<0){setText(s,'Запись изменилась, отмена недоступна');s.last=null;refreshControls(s);return}
  if(tx.before)next[n]=tx.before;else next.splice(n,1);
  if(!updateLibrary(next)){setText(s,'Не удалось отменить изменение');return}
 }
 if(s.current)s.queue.unshift(s.current);
 s.last=null;s.total=Math.max(0,s.total-1);if(tx.changed)s.added=Math.max(0,s.added-1);
 s.current=tx.item;s.prepared=tx.prepared;s.drag=null;s.preparing=false;setText(s,'Последнее действие отменено');if(!eligible(tx.item)){s.current=null;s.prepared=null;root.querySelector('.sw-deck').textContent='';kick(s)}else{drawCard(s);warm(s)}
}
function showChoice(card,action,strength){
 card.style.setProperty('--sw-strength',String(Math.max(0,Math.min(1,strength))));
 if(card.dataset.choice!==(action||'')){card.dataset.choice=action||'';card.querySelector('.sw-choice').textContent=action==='skip'?'Не предлагать':action==='seen'?'Завершено':action==='wish'?'В желаемое':''}
}
function resetDrag(s,card){
 s.drag=null;if(!card)return;card.classList.remove('sw-dragging','sw-enter');
 card.style.transition=mot()?'transform .28s cubic-bezier(.2,.8,.2,1)':'none';card.style.transform='';card.style.opacity='';
 showChoice(card,'',0);
}
function bindDrag(s,card){
 card.addEventListener('pointerdown',e=>{
  if(!alive(s)||s.busy||s.preparing||s.drag||modalEl.open||e.button!==0)return;
  card.classList.remove('sw-enter');card.style.transition='none';card.classList.add('sw-dragging');
  s.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),width:card.offsetWidth,dx:0,dy:0};
  try{card.setPointerCapture(e.pointerId)}catch{}
 });
 card.addEventListener('pointermove',e=>{
  const d=s.drag;if(!d||d.id!==e.pointerId||s.busy)return;
  d.dx=e.clientX-d.x;d.dy=e.clientY-d.y;
  let a=Math.max(-17,Math.min(17,d.dx/18)),strength=Math.abs(d.dx)/Math.max(70,d.width*.32);
  card.style.transform='translate3d('+d.dx+'px,'+d.dy*.22+'px,0) rotate('+a+'deg)';
  showChoice(card,Math.abs(d.dx)>12?(d.dx>0?'seen':'skip'):'',strength);
 });
 card.addEventListener('pointerup',e=>{
  let d=s.drag;if(!d||d.id!==e.pointerId)return;
  d.dx=e.clientX-d.x;d.dy=e.clientY-d.y;
  s.drag=null;card.classList.remove('sw-dragging');
  let far=Math.abs(d.dx)>=Math.max(66,d.width*.26),
      fast=Math.abs(d.dx)>40&&Math.abs(d.dx)/Math.max(1,performance.now()-d.t)>.65,
      horizontal=Math.abs(d.dx)>Math.abs(d.dy)*1.25;
  if(horizontal&&(far||fast))decide(s,d.dx>0?'seen':'skip',d.dx);else resetDrag(s,card);
 });
 for(let event of ['pointercancel','lostpointercapture'])card.addEventListener(event,e=>{if(s.drag?.id===e.pointerId)resetDrag(s,card)});
 card.addEventListener('dragstart',e=>e.preventDefault());
}
function backToCategories(){if(game)game.controller.abort();game=null;chooseCategory()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sw]');if(!b||b.disabled)return;
 let [a,v]=b.dataset.sw.split(':'),s=game;
 if(a==='open')open();
 else if(a==='exit')stop();
 else if(a==='kind')begin(+v);
 else if(a==='categories')backToCategories();
 else if(a==='restart'&&s)begin(s.kind);
 else if(a==='retry'&&s){s.sources.forEach(v=>{if(v.error){v.error=false;v.retryAt=0;v.failures=0;v.lastStatus=0}});kick(s)}
 else if(s&&['skip','wish','seen'].includes(a))decide(s,a);
 else if(a==='undo'&&s)undo(s);
 else if(a==='info'&&s?.current&&!s.busy&&!s.preparing&&!modalEl.open){
  resetDrag(s,root.querySelector('.sw-card'));
  openPrepared(s.current,false,null,false,'swipe');
 }
});
window.addEventListener('online',()=>{if(game){game.sources.forEach(v=>{if(!v.error&&v.lastStatus===0)v.retryAt=0});clearTimeout(game.wakeTimer);game.wakeTimer=0;game.wakeAt=0;kick(game)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&game)kick(game)});
document.addEventListener('keydown',e=>{
 if(!root||modalEl.open)return;
 if(e.key==='Escape'){e.preventDefault();stop()}
 if(game?.current&&!e.repeat&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();decide(game,e.key==='ArrowRight'?'seen':'skip')}
});
/* Paint organic cold-light ribbons once per palette, then move the cached texture. */
const canvases=new WeakMap();
function paintField(host,colors,promo){
 if(!host)return;
 const key=(colors||['#31bfd1','#6958c9']).join('|'),old=canvases.get(host);
 if(old?.key===key&&old.canvas.isConnected)return;
 const w=540,h=promo?300:760,c=document.createElement('canvas');
 const scale=2;c.width=w*scale;c.height=h*scale;c.className='sw-light'+(promo?' sw-promo-light':'');c.setAttribute('aria-hidden','true');
 let ctx=c.getContext('2d');if(!ctx)return;ctx.scale(scale,scale);
 let seed=3187;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 ctx.fillStyle='#080a11';ctx.fillRect(0,0,w,h);
 function glow(x,y,rx,ry,col,op){
  ctx.save();ctx.translate(x*w,y*h);ctx.scale(rx*w,ry*h);
  let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  ctx.globalAlpha=op;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 let [a,b]=colors||['#35d9ce','#8a59ed'];
 glow(promo?.9:.83,.16,.72,.72,a,promo?.88:.7);
 glow(promo?.68:.16,.78,.62,.65,b,.48);
 glow(.98,.73,.45,.58,'#36e8dd',promo?.86:.22);
 ctx.globalCompositeOperation='screen';
 // Broad curved light bands give the cold field a soft optical core, rather than a flat gradient.
 const band=promo?122:0;
 for(let j=0;j<3;j++){
  const o=band+j*35;
  ctx.beginPath();ctx.moveTo(w*.02+o,-h*.19);
  ctx.bezierCurveTo(w*.95+o,h*.04,w*.10+o,h*.40,w*.42+o,h*.59);
  ctx.bezierCurveTo(w*.72+o,h*.79,w*.27+o,h*.94,w*.63+o,h*1.12);
  let g=ctx.createLinearGradient(w*.15,0,w,h);
  g.addColorStop(0,'#5062dd');g.addColorStop(.28,'#38d3df');g.addColorStop(.46,'#bbfff1');g.addColorStop(.69,'#9979eb');g.addColorStop(1,'#4265bc');
  ctx.strokeStyle=g;ctx.lineCap='round';
  for(let [width,alpha] of [[92,.065],[58,.095],[30,.13],[13,.20],[4,.34]]){
   ctx.lineWidth=width;ctx.globalAlpha=alpha*(promo?1:.62);ctx.stroke()
  }
 }
 ctx.globalAlpha=1;
 const offset=promo?118:0;
 for(let i=0;i<78;i++){
  const t=i/77,spread=(t-.5)*155,dx=offset+spread;
  ctx.beginPath();ctx.moveTo(w*.12+dx,-h*.23);
  ctx.bezierCurveTo(w*.92+dx,h*.17,w*.10+dx,h*.35,w*.52+dx,h*.58);
  ctx.bezierCurveTo(w*.85+dx,h*.8,w*.64+dx,h*.96,w*.89+dx,h*1.18);
  let g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#1c9da866');g.addColorStop(.28,'#a4fff3b0');g.addColorStop(.57,'#8471de88');g.addColorStop(1,'#48b8ef55');
  ctx.strokeStyle=g;ctx.globalAlpha=(.16+.24*Math.sin(t*Math.PI))*(promo?1:.55);ctx.lineWidth=1+rnd()*2.2;ctx.stroke();
  if(i%8===0){ctx.lineWidth=32;ctx.globalAlpha=promo?.055:.035;ctx.stroke()}
 }
 ctx.globalCompositeOperation='overlay';ctx.globalAlpha=1;
 let tile=document.createElement('canvas');tile.width=tile.height=160;let tc=tile.getContext('2d'),im=tc.createImageData(160,160);
 for(let i=0;i<im.data.length;i+=4){let n=rnd()+rnd()-1;im.data[i]=im.data[i+1]=im.data[i+2]=n>0?255:0;im.data[i+3]=Math.abs(n)*105*.60}
 tc.putImageData(im,0,0);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,c.width,c.height);ctx.globalCompositeOperation='source-over';
 host.prepend(c);canvases.set(host,{key,canvas:c});
 if(old?.canvas.isConnected){old.canvas.classList.add('sw-light-out');setTimeout(()=>old.canvas.remove(),mot()?550:0)}
}
function paintPromo(){let hero=document.querySelector('.swipehero');if(hero)paintField(hero,null,true)}
new MutationObserver(paintPromo).observe($('#view'),{childList:true});
paintPromo();
})();
