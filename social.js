/* AFTERIMAGE Beta 2 — social UI, private by default. All access enforced by the ai_social RPC. */
window.AfterimageSocial=(()=>{
'use strict';
const q=s=>document.querySelector(s),api=(cmd,a={})=>window.AfterimageCloud.social(cmd,a),uniq=a=>[...new Set(a)],fmt=n=>Number(n).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
const awardIds=['rate-1','rate-10','rate-100','rate-250','rate-500','watch-1','watch-25','watch-100','all-formats'],awardNames=['Первый штрих','Свой взгляд','Кинокритик','Знаток кино','Маэстро','Первый сеанс','Киномарафон','В мире кино','Четыре мира'];
const labels=['Фильмы','Сериалы','Книги','Игры'],singular=['Фильм','Сериал','Книга','Игра'],inks=['#ff9870','#b49aff','#73d8ff','#ff92bf'];
const state={config:null,loaded:false,loading:false,err:'',view:'list',list:[],search:null,query:'',feed:[],feedMore:false,feedLoaded:false,profile:null,profileTab:0,returnView:'list',library:[],libMore:false,libLoaded:false,cutoff:false,reviews:[],reviewsMore:false,reviewsLoaded:false,kind:-1,busy:false};
let epoch=0,active=false,loadingKey='',modalSeq=0,registeredHandle='';
function activePage(){return page===5}
function update(){if(activePage())render()}
function eMessage(e){if(e?.status===404)return 'Раздел ещё не подключён к базе. Установи SQL-обновление Beta 2, затем попробуй снова.';if(e?.status===409)return 'Этот @никнейм уже занят. Выбери другой.';if(e?.status===403||e?.status===401)return 'Нет доступа. Возможно, пользователь удалил заявку или изменил приватность.';if(e?.status===400)return 'Не удалось сохранить. Проверь введённые данные.';return 'Не удалось подключиться. Попробуй снова.'}
function setError(e){state.err=typeof e==='string'?e:eMessage(e)}
function validHandle(s){return /^[a-z0-9_]{3,32}$/.test(s)}
const handleOf=s=>String(s||'').trim().replace(/^@/,'').toLowerCase();
function badge(id,big=false){let i=awardIds.indexOf(id);return i<0?'':`<span class="ach-art social-badge ${big?'big':''}" title="${esc(awardNames[i])}" style="--ax:${50*(i%3)}%;--ay:${50*Math.floor(i/3)}%"></span>`}
function pins(p){return uniq(Array.isArray(p?.pins)?p.pins:[]).slice(0,3).map(id=>badge(id)).join('')}
function avatar(p,big=false){const photo=typeof p?.photo==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.photo)&&p.photo.length<=160000?p.photo:'';
 const first=(p?.name||p?.handle||'?').trim().slice(0,1).toUpperCase(),h=[...String(p?.id||p?.handle||'')].reduce((n,c)=>(n+c.charCodeAt(0))%360,0);
 return `<span class="social-avatar ${big?'large':''}" style="--av:${h}">${photo?`<img alt="" src="${esc(photo)}">`:esc(first)}</span>`}
function poster(x){const url=String(x?.img||'');return `<img class="social-poster" src="${esc(/^https:\/\//.test(url)?url:'placeholder.svg')}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='placeholder.svg'">`}
function personName(p){return `<span class="social-person-name"><b>${esc(p?.name||p?.handle||'Пользователь')}</b><span class="social-pins">${pins(p)}</span></span>`}
function personRow(p,buttonHTML=''){if(!p)return '';return `<div class="social-person" ${buttonHTML?"":`data-social="profile:${esc(p.id)}"`}>${avatar(p)}<div class="social-text">${personName(p)}<small>@${esc(p.handle)}</small></div>${buttonHTML||`<button class="social-chevron" data-social="profile:${esc(p.id)}" aria-label="Открыть профиль">›</button>`}</div>`}
const button=(act,txt,cls='')=>`<button type="button" class="${cls||'social-btn'}" data-social="${esc(act)}">${txt}</button>`;
function shell(inner){return `<section class="social-page">${inner}</section>`}
function head(title='Друзья',back=false,action=''){return `<div class="social-head">${back?button('back','‹','social-circle'):''}<h1>${title}</h1>${action}</div>`}
const tabs=()=>`<div class="social-segments">${button('list','Друзья',state.view==='list'?'chosen':'')}${button('feed','Лента',state.view==='feed'?'chosen':'')}</div>`;
function error(){return state.err?`<div class="social-error" role="status">${esc(state.err)}</div>`:''}
function empty(text){return `<div class="social-empty">${text}</div>`}
function setupHTML(){let p=state.config||{},h=p.handle||handleOf(settings.profile?.handle);
 return head(p.handle?'Настройки друзей':'Друзья',!!p.handle)+`<div class="social-setup glass"><h2>${p.handle?'Приватность':'Создай социальный профиль'}</h2><p>Никнейм нужен, чтобы друзья могли найти тебя. Почта не отображается.</p><form id="social-config-form"><label>Никнейм<input id="social-handle" value="${esc(h)}" placeholder="film_fan" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="32" required></label><small>3–32 символа: латинские буквы, цифры и _.</small><label class="social-toggle"><span><b>Библиотека и аура</b><small>Подтверждённые друзья увидят библиотеку, оценки, даты завершения, любимые произведения и статистику.</small></span><input type="checkbox" id="social-share-library" ${p.share_library?'checked':''}></label><label class="social-toggle"><span><b>Активность в ленте</b><small>После включения новые оценки, завершения и награды будут видны друзьям.</small></span><input type="checkbox" id="social-share-activity" ${p.share_activity?'checked':''}></label><p>Отзывы публикуются отдельно. Личные заметки никому не показываются.</p><button class="primary" type="submit" ${state.busy?'disabled':''}>Сохранить</button></form></div>${error()}`;
}
function actions(found){if(!found?.person)return '';let p=found.person,k=found.state;
 if(k==='friend')return button('profile:'+p.id,'Профиль');
 if(k==='incoming')return button('accept:'+p.id,'Принять','social-btn accent');
 if(k==='outgoing')return button('remove:'+p.id,'Отменить');
 return button('request:'+p.id,'Добавить','social-btn accent')}
function listHTML(){const people=state.list.filter(x=>x.accepted),incoming=state.list.filter(x=>!x.accepted&&x.incoming),out=state.list.filter(x=>!x.accepted&&!x.incoming);
 return head('Друзья',false,button('settings','⚙','social-circle'))+tabs()+`<form id="social-search-form" class="social-search"><span>${symbol('search')}</span><input id="social-search" value="${esc(state.query)}" placeholder="Найти по @никнейму" aria-label="Найти по никнейму" autocomplete="off" autocapitalize="none"><button type="submit" ${state.busy?'disabled':''}>Найти</button></form>${error()}${state.search===false?empty('Пользователь не найден. Проверь @никнейм.'):(state.search?'<div class="social-list glass">'+personRow(state.search.person,actions(state.search))+'</div>':'')}
 <button class="social-requests glass" data-social="requests"><span><b>Заявки в друзья</b><small>${incoming.length?incoming.length+' новых':out.length?out.length+' отправлено':'Нет новых заявок'}</small></span>${incoming.length?'<b class="social-count">'+incoming.length+'</b>':''}<span class="social-arrow">›</span></button><h2>Мои друзья <small>· ${people.length}</small></h2>${people.length?'<div class="social-list glass">'+people.map(x=>personRow(x.person)).join('')+'</div>':empty('Пока нет друзей. Найди человека по его @никнейму.')}${button('refresh','Обновить','social-link')}`;
}
function requestsHTML(){let incoming=state.list.filter(x=>!x.accepted&&x.incoming),out=state.list.filter(x=>!x.accepted&&!x.incoming);
 return head('Заявки',true)+error()+'<h2>Входящие</h2>'+(incoming.length?'<div class="social-list glass">'+incoming.map(x=>personRow(x.person,button('accept:'+x.person.id,'Принять','social-btn accent')+button('remove:'+x.person.id,'×','social-circle'))).join('')+'</div>':empty('Нет входящих заявок.'))+'<h2>Исходящие</h2>'+(out.length?'<div class="social-list glass">'+out.map(x=>personRow(x.person,button('remove:'+x.person.id,'Отменить'))).join('')+'</div>':empty('Нет исходящих заявок.'));
}
function timeAgo(t){let n=Date.parse(t),mins=Math.floor((Date.now()-n)/60000);if(!Number.isFinite(mins)||mins<1)return 'Только что';if(mins<60)return mins+' мин назад';if(mins<1440)return Math.floor(mins/60)+' ч назад';if(mins<2880)return 'Вчера';return new Date(n).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}
function eventCard(v,profile=false){let p=v.person||{},x=v.item,r=Number(x?.r)||0,verb={review:'Отзыв',rating:'Новая оценка',done:'Завершено',award:'Новое достижение'}[v.kind]||'Активность';
 let top=profile?'':`<button class="social-feed-person" data-social="profile:${esc(p.id)}">${avatar(p)}<span>${personName(p)}<small>${verb}</small></span><small class="social-time">${esc(timeAgo(v.at))}</small></button>`;
 if(v.kind==='award')return `<article class="social-feedcard glass">${top}<div class="social-award">${badge(v.entry,true)}<strong>${esc(awardNames[awardIds.indexOf(v.entry)]||'Достижение')}</strong></div></article>`;
 if(!x)return '';
 return `<article class="social-feedcard glass">${top}<div class="social-work">${poster(x)}<div><h3>${esc(x.t)}</h3><small>${esc(x.y||'')} · ${singular[x.k]||''}</small>${r>0?`<div class="social-rate">${fmt(r)} <small>/ 10</small></div>`:''}${profile?`<small>${esc(timeAgo(v.at))}</small>`:''}</div></div>${v.kind==='review'?`<p class="social-review-text">${esc(v.body||'')}</p>`:''}</article>`;
}
function feedHTML(){return head('Друзья',false,button('settings','⚙','social-circle'))+tabs()+error()+(state.feed.length?state.feed.map(x=>eventCard(x)).join(''):empty(state.loading?'Загружаем активность…':'Здесь появятся отзывы и активность твоих друзей.'))+(state.feedMore?button('feedmore','Показать ещё','social-link'):'')+button('refresh','Обновить','social-link')}
function mediaCard(x){return `<button class="social-covercard" data-social="work:${esc(x.id)}">${poster(x)}<div><b>${esc(x.t||'')}</b><small>${Number(x.r)>0?'★ '+fmt(x.r):esc(x.y||'')}</small></div></button>`}
function profileHTML(){
 let p=state.profile;if(!p)return head('Профиль друга',true)+error()+empty(state.loading?'Загружаем профиль…':'Профиль недоступен.');
 let content='';
 if(state.profileTab===0){
  content=p.share_library?'<h2>Любимые фильмы</h2>'+((p.favorites||[]).length?'<div class="social-covers">'+p.favorites.map(mediaCard).join('')+'</div>':empty('Любимые фильмы пока не выбраны.')):empty('Библиотека и статистика закрыты.');
  content+='<h2>Последний отзыв</h2>'+(state.reviews.length?eventCard(state.reviews[0],true):empty(state.loading?'Загружаем…':'Пока нет опубликованных отзывов.'));
 }else if(state.profileTab===1){
  if(!p.share_library)content=empty('Друг пока не открыл библиотеку.');
  else {let a=state.library.filter(x=>state.kind<0||x.k===state.kind);content=`<div class="social-kinds">${['Всё',...labels].map((s,i)=>button('kind:'+(i-1),s,state.kind===i-1?'chosen':'')).join('')}</div>`+(a.length?'<div class="social-covers">'+a.map(mediaCard).join('')+'</div>':empty(state.loading?'Загружаем библиотеку…':'Пока ничего нет.'))+(state.libMore?button('libmore','Загрузить ещё','social-link'):'')}
 }else if(state.profileTab===2){content=state.reviews.length?state.reviews.map(x=>eventCard(x,true)).join(''):empty(state.loading?'Загружаем отзывы…':'Пока нет опубликованных отзывов.');if(state.reviewsMore)content+=button('reviewsmore','Показать ещё','social-link')}
 else content=statsHTML(p);
 return head('Профиль друга',true,button('removefriend','···','social-circle'))+`<div class="social-identity">${avatar(p,true)}<div class="social-text">${personName(p)}<small>@${esc(p.handle)}</small></div></div>${p.status||p.bio?`<p class="social-bio">${esc([p.status,p.bio].filter(Boolean).join(' · '))}</p>`:''}${p.counts?`<div class="social-stats glass">${labels.map((n,i)=>`<div><b style="color:${inks[i]}">${Number(p.counts[i])||0}</b><small>${n}</small></div>`).join('')}</div>`:''}<div class="social-friend-status">✓ Вы друзья</div><div class="social-profile-tabs">${['Обзор','Библиотека','Отзывы','Статистика'].map((n,i)=>button('pt:'+i,n,state.profileTab===i?'chosen':'')).join('')}</div>${error()}${content}`;
}
function normalizedGenres(x){return uniq(libraryGenres(x).map(v=>String(v).trim().toLocaleLowerCase('ru-RU')).filter(Boolean))}
function distribution(items){let weights=new Map(),count=0;
 for(let x of distinctWorks(items.filter(x=>x.s===2))){let g=normalizedGenres(x);if(!g.length)continue;count++;for(let n of g){let key=x.k+'|'+n;weights.set(key,(weights.get(key)||0)+1/g.length)}}
 if(count)for(let [k,v] of weights)weights.set(k,v/count);return {weights,count}}
function titleKey(x){return String(x.t||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' ')}
function extKey(x){return x.ext?x.k+'|'+String(x.ext):''}
function fallbackKey(x){const y=String(x.y||'').trim();return y&&titleKey(x)?x.k+'|'+titleKey(x)+'|'+y:''}
function distinctWorks(items){let seenExt=new Set(),seenTitles=new Set(),out=[];for(let x of [...items.filter(extKey),...items.filter(x=>!extKey(x))]){let e=extKey(x),t=fallbackKey(x);
 if((e&&seenExt.has(e))||(!e&&t&&seenTitles.has(t)))continue;
 if(e)seenExt.add(e);if(t)seenTitles.add(t);out.push(x)}return out}
function rated(x){return x.s===2&&Number(x.r)>0&&Number(x.r)<=10}
function sharedRatings(a,b){const aa=distinctWorks(a.filter(rated)),bb=distinctWorks(b.filter(rated)),used=new Set(),ext=new Map(),titles=new Map();
 bb.forEach((v,i)=>{let e=extKey(v),t=fallbackKey(v);if(e)ext.set(e,i);if(t){let ar=titles.get(t)||[];ar.push(i);titles.set(t,ar)}});let out=[];
 for(let x of aa){let e=extKey(x),t=fallbackKey(x),i=e?ext.get(e):undefined;if(i==null||used.has(i))i=(titles.get(t)||[]).find(j=>!used.has(j)&&(!e||!extKey(bb[j])));if(i==null||used.has(i))continue;
 used.add(i);let y=bb[i];out.push({x,y,d:Math.abs(Number(x.r)-Number(y.r))})}return out.sort((a,b)=>a.d-b.d||Number(b.x.r)-Number(a.x.r))}
function compatibility(a,b){let A=distribution(a),B=distribution(b),pairs=sharedRatings(a,b),genre=null,rating=null,overall=null;
 if(A.count>=5&&B.count>=5)genre=100*[...A.weights].reduce((n,[k,v])=>n+Math.min(v,B.weights.get(k)||0),0);
 if(pairs.length>=3)rating=100*(1-pairs.reduce((n,x)=>n+x.d,0)/(10*pairs.length));
 if(genre!=null&&rating!=null)overall=Math.round(.7*genre+.3*rating);
 return {genre:genre==null?null:Math.round(genre),rating:rating==null?null:Math.round(rating),overall,pairs}
}
function auraModel(items){let l=items.filter(x=>x.s===2),g=genreWeights(l).slice(0,3),recent=l.filter(x=>x.finishedAt).sort((a,b)=>b.finishedAt-a.finishedAt).slice(0,5),r=genreWeights(recent);
 let shares=labels.map((_,i)=>l.filter(x=>x.k===i).length/(l.length||1)),main=shares.indexOf(Math.max(...shares)),h=g.map(v=>hue(v[0])),base=h[0]??[22,263,193,330][main],palette=[base,h[1]??base+32,h[2]??base-32];
 return {shares,base,palette,accent:r.length?hue(r[0][0]):palette[2],label:l.length?['Свет','Ритм','Нити','Импульс'][main]+' · '+(g[0]?.[0]||labels[main].toLowerCase()):'Первые оттенки',count:l.length}
}
function wave(id,full=false){return `<div class="social-wave ${full?'full':''}" data-wave="${id}">${Array.from({length:3},()=>'<canvas width="840" height="510"></canvas>').join('')}</div>`}
function auraCard(id,name,items){return `<button class="social-aura-card glass" data-social="aura:${id}">${wave(id)}<b>${esc(name)}</b><small>${esc(auraModel(items).label)}</small></button>`}
function statsHTML(p){
 if(!p.share_library)return empty('Друг не открыл библиотеку и культурную ауру.');
 if(state.err&&!state.loading&&(!state.libLoaded||state.libMore))return button('statsload','Повторить загрузку','social-link');
 if(!state.libLoaded||state.loading&&state.libMore)return empty('Собираем культурную ауру…');
 if(state.cutoff)return empty('Библиотека слишком большая для точного сравнения в этой версии.');
 if(state.libMore)return `<div class="social-empty">Для сравнения нужна вся доступная библиотека.${button('statsload','Продолжить','social-link')}</div>`;
 let c=compatibility(data,state.library);
 return `<h2>Культурные ауры</h2><div class="social-auras">${auraCard('mine','Ты',data)}${auraCard('friend',p.name||p.handle,state.library)}</div><div class="social-match glass"><div class="social-match-head"><div><h3>Совпадение вкусов</h3><small>На основе жанров<br>и общих оценок</small></div><strong>${c.overall==null?'—':c.overall+'<small>%</small>'}</strong></div>${c.overall!=null?`<div class="social-match-meter"><i style="width:${Math.max(0,Math.min(100,c.overall))}%"></i></div>`:''}<div class="social-match-parts"><span>Жанры <b>${c.genre==null?'—':c.genre+'%'}</b></span><span>Оценки <b>${c.rating==null?'—':c.rating+'%'}</b></span></div><small>${c.pairs.length} общих оценённых произведений</small>${c.overall==null?'<p>Нужно не менее 5 завершённых произведений с жанрами у каждого и 3 общих оценок.</p>':''}</div><h2>Совпали в оценках</h2>${c.pairs.filter(v=>v.d<=1).length?c.pairs.filter(v=>v.d<=1).slice(0,15).map(v=>`<div class="social-pair glass">${poster(v.x)}<div><b>${esc(v.x.t)}</b><small>${esc(v.x.y||'')} · ${singular[v.x.k]}</small></div><span>${fmt(v.x.r)} / ${fmt(v.y.r)}<small>Ты / ${esc(p.name||p.handle)}</small></span></div>`).join(''):empty('Пока нет близких оценок.')}`;
}
function drawAura(el,items){if(!el||el.dataset.painted)return;el.dataset.painted='1';let {shares,base,palette,accent}=auraModel(items);
 el.querySelectorAll('canvas').forEach((canvas,j)=>{let c=canvas.getContext('2d'),a=palette[j],phase=j*2.15+base*.012;c.globalCompositeOperation='lighter';
  for(let i=0;i<94;i++){let u=i/93-.5,edge=i%23===0;c.beginPath();for(let x=-10;x<860;x+=5){let t=x/840,y=252+Math.sin(5*t+phase+u*2)*123+Math.cos(10*t+phase)*44+u*(118+shares[0]*137)*Math.sin(6*t+phase)+shares[1]*46*Math.sin(24*t+u*6)+shares[3]*74*Math.tanh(5*Math.sin(11*t+phase));c.lineTo(x,y)}
   let grad=c.createLinearGradient(0,0,840,0);for(let [pos,col] of [[0,a],[.37,edge?accent:a],[.68,edge?accent:palette[(j+1)%3]],[1,a]])grad.addColorStop(pos,`hsla(${col},98%,${edge?79:55}%,${edge?.5:.086})`);c.strokeStyle=grad;c.lineWidth=edge?1.7:3.5-shares[2]*2.3;c.stroke();if(i%5===0){c.lineWidth=65;c.globalAlpha=.12;c.stroke();c.globalAlpha=1}
  }
 });
}
function html(){
 if(!state.loaded)return shell(head('Друзья')+error()+empty(state.loading?'Подключаем друзей…':'Подключаемся…')+(state.err?button('refresh','Повторить','social-link'):''));
 if(!state.config?.handle||state.view==='settings')return shell(setupHTML());
 return shell(state.view==='requests'?requestsHTML():state.view==='profile'?profileHTML():state.view==='feed'?feedHTML():listHTML())
}
async function load(force=false){
 if(state.loading||!activePage())return;state.loading=true;state.err='';const turn=epoch;update();
 try{const c=await api('me');if(turn!==epoch)return;state.config=c;registeredHandle=c?.handle||'';state.loaded=true;
  if(c?.handle){const l=await api('list');if(turn!==epoch)return;state.list=Array.isArray(l)?l:[];if(state.view==='feed')await loadFeed(false,true)}
 }catch(e){if(turn===epoch)setError(e)}finally{if(turn===epoch){state.loading=false;update()}}
}
function mount(){
 if(!active){active=true;epoch++;if(!state.loaded)load();else if(state.view==='list')load(true)}
 if(state.view==='profile'&&state.profile&&!state.loading&&!state.err){if(state.profileTab===1&&!state.libLoaded&&state.profile.share_library&&!state.err)setTimeout(()=>{if(activePage()&&state.view==='profile'&&state.profileTab===1&&!state.libLoaded)loadLibrary()},0);if(state.profileTab===3&&state.profile.share_library&&(!state.libLoaded||state.libMore)&&!state.cutoff&&!state.err)setTimeout(()=>{if(activePage()&&state.view==='profile'&&state.profileTab===3&&(!state.libLoaded||state.libMore))loadLibrary(true,state.libLoaded)},0);if(state.profileTab===2&&!state.reviewsLoaded)setTimeout(()=>{if(activePage()&&state.view==='profile'&&state.profileTab===2)loadReviews()},0)}
 if(state.view==='profile'&&state.profileTab===3){drawAura(q('[data-wave="mine"]'),data);drawAura(q('[data-wave="friend"]'),state.library)}
}
function leave(){if(!active)return;active=false;epoch++;state.loading=false;state.busy=false;state.loaded=false;state.config=null;state.list=[];state.search=null;state.query='';state.feed=[];state.feedLoaded=false;state.profile=null;state.library=[];state.reviews=[];state.view='list';loadingKey=''}
async function loadFeed(more=false,inside=false){if(!inside&&state.loading)return;const turn=epoch;if(!inside){state.loading=true;update()}
 try{const a=await api('feed',{offset:more?state.feed.length:0});if(turn!==epoch)return;const batch=Array.isArray(a)?a:[];state.feed=more?[...state.feed,...batch]:batch;state.feedMore=batch.length===20;state.feedLoaded=true}
 catch(e){if(turn===epoch)setError(e)}finally{if(!inside&&turn===epoch){state.loading=false;update()}}
}
async function showProfile(id){state.returnView=state.view==='feed'?'feed':state.view==='requests'?'requests':'list';state.view='profile';state.profile=null;state.profileTab=0;state.library=[];state.libLoaded=false;state.libMore=false;state.cutoff=false;state.reviews=[];state.reviewsLoaded=false;state.err='';const turn=++epoch;state.loading=true;loadingKey='';update();
 try{let p=await api('profile',{id});if(turn!==epoch)return;state.profile=p;update();await loadReviews(false,true)}
 catch(e){if(turn===epoch)setError(e)}finally{if(turn===epoch){state.loading=false;update()}}
}
async function loadReviews(more=false,inside=false){let p=state.profile;if(!p||(!inside&&state.loading))return;let turn=epoch;if(!inside){state.loading=true;update()}
 try{let a=await api('reviews',{id:p.id,offset:more?state.reviews.length:0});if(turn!==epoch)return;let batch=Array.isArray(a)?a:[];state.reviews=more?[...state.reviews,...batch]:batch;state.reviewsMore=batch.length===20;state.reviewsLoaded=true}
 catch(e){if(turn===epoch)setError(e)}finally{if(!inside&&turn===epoch){state.loading=false;update()}}
}
async function loadLibrary(all=false,more=false){
 if(!state.profile?.share_library||state.loading||loadingKey)return;
 const id=state.profile.id,turn=epoch;loadingKey='library';state.loading=true;state.err='';update();
 try{let arr=more?state.library:[];let batch;do{let a=await api('library',{id,offset:arr.length});if(turn!==epoch)return;batch=Array.isArray(a)?a:[];arr=[...arr,...batch];if(arr.length>=10000&&batch.length===200){state.cutoff=true;break}}while(all&&batch.length===200);state.library=arr;state.libLoaded=true;state.libMore=batch.length===200;if(state.cutoff)setError('Слишком большая библиотека для сравнения в этой версии.')}
 catch(e){if(turn===epoch)setError(e)}finally{if(turn===epoch){state.loading=false;loadingKey='';update()}}
}
function route(view){epoch++;state.loading=false;state.busy=false;loadingKey='';state.err='';state.view=view;state.profile=null;update();if(view==='feed')loadFeed();if(view==='list'||view==='requests')load()}
async function mutate(cmd,id){if(state.busy)return;state.busy=true;state.err='';update();let turn=epoch;
 try{await api(cmd,{id});if(turn!==epoch)return;state.list=await api('list');if(turn!==epoch)return;if(state.search?.person?.id===id)state.search=await api('find',{handle:state.search.person.handle});if(turn!==epoch)return;
 if(state.view==='profile'&&cmd==='remove'){state.view='list';state.profile=null}
 }catch(e){if(turn===epoch)setError(e)}finally{if(turn===epoch){state.busy=false;update()}}
}
function openSettings(){if(q('#modal').open)q('#modal').close();page=5;state.view='settings';if(!active)state.loaded=false;render()}
function goFriends(){if(q('#modal').open)q('#modal').close();page=5;state.view='settings';render()}
async function reviewEditor(id){const x=data.find(v=>v.id===id);if(!x)return;
 const token=++modalSeq;modal('<h2>Отзыв для друзей</h2><p>Загружаем…</p>');q('#modal').className='settingspage social-review-editor';
 try{const config=await api('me');if(token!==modalSeq||!q('#modal').open||!q('#modal').classList.contains('social-review-editor'))return;
  if(!config?.handle){settingsSection('Отзыв для друзей','<p>Сначала создай никнейм во вкладке «Друзья».</p>'+button('reviewsetup','Настроить профиль','primary'));return}
  const existing=await api('review_get',{entry:id});if(token!==modalSeq||!q('#modal').open||!q('#modal').classList.contains('social-review-editor'))return;
  modal(`<div class="social-review-head"><h2>Отзыв для друзей</h2><button class="circle" data-a="close">×</button></div><div class="social-work">${poster(x)}<div><h3>${esc(x.t)}</h3><small>${fmt(Number(x.r)||0)} / 10</small></div></div><p>Только опубликованный текст и оценка будут видны подтверждённым друзьям. Личные заметки останутся закрытыми.</p><form id="social-review-form" data-entry="${esc(id)}"><textarea id="social-review-text" maxlength="4000" rows="6" placeholder="О чём хочется рассказать друзьям?">${esc(existing?.body||'')}</textarea>${button('copynote','Скопировать мои заметки','social-link')}<p class="social-review-error" role="status"></p><button class="primary" type="submit">Опубликовать</button>${existing?.body?button('deletereview','Удалить опубликованный отзыв','social-link'):''}</form>`);
  q('#modal').className='settingspage social-review-editor';
 }catch(e){if(token===modalSeq&&q('#modal').open)modal('<div class="screenhead"><h2>Отзыв</h2><button class="circle" data-a="close">×</button></div><p>'+esc(eMessage(e))+'</p>')}
}
async function publishReview(remove=false){let form=q('#social-review-form');if(!form||form.dataset.busy)return;let body=q('#social-review-text').value.trim(),entry=form.dataset.entry;if(!remove&&!body){q('.social-review-error').textContent='Напиши отзыв.';return}if(remove&&!confirm('Удалить отзыв из ленты друзей?'))return;
 form.dataset.busy='1';form.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{if(!await window.AfterimageCloud.flush())throw Error('Sync');await api('review_set',{entry,body:remove?'':body});if(form.isConnected){q('#modal').close();toast(remove?'Отзыв удалён':'Отзыв опубликован')}}
 catch(e){if(form.isConnected)q('.social-review-error').textContent=eMessage(e)}
 finally{if(form.isConnected){delete form.dataset.busy;form.querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['social-config-form','social-search-form','social-review-form'].includes(f.id))return;e.preventDefault();
 if(f.id==='social-review-form'){publishReview();return}
 if(state.busy)return;
 if(f.id==='social-config-form'){
  const handle=handleOf(q('#social-handle').value),share_library=q('#social-share-library').checked,share_activity=q('#social-share-activity').checked;
  if(!validHandle(handle)){setError('Никнейм: от 3 до 32 латинских букв, цифр или подчёркиваний.');const msg=q('.social-error');if(msg)msg.textContent=state.err;else f.insertAdjacentHTML('beforeend',error());return}
  state.busy=true;f.querySelectorAll('button').forEach(x=>x.disabled=true);let turn=epoch;
  try{if(!await window.AfterimageCloud.flush())throw Error('Sync');const c=await api('setup',{handle,share_library,share_activity});if(turn!==epoch)return;state.config=c;registeredHandle=c.handle;settings.profile={...settings.profile,handle:c.handle};saveSettings();await window.AfterimageCloud.flush();if(turn!==epoch)return;state.view='list';state.err='';state.list=await api('list')}
  catch(e){if(turn===epoch){setError(e);let msg=q('.social-error');if(msg)msg.textContent=state.err;else f.insertAdjacentHTML('beforeend',error())}}
  finally{if(turn===epoch){state.busy=false;if(!state.err)update();else f.querySelectorAll('button').forEach(x=>x.disabled=false)}}
 }else{
  let h=handleOf(q('#social-search').value);if(!validHandle(h)){state.query=h;setError('Введи полный @никнейм.');update();return}
  state.query=h;state.busy=true;state.err='';let turn=epoch;
  try{const v=await api('find',{handle:h});if(turn!==epoch)return;state.search=v||false}
  catch(e){if(turn===epoch)setError(e)}finally{if(turn===epoch){state.busy=false;update()}}
 }
});
document.addEventListener('click',e=>{
 let review=e.target.closest('[data-social-review]');if(review){reviewEditor(review.dataset.socialReview);return}
 let t=e.target.closest('[data-social]');if(!t)return;let [act,v]=t.dataset.social.split(':');
 if(act==='reviewsetup'){goFriends();return}if(act==='copynote'){let f=q('#social-review-form'),x=data.find(v=>v.id===f?.dataset.entry);if(x&&confirm('Скопировать личную заметку в черновик отзыва? Само по себе это ничего не опубликует.'))q('#social-review-text').value=String(x.n||'').slice(0,4000);return}
 if(act==='deletereview'){publishReview(true);return}
 if(!activePage())return;
 if(act==='list'||act==='feed'||act==='requests'){route(act);return}if(act==='settings'){route('settings');return}
 if(act==='back'){route(state.view==='profile'?state.returnView:'list');return}
 if(act==='refresh'){state.err='';if(!state.loaded||state.view==='list'||state.view==='requests')load(true);else if(state.view==='feed')loadFeed();return}
 if(act==='profile'){showProfile(v);return}
 if(['request','accept','remove'].includes(act)){if(act==='remove'&&!confirm('Отменить заявку?'))return;mutate(act,v);return}
 if(act==='removefriend'){if(state.profile&&confirm('Удалить из друзей? Доступ к библиотекам и отзывам друг друга закроется.'))mutate('remove',state.profile.id);return}
 if(act==='feedmore'){loadFeed(true);return}if(act==='reviewsmore'){loadReviews(true);return}if(act==='libmore'){loadLibrary(false,true);return}if(act==='statsload'){loadLibrary(true,true);return}
 if(act==='kind'){state.kind=Number(v);update();return}
 if(act==='pt'){state.profileTab=Number(v);state.err='';update();if(state.profileTab===1&&!state.libLoaded)loadLibrary();if(state.profileTab===2&&!state.reviewsLoaded)loadReviews();if(state.profileTab===3&&state.profile?.share_library&&(!state.libLoaded||state.libMore))loadLibrary(true,state.libLoaded);return}
 if(act==='aura'){let items=v==='mine'?data:state.library;modal(`<div class="screenhead"><h2>${v==='mine'?'Твоя аура':esc(state.profile?.name||'Аура друга')}</h2><button class="circle" data-a="close">×</button></div>${wave(v,true)}<h2>${esc(auraModel(items).label)}</h2><p>${auraModel(items).count} завершённых произведений</p>`);q('#modal').className='settingspage social-aura-modal';drawAura(q('#modal [data-wave]'),items);return}
 if(act==='work'){let x=state.library.find(x=>x.id===v)||(state.profile?.favorites||[]).find(x=>x.id===v);if(x){modal(`<div class="screenhead"><h2>${esc(x.t)}</h2><button class="circle" data-a="close">×</button></div><div class="social-work">${poster(x)}<div><h3>${esc(x.t)}</h3><p>${esc(x.y||'')} · ${singular[x.k]}</p><div class="social-rate">${Number(x.r)>0?fmt(x.r):'—'} <small>/ 10</small></div><small>Оценка друга</small></div></div>`);q('#modal').className='settingspage'}return}
});
api('me').then(c=>{registeredHandle=c?.handle||''}).catch(()=>{});
return {html,mount,leave,openSettings,compatibility,registeredHandle:()=>registeredHandle};
})();
