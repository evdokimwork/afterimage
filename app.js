const $=s=>document.querySelector(s), types=['Фильмы','Сериалы','Книги','Игры'], states=['В планах','В процессе','Завершено','Отложено','Брошено'], colors=['#ff713e55','#a34aff55','#c2e94c44','#328aff55'];let data=[],settings={};try{data=JSON.parse(window.AfterimageCloud.storage.getItem('af-data')||'[]');settings=JSON.parse(window.AfterimageCloud.storage.getItem('af-settings')||'{}')}catch{}let page=0,cat=-1,filter=-1,q='',sort='new';const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const save=()=>{window.AfterimageCloud.storage.setItem('af-data',JSON.stringify(data));window.Achievements?.schedule()};const status=x=>x.s===2?['Просмотрено','Просмотрено','Прочитано','Пройдено'][x.k]:states[x.s];const button=(t,a,on=false)=>`<button data-a="${a}" class="${on?'active':''}">${t}</button>`;const cover=x=>`<img class="poster" loading="lazy" src="${esc(x.img||x.back||'placeholder.svg')}" alt="${esc(x.t)}" onerror="this.onerror=null;this.src='placeholder.svg'">`;const card=x=>`<button class="media gallery-card" data-a="open:${esc(x.id)}" aria-label="${esc(x.t)}">${cover(x)}<div class="gallery-caption"><b>${esc(x.t)}</b><small>${x.r?'✦ '+x.r.toLocaleString('ru-RU'):''}<span class="gallery-status" title="${esc(status(x))}" aria-label="${esc(status(x))}">${['<svg viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4-6 4z"/></svg>','<svg viewBox="0 0 24 24"><path d="M9 5l11 7-11 7z"/></svg>','<svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>','<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>','<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>'][x.s]||''}</span></small></div></button>`;const cards=l=>`<div class="grid covers">${l.map(card).join('')||'<small>Пока пусто</small>'}</div>`;const tabs=()=>`<div class="row">${button('Всё','cat:-1',cat===-1)}${types.map((t,i)=>button(t,'cat:'+i,cat===i)).join('')}</div>`;const tiles=()=>`<div class="grid">${types.map((t,i)=>`<button class="glass tile" style="--glow:${['#ff7848','#7777ff','#28caff','#ff459d'][i]}" data-a="category:${i}">${glyph(i)}<span>${t}</span><span class="num">${data.filter(x=>x.k===i).length}</span></button>`).join('')}</div>`;function list(){let l=data.filter(x=>(cat<0||x.k===cat)&&(filter<0||x.s===filter)&&x.t.toLowerCase().includes(q.toLowerCase()));return sort==='rating'?l.sort((a,b)=>b.r-a.r):l.slice().reverse()}
function render(){window.Achievements?.init();if(page===4)window.Achievements?.sync(true);const changed=render.last!==page;render.last=page;document.body.classList.remove('matchmode'); $('#nav').innerHTML=['Главная','Библиотека','Друзья','Профиль'].map((t,j)=>{let i=[0,1,5,4][j];return `<button class="${page===i?'active':''}" aria-current="${page===i?'page':'false'}" data-a="page:${i}"><span>${i===5?symbol('friends'):[symbol('home'),glyph(2),symbol('stats'),symbol('star'),symbol('user')][i]}</span>${t}</button>`}).join('');let h='';if(page===0)h=home();if(page===1)h=libraryHTML();if(page===4)h=profileHTML();if(page===5)h=window.AfterimageSocial?.html()||'<h1>Друзья</h1>';$('#view').innerHTML=h;libraryHeader();paintAura();if(page===5)window.AfterimageSocial?.mount();else window.AfterimageSocial?.leave();if(page===1){renderLibraryFilter();refreshLibraryGrid();}if(changed){window.scrollTo(0,0);$('#view').classList.remove('fluid-enter');requestAnimationFrame(()=>$('#view').classList.add('fluid-enter'))}}
function closeSmooth(m,cb){m._loadToken=null;if(m.classList.contains('closing'))return;m.classList.add('closing');let done=()=>{if(!m.classList.contains('closing'))return;m.classList.remove('closing');m.close();cb?.()};if(matchMedia('(prefers-reduced-motion: reduce)').matches)done();else setTimeout(done,210)}
function modal(h){let m=$('#modal');m.style.visibility='';m.style.removeProperty('--fav-height');m.style.removeProperty('--fav-top');m._loadToken=null;m._paletteTokens={};for(let k of ['left1','left2','right1','right2'])m.style.removeProperty('--'+k);$('#modal').className='';$('#modal').innerHTML=h;if(!$('#modal').open)$('#modal').showModal();m.scrollTop=0}function detailLegacy(x){modal(`${button('Закрыть','close')}<h1>${esc(x.t)}</h1><div class="grid">${cover(x)}<div><small>${esc(x.y)}</small><div class="ratingglass"><div class="ratinghead"><span id="rv">${x.r||'—'}</span><small>/10</small><em>✦</em></div><div class="ratingtrack"><div class="ticks">${Array.from({length:21},(_,i)=>`<i style="--tick:hsl(${255+i*8.5},95%,70%)"></i>`).join('')}</div><input id="rating" aria-label="Моя оценка" type="range" min="0" max="10" step=".5" value="${x.r||0}"></div></div><p>${button(x.f?'♥ Любимое':'♡ В любимое','fav:'+x.id)}</p></div></div><label>Статус<select id="st">${states.map((s,i)=>`<option value="${i}" ${x.s===i?'selected':''}>${i===2?status({...x,s:2}):s}</option>`).join('')}</select></label><label>Прогресс, %<input id="progress" type="range" min="0" max="100" value="${x.p||0}"></label><label>Заметки<textarea id="note">${esc(x.n)}</textarea></label><details><summary>Редактировать обложку</summary><label>URL обложки<input id="img" value="${esc(x.img)}"></label></details><button class="primary" data-a="update:${x.id}">Сохранить</button><p>${button('Удалить','delete:'+x.id)}</p>`);$('#modal').className='detailpage';applyPalette($('#modal'),x.img,'left');$('#rating').oninput=e=>{$('#rv').textContent=e.target.value;update(x);paintRanges()};['st','progress','note','img'].forEach(id=>$('#'+id).addEventListener('change',()=>{update(x);$('#progress').parentElement.hidden=x.s!==1}));$('#progress').parentElement.hidden=x.s!==1;paintRanges()}
function add(){modal(`<div class="screenhead"><h2>Поиск и добавление</h2><button class="plain-close" aria-label="Закрыть" data-a="close">×</button></div><select id="kind">${types.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}</select><input id="title" enterkeyhint="search" placeholder="Название"><button class="primary" data-a="search">Найти в интернете</button><div id="found"></div><h2>Добавить вручную</h2><input id="year" placeholder="Год / автор"><input id="cover" placeholder="URL обложки"><button class="primary" data-a="manual">Добавить в планы</button>`)}let found=[];async function search(){let k=+$('#kind').value,t=$('#title').value.trim(),out=$('#found');if(!t)return;let token=Symbol();out._token=token;out.innerHTML=loadingMessage('Ищем…');try{let result=[];if(k===2){let jobs=[json('https://openlibrary.org/search.json?limit=16&fields=key,title,author_name,first_publish_year,cover_i,subject,ratings_average&q='+encodeURIComponent(t)).then(j=>(j.docs||[]).map(x=>mapRemote(k,x)))];if(settings.googlebooks)jobs.push(json('https://www.googleapis.com/books/v1/volumes?maxResults=16&printType=books&q='+encodeURIComponent(t)+'&key='+encodeURIComponent(settings.googlebooks)).then(j=>(j.items||[]).map(mapGoogleBook)));let res=await Promise.allSettled(jobs);if(res.every(x=>x.status==='rejected'))throw Error('Источники книг временно недоступны');result=res.flatMap(x=>x.status==='fulfilled'?x.value:[])}else{let url;if(k===3){if(!settings.rawg)throw Error('Добавь RAWG API key в настройках → Источники и интеграции');url='https://api.rawg.io/api/games?page_size=16&key='+encodeURIComponent(settings.rawg)+'&search='+encodeURIComponent(t)}else{if(!settings.tmdb)throw Error('Добавь TMDB API key в настройках → Источники и интеграции');url='https://api.themoviedb.org/3/search/'+(k===0?'movie':'tv')+'?language=ru-RU&api_key='+encodeURIComponent(settings.tmdb)+'&query='+encodeURIComponent(t)}let j=await json(url);result=(j.results||[]).map(x=>mapRemote(k,x))}if(!out.isConnected||out._token!==token)return;found=[];for(let x of result)if(x.t&&!found.some(y=>same(x,y)||k===2&&x.t.toLowerCase()===y.t.toLowerCase()&&x.author===y.author))found.push(x);out.innerHTML=found.map((x,i)=>`<div class="line searchresult"><img src="${esc(x.img||x.back||'placeholder.svg')}" alt=""><span>${esc(x.t)}<br><small>${esc([x.y||x.editionYear,x.author].filter(Boolean).join(' · '))}${x.editionYear&&!x.y?' (издание)':''}</small></span>${button('＋','pick:'+i)}</div>`).join('')||'Ничего не найдено'}catch(e){if(out.isConnected&&out._token===token)out.textContent=e.message}}
function mapGoogleBook(x){let v=x.volumeInfo||{};return {k:2,ext:'googlebooks:'+x.id,remote:x.id,t:v.title,author:(v.authors||[]).join(', '),y:'',editionYear:(v.publishedDate||'').slice(0,4),img:(v.imageLinks?.thumbnail||v.imageLinks?.smallThumbnail||'').replace(/^http:/,'https:'),subjects:v.categories||[],genre:(v.categories||[]).join(' · '),desc:v.description,rate:v.averageRating?v.averageRating*2:null}}

function insert(x){if(!x)return;let existing=data.find(y=>same(x,y));if(existing){Object.assign(existing,Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==undefined&&v!==null&&v!=='')));save();render();detail(existing);return}let item={...x,id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),s:0,r:0,p:0,n:'',f:false};data.push(item);save();render();detail(item)}function update(x){x.r=+$('#rating').value;let next=+$('#st').value;if(x.s!==next){if(next===2)x.completionPrevious=completionSnapshot(x);else delete x.completionPrevious;x.finishedAt=next===2?Date.now():null}x.s=next;x.p=x.s===2?100:Math.max(0,Math.min(100,+$('#progress').value));x.n=$('#note').value;x.img=$('#img').value;save()}
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(!b)return;let [a,v]=b.dataset.a.split(':'),x=data.find(x=>x.id===v);if(a==='page'){if(page!==+v)profileTab=0;page=+v;cat=filter=-1;q=''}else if(a==='category'){page=1;cat=+v;filter=-1;q=''}else if(a==='cat')cat=+v;else if(a==='status'){page=1;filter=+v}else if(a==='sort')sort=sort==='new'?'rating':'new';else if(a==='open'){detail(x);return}else if(a==='close'){let m=$('#modal'),personal=m.classList.contains('personaldetail');closeSmooth(m,()=>{if(personal)render()});return}else if(a==='update'){update(x);$('#modal').close()}else if(a==='fav'){update(x);x.f=!x.f;save();b.textContent=x.f?'♥':'♡';return}else if(a==='delete'){if(confirm('Удалить произведение?')){data=data.filter(i=>i!==x);save();$('#modal').close()}}else if(a==='roulette'){let l=data.filter(x=>x.s===0);if(l.length)detail(l[Math.floor(Math.random()*l.length)]);else alert('Список планов пуст');return}else if(a==='search'){search();return}else if(a==='pick'){insert(found[+v]);return}else if(a==='manual'){let t=$('#title').value.trim();if(t)insert({t,k:+$('#kind').value,y:$('#year').value,img:$('#cover').value});return}else if(a==='keys'){settings={...settings,tmdb:$('#tmdb').value.trim(),rawg:$('#rawg').value.trim(),omdb:$('#omdb').value.trim(),googlebooks:$('#googlebooks')?.value.trim()||''};window.AfterimageCloud.storage.setItem('af-settings',JSON.stringify(settings));toast('Ключи сохранены');return}else if(a==='export'){let u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='afterimage-backup.json';a.click();URL.revokeObjectURL(u);return}else if(a==='import'){$('#importfile').click();return}render()});document.addEventListener('input',e=>{if(e.target.id==='q'&&page!==1){q=e.target.value;$('#results').innerHTML=cards(list())}});document.addEventListener('change',async e=>{if(e.target.id==='importfile'){try{let a=JSON.parse(await e.target.files[0].text());if(!Array.isArray(a)||new Set(a.map(x=>x.id)).size!==a.length||!a.every(x=>typeof x.t==='string'&&typeof x.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(x.id)&&(x.r==null||Number.isFinite(x.r)&&x.r>=0&&x.r<=10)&&Number.isInteger(x.k)&&x.k>=0&&x.k<4&&Number.isInteger(x.s)&&x.s>=0&&x.s<5))throw Error();if(confirm('Заменить текущую библиотеку резервной копией?')){window.AfterimageCloud.storage.setItem('af-data',JSON.stringify(a));data=a;preparedCache.clear();window.Achievements?.schedule();render()}}catch{alert('Неверный файл резервной копии')}}});$('#add').onclick=add;
const spectrum='linear-gradient(90deg,#327bff,#55d4ff,#b9a2ff,#ff5967,#ffb84c)';
function home(){return `<div class="library-search-wrap global-search-open homefind"><div class="library-search-field">${libSearchIcon()}<input type="search" id="global-query" placeholder="Найти фильм, сериал, книгу или игру…" aria-label="Поиск по каталогам" autocomplete="off"></div><div class="global-suggestions glass" id="global-suggestions" hidden></div></div>${tiles()}<h2>Продолжить</h2>${cards(data.filter(x=>x.s===1))}<button class="matchhero" data-m="setup"><small>AFTERMATCH</small><strong>Не знаю,<br>что выбрать</strong><span>До 30 кандидатов. Один победитель.</span><i>→</i></button><button class="matchhero swipehero" data-sw="open"><small>AFTERSWIPE</small><strong>Пополни свою<br>библиотеку</strong><span>Отмечай завершённое и желаемое.</span><i>→</i></button><button class="matchhero markhero" data-am="open"><small>AFTERMARK</small><strong>Оставь свою<br>отметку</strong><span>Оцени то, что уже завершено.</span><i>→</i></button><h2>В планах</h2>${cards(data.filter(x=>x.s===0).slice(-6).reverse())}<h2>Просмотрено</h2>${cards(data.filter(x=>x.s===2).slice(-6).reverse())}`}
function symbol(n){let paths={search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',stats:'<path d="M4 20v-6m5 6V9m5 11V5m5 15V2"/>',star:'<path d="m12 2 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>',friends:'<circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 4a3.5 3.5 0 0 1 0 7m3 3a6 6 0 0 1 3 5v2"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M3 22v-3a9 9 0 0 1 18 0v3"/>'};return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths[n]||''}</svg>`}
function glyph(i){return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${['<circle cx="14" cy="14" r="12"/><circle cx="10" cy="8" r="2.5"/><circle cx="20" cy="12" r="2.5"/><circle cx="9" cy="19" r="2.5"/><circle cx="19" cy="21" r="2"/><path d="m23 23 6 5"/>','<rect x="3" y="8" width="26" height="20" rx="5"/><path d="m10 2 6 6 6-6"/>','<path d="M16 7Q9 2 2 5v23q7-4 14 0 7-4 14 0V5q-7-3-14 2v21"/>','<path d="M9 8h14q5 0 7 15 0 6-5 3l-5-5h-8l-5 5q-5 3-5-3Q4 8 9 8zM7 15h8m-4-4v8m10-5h1m3 4h1"/>'][i]}</svg>`}

const genres=['Хоррор','Комедия','Романтика','Ромком','Семейное','Анимация','Боевик','Триллер','Драма','Фантастика','Фэнтези','Детектив','Приключения','Криминал'];const gids=[[27,9648],[35,35],[10749,10749],[35,35],[10751,10751],[16,16],[28,10759],[53,9648],[18,18],[878,10765],[14,10765],[9648,9648],[12,10759],[80,80]];const subjects=['horror','comedy','romance','romantic comedy','family','animation','action','thriller','drama','science fiction','fantasy','mystery','adventure','crime'];const gamegenres=['','', '', '', 'family','','action','','','', '','', 'adventure',''];let pool=[],pair=[],cursor=0,round=0,matchActive=false,infoToken=0;
function rangeHTML(id,min,max,step=1){return `<div class="dual" data-min="${min}" data-max="${max}"><div class="track"><i></i></div><input aria-label="От" id="${id}lo" type="range" min="${min}" max="${max}" step="${step}" value="${min}"><input aria-label="До" id="${id}hi" type="range" min="${min}" max="${max}" step="${step}" value="${max}"></div><div class="rangevalues" id="${id}values"></div>`}
function paintRanges(){let rating=$('#rating');if(rating)document.querySelectorAll('.personal-rating .ticks i,.detailpage .ticks i').forEach((t,i)=>t.classList.toggle('lit', +rating.value>0&&i<=+rating.value*2));document.querySelectorAll('input[type=range]').forEach(x=>{if(!x.closest('.dual'))x.style.setProperty('--pct',100*(x.value-x.min)/(x.max-x.min)+'%')});document.querySelectorAll('.dual').forEach(d=>{let [a,b]=d.querySelectorAll('input'),l=100*(a.value-a.min)/(a.max-a.min),h=100*(b.value-b.min)/(b.max-b.min);d.querySelector('i').style.cssText=`left:${l}%;width:${h-l}%`;document.getElementById(a.id.replace('lo','values')).textContent=`${a.value} — ${b.value}`;a.style.zIndex=+a.value===+a.max?4:2;b.style.zIndex=3})}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};async function json(url){let controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);let r;try{r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(timer)}}
function same(a,b){return a.k===b.k&&((a.ext&&b.ext&&a.ext===b.ext)||a.t.toLowerCase()===b.t.toLowerCase()&&String(a.y)===String(b.y))}
const filmGenres=[['Комедия','35'],['Драма','18'],['Триллер','53'],['Хоррор','27'],['Фантастика','878'],['Романтика','10749'],['Боевик','28'],['Фэнтези','14'],['Детектив','9648'],['Анимация','16'],['Приключения','12'],['Криминал','80'],['Историческое','36'],['Документальное','99'],['Семейное','10751'],['Вестерн','37'],['Музыка','10402'],['Военный','10752']];
const tvGenres=[['Комедия','35'],['Драма','18'],['Детектив','9648'],['Фантастика и фэнтези','10765'],['Криминал','80'],['Боевик и приключения','10759'],['Анимация','16'],['Документальное','99'],['Семейное','10751'],['Реалити','10764'],['Вестерн','37'],['Война и политика','10768']];
const bookGenres=[['Романтика','romance'],['Детектив','mystery'],['Фантастика','science fiction'],['Фэнтези','fantasy'],['Триллер','thriller'],['Хоррор','horror'],['Классика','classics'],['Современная проза','fiction'],['Приключения','adventure'],['Психология','psychology'],['Биография','biography'],['История','history'],['Научпоп','popular science'],['Поэзия','poetry'],['Нон-фикшн','nonfiction']];
const gameGenres=[['Экшен','action'],['Приключения','adventure'],['RPG','role-playing-games-rpg'],['Шутер','shooter'],['Стратегия','strategy'],['Симулятор','simulation'],['Гонки','racing'],['Платформер','platformer'],['Головоломка','puzzle'],['Спорт','sports'],['Файтинг','fighting'],['Инди','indie']];
const countries=[['США','US'],['Великобритания','GB'],['Россия','RU'],['Франция','FR'],['Южная Корея','KR'],['Япония','JP'],['Германия','DE'],['Италия','IT'],['Испания','ES'],['Китай','CN'],['Индия','IN'],['Канада','CA'],['Австралия','AU'],['Швеция','SE'],['Дания','DK'],['Норвегия','NO'],['Мексика','MX'],['Турция','TR']];
const platforms=[['Windows / PC','1'],['PlayStation','2'],['Xbox','3'],['Nintendo Switch','p:7'],['Другие Nintendo','7'],['macOS','5'],['Linux','6'],['iOS','4'],['Android','8'],['SEGA','11'],['Atari','9']];const modes=[['Одиночная','singleplayer'],['Мультиплеер','multiplayer'],['Кооператив','co-op']];
let matchKind=0;
function setup(){matchActive=false;modal(`<div class="screenhead"><strong>AFTERMATCH.</strong><button class="plain-close" data-a="close" aria-label="Закрыть">×</button></div><h1>Чего хочется сегодня?</h1><div class="formatpick grid">${types.map((t,i)=>`<button class="glass tile" data-extra="format:${i}">${glyph(i)}${['Фильм','Сериал','Книга','Игра'][i]}</button>`).join('')}</div>`);$('#modal').className='matchsetup'}
/* AFTERMATCH 0.10.9 – filter controls and catalogue semantics. */
const MATCH_ROMCOM='special:romcom',MATCH_FESTIVE='special:festive';
function matchGenreOptions(k){
 const base=[filmGenres,tvGenres,bookGenres,gameGenres][k].slice();
 if(k<2){base.splice(1,0,['Ромком',MATCH_ROMCOM]);const season=[0,11].includes(new Date().getMonth());base.splice(season?0:base.length,0,['Праздничное кино',MATCH_FESTIVE])}return base;
}
function group(title,name,items){return `<section class="filtergroup"><h2>${title}</h2><small class="match-filter-hint">Тап — включить · ещё тап — исключить · третий — сбросить</small><div class="row choices">${items.map(([t,v],i)=>`<button type="button" class="filter-chip ${i>=5?'morechoice':''} ${v===MATCH_FESTIVE?'festive-chip':''}" data-filter="${name}" data-value="${esc(v)}" data-state="0" aria-label="${esc(t)}: без ограничений"><span>${v===MATCH_FESTIVE?'<svg class="festive-spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 5l3 3 3-3M9 19l3-3 3 3"/></svg>':''}${esc(t)}</span></button>`).join('')}${items.length>5?'<button type="button" class="expandchoices" data-extra="expand">Ещё⌄</button>':''}</div>${name==='mg'&&matchKind<2?'<small class="match-filter-hint festive-hint">Праздничное кино — новогодняя и рождественская тематика, сочетается с жанрами.</small>':''}</section>`}
function matchSegment(name,legend,opts,selected,id=''){return `<fieldset class="match-selector" ${id?'id="'+id+'"':''}><legend>${legend}</legend><div class="match-segments">${opts.map(([val,label])=>`<label class="match-segment"><input type="radio" name="${name}" value="${val}" ${val===selected?'checked':''}><span>${label}</span></label>`).join('')}</div></fieldset>`}
function survey(k){
 matchKind=k;const hasTop=!!settings.imdbids?.length;
 modal(`<div class="screenhead"><button class="circle" data-extra="back" aria-label="Назад">‹</button><strong>AFTERMATCH.</strong><button class="plain-close" data-a="close" aria-label="Закрыть">×</button></div><h1>${types[k]}</h1><fieldset class="match-form" id="match-form"><div class="match-section match-source-panel">${matchSegment('match-source','Где искать',[['internet','В интернете'],['plans','В планах'],['all','Везде']],'internet')}<div id="match-pop-panel">${matchSegment('match-pop','Популярность',[['popular','Известное'],['niche','Нишевое'],['all','Любое']],'popular')}<small id="match-pop-hint" class="match-context"></small></div><small id="match-local-hint" class="match-context" hidden>Поиск в планах без ограничения популярности.</small></div>${group('Жанры','mg',matchGenreOptions(k))}${k<2?group('Страна производства','country',countries):''}${k===3?group('Режим игры','mode',modes)+group('Платформы','platform',platforms):''}<div class="match-section match-ranges"><h2>${k===2?'Год первой публикации':'Год выпуска'}</h2>${rangeHTML('year',k===2?1450:1900,new Date().getFullYear())}${k<2?'<h2>Рейтинг площадок</h2>'+rangeHTML('rate',0,10,.5):''}</div><details class="match-extras" id="match-extras"><summary><span>Дополнительные фильтры<small id="match-extra-summary"></small></span><i aria-hidden="true">⌄</i></summary><div class="match-extra-body"><label class="match-toggle" id="match-exclude-row"><span>Исключить завершённое</span><input type="checkbox" id="exclude" checked><i aria-hidden="true"></i></label>${k===0?`<label class="match-toggle ${hasTop?'':'unavailable'}"><span>Только IMDb Top 250</span><input type="checkbox" id="imdbtop" ${hasTop?'':'disabled'}><i aria-hidden="true"></i></label>${hasTop?'':'<div class="match-configure"><small>Список IMDb не загружен</small><button type="button" data-extra="integrations">Настроить</button></div>'}`:''}</div></details><fieldset id="match-count" class="match-count"><legend>Количество кандидатов</legend><div class="count-options">${[10,15,25,30].map(n=>`<label class="count-option"><input type="radio" name="match-count" value="${n}" ${n===30?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset></fieldset><div class="match-launch"><button class="primary" data-m="start">Начать подборку · до 30</button><p id="matchmsg" role="status" class="muted"></p></div>`);
 $('#modal').className='matchsetup matchsetup-v2';paintRanges();syncMatchSurvey();
}
function matchSource(){return $('input[name="match-source"]:checked')?.value||'internet'}
function matchPop(){return $('input[name="match-pop"]:checked')?.value||'popular'}
function syncMatchSurvey(){if(!$('#match-form'))return;const source=matchSource(),plans=source==='plans',pop=matchPop(),k=matchKind;$('#match-pop-panel').hidden=plans;$('#match-local-hint').hidden=!plans;$('#match-exclude-row').hidden=plans;$('#match-extras').hidden=plans&&k!==0;$('#match-pop-hint').textContent=(pop==='popular'?['Много оценок зрителей','Много оценок зрителей','Часто отмечают читатели','Много добавлений игроков'][k]:pop==='niche'?['Меньше зрительских голосов','Меньше зрительских голосов','Мало отметок читателей','Мало добавлений игроков'][k]:'Без ограничения популярности')+(source==='all'?' · для онлайн-каталога. Планы — без этого ограничения.':'.');let extras=[];if(!plans&&$('#exclude').checked)extras.push('Без завершённых');if($('#imdbtop')?.checked)extras.push('IMDb Top 250');$('#match-extra-summary').textContent=extras.join(' · ')||'Нет активных';}
document.addEventListener('change',e=>{if(['match-source','match-pop'].includes(e.target.name)||['exclude','imdbtop'].includes(e.target.id))syncMatchSurvey()});

function mapRemote(k,x){if(k===2)return {k,ext:x.key?.startsWith('/')?x.key:'/works/'+x.key,t:x.title,y:String(x.first_publish_year||''),author:(x.author_name||[]).join(', '),subjects:x.subject||[],genre:(x.subject||[]).slice(0,2).join(' · '),img:x.cover_i?'https://covers.openlibrary.org/b/id/'+x.cover_i+'-M.jpg':'',rate:x.ratings_average?x.ratings_average*2:null,popCount:x.readinglog_count??null};if(k===3)return {k,ext:'rawg:'+x.id,remote:x.id,t:x.name,y:(x.released||'').slice(0,4),img:x.background_image||x.short_screenshots?.[0]?.image,back:x.background_image||x.short_screenshots?.[0]?.image,genres:(x.genres||[]).map(a=>a.slug),genre:(x.genres||[]).map(a=>gameGenres.find(g=>g[1]===a.slug)?.[0]||a.name).slice(0,2).join(' · '),platforms:[...(x.parent_platforms||[]).map(a=>String(a.platform.id)),...(x.platforms||[]).map(a=>'p:'+a.platform.id)],modes:(x.tags||[]).map(a=>a.slug),rate:x.rating?x.rating*2:null,metacritic:x.metacritic??null,popCount:x.added??null};return {k,ext:'tmdb:'+x.id,remote:x.id,t:x.title||x.name,originalTitle:x.original_title||x.original_name||'',y:(x.release_date||x.first_air_date||'').slice(0,4),img:x.poster_path?'https://image.tmdb.org/t/p/w500'+x.poster_path:'',back:x.backdrop_path?'https://image.tmdb.org/t/p/w780'+x.backdrop_path:'',desc:x.overview,genres:(x.genre_ids||[]).map(String),genre:(x.genre_ids||[]).map(id=>(k===0?filmGenres:tvGenres).find(a=>a[1]===String(id))?.[0]).filter(Boolean).slice(0,2).join(' · '),countries:x.origin_country||[],rate:x.vote_average,popCount:x.vote_count??null}}
const checked=(n,state=1)=>[...document.querySelectorAll(`[data-filter="${n}"][data-state="${state}"]`)].map(x=>x.dataset.value);
document.addEventListener("click",e=>{let b=e.target.closest(".filter-chip");if(!b)return;let n=(Number(b.dataset.state)+1)%3;b.dataset.state=n;b.setAttribute("aria-label",b.textContent.trim()+": "+["без ограничений","включить","исключить"][n])});
/* Popularity means documented catalogue engagement, never an imposed high score. */
const matchKeywordCache=new Map();
const festiveNames=['christmas','christmas eve','christmas party','christmas special','christmas holiday','christmas holidays','new year','new year eve',"new year's eve","new year's day",'new years eve','new year celebration','new year’s eve'];
const romcomNames=['romantic comedy','rom-com','romcom'];
const keywordNorm=s=>String(s||'').toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
async function matchKeywordIds(kind){
 const key=kind+'|'+settings.tmdb;if(matchKeywordCache.has(key))return matchKeywordCache.get(key);
 const names=kind==='festive'?festiveNames:romcomNames,queries=kind==='festive'?['christmas','new year',"new year's eve"]:['romantic comedy','rom-com'];
 const promise=(async()=>{if(!settings.tmdb)throw Error('Для тематической подборки нужен ключ TMDB.');const allowed=new Set(names.map(keywordNorm));let responses=await Promise.all(queries.map(q=>json('https://api.themoviedb.org/3/search/keyword?'+new URLSearchParams({api_key:settings.tmdb,query:q}))));let ids=[...new Set(responses.flatMap(j=>j.results||[]).filter(x=>allowed.has(keywordNorm(x.name))&&Number.isFinite(+x.id)).map(x=>String(x.id)))];if(!ids.length)throw Error('В TMDB не найдены тематические теги. Попробуй без этого фильтра.');return ids})();matchKeywordCache.set(key,promise);try{return await promise}catch(e){matchKeywordCache.delete(key);throw e}
}
function matchNumeric(x){return x!==null&&x!==undefined&&x!==''&&Number.isFinite(+x)?+x:null}
function matchPopularity(x,f){if(f.pop==='all')return true;let count=matchNumeric(x.popCount);if(count===null)return false;const threshold=[300,100,20,500][x.k];return f.pop==='popular'?count>=threshold:count<threshold&&count>=0;}
function matchFields(f){return {...f,plain:f.g.filter(v=>![MATCH_ROMCOM,MATCH_FESTIVE].includes(v)),neg:f.ng.filter(v=>![MATCH_ROMCOM,MATCH_FESTIVE].includes(v)),festive:f.g.includes(MATCH_FESTIVE)?1:f.ng.includes(MATCH_FESTIVE)?-1:0,romcom:f.g.includes(MATCH_ROMCOM)?1:f.ng.includes(MATCH_ROMCOM)?-1:0}}
function matchGenreIDs(x){let raw=(Array.isArray(x.genres)?x.genres:[]).map(String),labels=libraryGenres(x).map(libNormalize),pairs=[filmGenres,tvGenres,bookGenres,gameGenres][x.k]||[];for(const [label,id] of pairs)if(labels.includes(libNormalize(label))||labels.includes(libNormalize(id)))raw.push(id);if(labels.some(n=>/мелодрам|романтик|romance/.test(n))&&x.k===0)raw.push('10749');return [...new Set(raw)]}
function matchRomcom(x){const g=matchGenreIDs(x);if(x.k===0)return g.includes('35')&&g.includes('10749');if(x.k===1)return g.includes('35')&&(x._romcom===true||x.matchKeywords?.some(v=>romcomNames.includes(keywordNorm(v.name||v))));return false}
function matchSame(a,b){if(a.k!==b.k)return false;if(a.id&&b.id&&a.id===b.id)return true;if(a.ext&&b.ext&&a.ext===b.ext)return true;if(a.remote&&b.remote&&String(a.remote)===String(b.remote))return true;if((a.imdb||a.imdbId)&&(a.imdb||a.imdbId)===(b.imdb||b.imdbId))return true;let an=[a.t,a.originalTitle].filter(Boolean).map(libNormalize),bn=[b.t,b.originalTitle].filter(Boolean).map(libNormalize);if(!an.some(v=>bn.includes(v)))return false;if(a.y&&b.y&&String(a.y)!==String(b.y))return false;if(a.k===2&&a.author&&b.author&&libNormalize(a.author)!==libNormalize(b.author))return false;return true}
function matchFilter(x,f,online=true){
 let hit=(wanted,actual)=>!wanted.length||wanted.some(v=>(actual||[]).includes(v));const g=matchGenreIDs(x),keywords=x.matchKeywords,knownFestive=x._festive??(Array.isArray(keywords)?keywords.some(v=>festiveNames.map(keywordNorm).includes(keywordNorm(v.name||v))):null);
 if(f.year&&!(+x.y>=f.lo&&+x.y<=f.hi))return false;
 let r=matchNumeric(x.rate)??(online?null:libraryScore(x));if(f.rating&&!(r!==null&&r>0&&r>=f.rl&&r<=f.rh))return false;
 if(online&&f.rating&&x.k<2&&!(matchNumeric(x.popCount)>=(x.k===0?10:5)))return false;
 if(online&&!matchPopularity(x,f))return false;
 if(f.top&&!(settings.imdbids||[]).includes(x.imdb||x.imdbId))return false;
 if(f.festive&&(knownFestive===null||knownFestive!==(f.festive===1)))return false;
 if(f.romcom===-1&&(!g.length||(x.k===1&&g.includes('35')&&x._romcom==null&&!Array.isArray(keywords))||matchRomcom(x)))return false;
 if(f.nc.length&&(!x.countries?.length||f.nc.some(v=>x.countries.includes(v))))return false;
 if(f.np.length&&(!x.platforms?.length||f.np.some(v=>x.platforms.includes(v))))return false;
 if(f.nm.length&&(!x.modes?.length||f.nm.some(v=>x.modes.includes(v))))return false;
 if(x.k===2){let subs=[...(x.subjects||[]),...g].map(a=>String(a).toLowerCase());if(f.neg.some(v=>subs.some(a=>a.includes(v))))return false;if(f.plain.length&&!f.plain.some(v=>subs.some(a=>a.includes(v))))return false}
 else{if(f.neg.length&&(!g.length||f.neg.some(v=>g.includes(v))))return false;if((f.plain.length||f.romcom===1)&&!f.plain.some(v=>g.includes(v))&&!(f.romcom===1&&matchRomcom(x)))return false}
 return hit(f.c,x.countries)&&hit(f.platform,x.platforms)&&hit(f.mode,x.modes)
}
function matchTmdbRemote(x){return x.remote||(/^tmdb:\d+$/.test(x.ext||'')?x.ext.split(':')[1]:null)}
async function matchEnrich(x,f){
 let a={...x};if(a.k>1)return a;let g=matchGenreIDs(a),id=matchTmdbRemote(a);
 const needCountry=(f.c.length||f.nc.length)&&!a.countries?.length,needGenres=(f.plain.length||f.neg.length||f.romcom)&&!g.length,needRating=f.rating&&!(matchNumeric(a.rate)>0),needKeywords=(f.festive&&a._festive==null&&!Array.isArray(a.matchKeywords))||(a.k===1&&f.romcom&&a._romcom==null&&!Array.isArray(a.matchKeywords)&&(f.romcom===-1?g.includes('35'):!f.plain.some(v=>g.includes(v))&&g.includes('35'))),needImdb=f.top&&!(a.imdb||a.imdbId);
 if(!id||!settings.tmdb||!(needCountry||needGenres||needRating||needKeywords||needImdb))return a;
 try{let j=await json('https://api.themoviedb.org/3/'+(a.k===0?'movie':'tv')+'/'+encodeURIComponent(id)+'?'+new URLSearchParams({api_key:settings.tmdb,language:'ru-RU',append_to_response:'keywords,external_ids'}));
 if(j.genres?.length)a.genres=j.genres.map(v=>String(v.id));if(j.production_countries?.length||j.origin_country?.length)a.countries=[...new Set([...(j.production_countries||[]).map(v=>v.iso_3166_1),...(j.origin_country||[])])];if(j.vote_average!=null)a.rate=j.vote_average;if(j.vote_count!=null)a.popCount=j.vote_count;if(j.imdb_id||j.external_ids?.imdb_id)a.imdb=j.imdb_id||j.external_ids.imdb_id;
 const keys=j.keywords?.keywords||j.keywords?.results;if(Array.isArray(keys))a.matchKeywords=keys;
 if(Array.isArray(keys)){const ids=keys.map(v=>String(v.id)),names=keys.map(v=>keywordNorm(v.name));if(a._festive==null)a._festive=names.some(v=>festiveNames.map(keywordNorm).includes(v))||ids.some(v=>(f.festiveIds||[]).includes(v));if(a._romcom==null)a._romcom=names.some(v=>romcomNames.includes(v))||ids.some(v=>(f.romcomIds||[]).includes(v))}
 }catch{}return a;
}
async function matchEnrichList(list,f){let out=[];for(let i=0;i<list.length;i+=8){out.push(...await Promise.all(list.slice(i,i+8).map(x=>matchEnrich(x,f))))}return out}
async function matchPages(base,q,maxPages,sample){const first=await json(base+q),total=Math.max(1,Math.min(first.total_pages||1,maxPages)),pages=[1,...shuffle(Array.from({length:total-1},(_,i)=>i+2)).slice(0,sample-1)];let rest=await Promise.all(pages.slice(1).map(n=>json(base+q+'&page='+n).catch(()=>({results:[]}))));return [first,...rest].flatMap(j=>j.results||[])}
async function candidates(k,f){
 let result=[];
 if(k<2){
  if(!settings.tmdb)throw Error('Нужен TMDB API key');
  const threshold=k===0?300:100,p=new URLSearchParams({api_key:settings.tmdb,language:'ru-RU',sort_by:'popularity.desc',include_adult:'false'}),date=k===0?'primary_release_date':'first_air_date';
  if(f.year){p.set(date+'.gte',f.lo+'-01-01');p.set(date+'.lte',f.hi+'-12-31')}
  if(f.rating){p.set('vote_average.gte',f.rl);p.set('vote_average.lte',f.rh);p.set('vote_count.gte',String(k===0?10:5))}
  if(f.pop==='popular')p.set('vote_count.gte',String(threshold));else if(f.pop==='niche'){p.set('vote_count.lte',String(threshold-1));if(!f.rating)p.set('vote_count.gte',k===0?'3':'2')}
  if(f.neg.length)p.set('without_genres',f.neg.join(','));
  if(f.festive===1)p.set('with_keywords',f.festiveIds.join('|'));if(f.festive===-1)p.set('without_keywords',f.festiveIds.join(','));
  if(f.top){const ids=settings.imdbids||[];if(!ids.length)throw Error('Загрузи список IMDb Top 250 в настройках');let topids=shuffle(ids).slice(0,80);for(let n=0;n<topids.length;n+=8){await Promise.all(topids.slice(n,n+8).map(async id=>{try{let j=await json('https://api.themoviedb.org/3/find/'+id+'?external_source=imdb_id&language=ru-RU&api_key='+encodeURIComponent(settings.tmdb)),v=j.movie_results?.[0];if(v){let x=mapRemote(k,v);x.imdb=id;result.push(x)}}catch{}}))}}
  else{
   let branches=[];if(f.plain.length||f.romcom!==1)branches.push({genres:f.plain.join('|'),rom:false});if(f.romcom===1)branches.push({genres:k===0?'35,10749':'35',rom:true});
   const base='https://api.themoviedb.org/3/discover/'+(k===0?'movie':'tv')+'?';
   for(const branch of branches)for(const country of (f.c.length?f.c:[null])){
    const q=new URLSearchParams(p);if(branch.genres)q.set('with_genres',branch.genres);if(country)q.set('with_origin_country',country);
    // With two distinct keyword groups, query festive and verify TV romcom in details (AND, not OR).
    if(branch.rom&&k===1&&!f.festive)q.set('with_keywords',f.romcomIds.join('|'));
    if(branch.rom&&k===1&&f.festive===-1)q.set('with_keywords',f.romcomIds.join('|'));
    const rows=await matchPages(base,q,f.pop==='niche'?20:10,5);
    for(const v of rows){let x=mapRemote(k,v);if(country)x.countries=[...new Set([...x.countries,country])];if(f.festive)x._festive=f.festive===1;if(branch.rom&&k===1&&f.festive!==1)x._romcom=true;result.push(x)}
   }
  }
  // Retain richer duplicate before details lookups; limit metadata fan-out, not final candidate count.
  const unique=new Map();for(let x of result){let id=x.ext,old=unique.get(id);unique.set(id,old?{...old,...x,...(old._romcom===true?{_romcom:true}:{})}:x)}
  result=await matchEnrichList(shuffle([...unique.values()]).slice(0,120),f);
 }else if(k===2){
  const qs=f.plain.length?f.plain:shuffle(['fiction','nonfiction','literature','biography','history','science fiction','fantasy','romance']).slice(0,5);
  for(const sub of qs){const q='subject:"'+sub+'" AND language:rus'+(f.year?' AND first_publish_year:['+f.lo+' TO '+f.hi+']':'');const url='https://openlibrary.org/search.json?'+new URLSearchParams({limit:'80',lang:'ru',sort:f.pop==='popular'?'readinglog':'random',q,fields:'key,title,author_name,first_publish_year,cover_i,subject,ratings_average,ratings_count,readinglog_count,editions,editions.key,editions.title,editions.language'});const j=await json(url);result.push(...(j.docs||[]).map(x=>{let a=mapRemote(k,x),ed=x.editions?.docs?.[0];if(ed?.language?.includes('rus')&&/[а-яё]/i.test(ed.title||'')){a.t=ed.title;a.fallbackImg=a.img;a.img='https://covers.openlibrary.org/b/olid/'+ed.key.split('/').pop()+'-M.jpg?default=false'}a.genre=bookGenres.filter(g=>(x.subject||[]).some(z=>z.toLowerCase().includes(g[1]))).slice(0,2).map(g=>g[0]).join(' · ');return a}).filter(a=>/[а-яё]/i.test(a.t)))}
 }else{
  if(!settings.rawg)throw Error('Нужен RAWG API key');const p=new URLSearchParams({key:settings.rawg,page_size:'40',ordering:f.pop==='niche'?'added':'-added'});if(f.year)p.set('dates',f.lo+'-01-01,'+f.hi+'-12-31');const variants=f.plain.length?f.plain.map(g=>['genres',g]):f.platform.length?f.platform.map(v=>v.startsWith('p:')?['platforms',v.slice(2)]:['parent_platforms',v]):f.mode.length?f.mode.map(v=>['tags',v]):[null];
  for(const v of variants){const q=new URLSearchParams(p);if(v)q.set(...v);const base='https://api.rawg.io/api/games?'+q,first=await json(base),total=Math.max(1,Math.min(f.pop==='niche'?40:f.pop==='all'?20:8,Math.ceil((first.count||1)/40))),pages=shuffle(Array.from({length:total-1},(_,i)=>i+2)).slice(0,4);let all=[first,...await Promise.all(pages.map(n=>json(base+'&page='+n).catch(()=>({results:[]}))))];result.push(...all.flatMap(j=>j.results||[]).map(v=>mapRemote(k,v)))}
 }
 return result.filter(x=>x.t&&x.img&&matchFilter(x,f,true));
}
async function startMatch(){
 const k=matchKind,msg=$('#matchmsg'),btn=$('[data-m=start]'),form=$('#match-form');if(!msg||!btn||btn.disabled)return;
 const selectedCount=Number($('#match-count input:checked')?.value),limit=[10,15,25,30].includes(selectedCount)?selectedCount:30,lo=+$('#yearlo').value,hi=+$('#yearhi').value,rl=+($('#ratelo')?.value||0),rh=+($('#ratehi')?.value||10),source=matchSource(),internet=source!=='plans',plans=source!=='internet',exclude=$('#exclude').checked;
 let f=matchFields({lo,hi,rl,rh,year:lo!==+$('#yearlo').min||hi!==+$('#yearhi').max,rating:rl!==0||rh!==10,g:checked('mg'),c:checked('country'),platform:checked('platform'),mode:checked('mode'),top:!!$('#imdbtop')?.checked,pop:internet?matchPop():'all',ng:checked('mg',2),nc:checked('country',2),np:checked('platform',2),nm:checked('mode',2)});
 if(f.top&&!settings.imdbids?.length){msg.textContent='Сначала загрузи список IMDb Top 250 в настройках.';return}
 btn.disabled=true;form.disabled=true;msg.innerHTML=loadingMessage('Ищем произведения…');
 const alive=()=>msg.isConnected&&$('#modal').open&&!$('#modal').classList.contains('closing');
 try{
  if(internet&&f.festive)f.festiveIds=await matchKeywordIds('festive');if(internet&&k===1&&f.romcom)f.romcomIds=await matchKeywordIds('romcom');if(!alive())return;
  let local=plans?data.filter(x=>x.k===k&&x.s===0):[];
  let [locals,online]=await Promise.all([matchEnrichList(local,f),internet?candidates(k,f):[]]);if(!alive())return;
  const combined=[];for(const x of locals)if(matchFilter(x,f,false))combined.push(x);
  for(const x of online){if(!matchFilter(x,f,true))continue;const existing=data.find(y=>matchSame(x,y));if(existing){if(existing.s===0&&plans){const i=combined.findIndex(y=>matchSame(y,existing));if(i<0){const copy={...x,...existing,genres:x.genres||existing.genres,countries:x.countries||existing.countries,rate:x.rate??existing.rate,_festive:x._festive,_romcom:x._romcom,matchKeywords:x.matchKeywords,imdb:x.imdb||existing.imdb};if(matchFilter(copy,f,false))combined.push(copy)}continue}if(existing.s!==2||exclude)continue;combined.push({...x,...existing});continue}combined.push(x)}
  let filtered=[];for(const x of shuffle(combined))if(!filtered.some(y=>matchSame(x,y))&&(!exclude||!data.some(y=>y.s===2&&matchSame(x,y))))filtered.push(x);
  let prepared=await validMatchCovers(filtered,limit);if(!alive())return;pool=prepared;
  if(pool.length<2){msg.textContent='Подходящих кандидатов: '+pool.length+'. '+(f.festive?'Попробуй изменить жанр или праздничную тематику.':'Попробуй изменить фильтры.')+(plans?' У записей без нужных данных фильтры не срабатывают.':'');return}
  pair=pool.slice(0,2);cursor=2;round=0;duelUndo=null;matchActive=true;$('#modal').close();battle();if(pool.length<limit)toast('Найдено '+pool.length+' из '+limit+' кандидатов');
 }catch(e){if(alive())msg.textContent=e.message||'Не удалось получить подборку. Попробуй снова.'}finally{btn.disabled=false;form.disabled=false}
}

const eye='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const formatNames=['Фильм','Сериал','Книга','Игра'];
async function palette(url){return new Promise(resolve=>{let im=new Image();im.crossOrigin='anonymous';let fallback=['#18253c','#385777'];let timer=setTimeout(()=>resolve(fallback),3000);im.onerror=()=>{clearTimeout(timer);resolve(fallback)};im.onload=()=>{clearTimeout(timer);try{let c=document.createElement('canvas');c.width=c.height=32;let ctx=c.getContext('2d');ctx.drawImage(im,0,0,32,32);let d=ctx.getImageData(0,0,32,32).data,bins=Array.from({length:12},()=>({n:0,r:0,g:0,b:0}));for(let i=0;i<d.length;i+=4){let [r,g,b]=d.slice(i,i+3),max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;if(delta<22||max<45)continue;let h=max===r?(g-b)/delta:max===g?2+(b-r)/delta:4+(r-g)/delta;let v=bins[Math.floor(((h+6)%6)*2)];v.n+=delta;v.r+=r*delta;v.g+=g*delta;v.b+=b*delta}let best=bins.filter(x=>x.n).sort((a,b)=>b.n-a.n);let cool=0,warm=0;for(let i=0;i<d.length;i+=4){if(d[i+2]>d[i]+5||d[i+1]>d[i]+5)cool++;if(d[i]>d[i+2]+12)warm++}if(cool>warm*2&&cool>d.length/16){resolve(['#1769db','#3abce9']);return}let cols=best.slice(0,2).map(x=>{let a=[x.r,x.g,x.b].map(v=>v/x.n),m=Math.max(...a);return 'rgb('+a.map(v=>Math.round(v/m*235)).join(',')+')'});resolve(cols.length?[cols[0],cols[1]||cols[0]]:fallback)}catch{resolve(fallback)}};im.src=url||'placeholder.svg'})}
const paletteCache=new Map();function applyPalette(el,url,prefix){let tokens=el._paletteTokens|| (el._paletteTokens={}),token=Symbol();tokens[prefix]=token;let apply=c=>{if(el.isConnected&&el._paletteTokens?.[prefix]===token){el.style.setProperty('--'+prefix+'1',c[0]);el.style.setProperty('--'+prefix+'2',c[1])}};if(paletteCache.has(url)){apply(paletteCache.get(url));return}palette(url).then(c=>{paletteCache.set(url,c);apply(c)})}
let duelBusy=false,duelUndo=null;
const seenLabels=['Уже смотрел','Уже смотрел','Уже прочитал','Уже играл'];
function duelCandidate(x,i){return `<article class="cine-side ${i?'cine-bottom':'cine-top'}" data-slot="${i}"><button class="cine-pick" data-m="choose:${i}" aria-label="Выбрать ${esc(x.t)}"><img src="${esc(x.img||x.back||'placeholder.svg')}" alt="" onerror="this.onerror=null;this.src='placeholder.svg'"><span class="cine-shade"></span></button><div class="cine-copy"><h2>${esc(x.t)}</h2><small>${esc([x.y,formatNames[x.k],x.genre].filter(Boolean).join(' · '))}</small>${true?`<div class="cine-score">✦ ${(Number(x.rate)>0?Number(x.rate).toLocaleString('ru-RU',{maximumFractionDigits:1}):'—')} <small>${x.k<2?'TMDB':x.k===3?'RAWG':'Рейтинг'}</small></div>`:''}<div class="cine-actions"><button data-m="info:${i}">Информация</button><button data-m="seen:${i}">${seenLabels[x.k]}</button></div></div></article>`}
function battle(){document.body.classList.add('matchmode');let v=$('#view');v.innerHTML=`<section class="battle cinematic"><div class="battlehead"><button class="circle" data-m="exit" aria-label="Выйти">×</button><strong>AFTERMATCH.</strong><div class="duel-tools"><button type="button" class="duel-undo" data-m="undo" aria-label="Отменить последнее «Уже смотрел»" ${duelUndo?'':'disabled'}>↶</button><small id="cineCount">${round+1} / ${pool.length-1}</small></div></div><div class="bar"><i id="cineProgress" style="width:${100*round/(pool.length-1)}%"></i></div><div class="cine-arena">${pair.map(duelCandidate).join('')}<svg class="cine-divider" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="duelSpectrum"><stop stop-color="#ff9525"/><stop offset=".4" stop-color="#ff39b8"/><stop offset=".7" stop-color="#9367ff"/><stop offset="1" stop-color="#3edbff"/></linearGradient></defs><path d="M0 43 L100 57" stroke="url(#duelSpectrum)" stroke-width="2" vector-effect="non-scaling-stroke" fill="none"/></svg><span class="cine-vs">VS</span></div></section>`;let el=v.firstElementChild;pair.forEach((x,i)=>applyPalette(el,x.img,i?'right':'left'));pair.forEach((x,i)=>hydrateMatchRating(x,el.querySelector(`[data-slot="${i}"] .cine-score`),false));if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el.querySelectorAll('.cine-side').forEach((a,i)=>a.animate([{transform:`translateY(${i?100:-100}%)`,opacity:.4},{transform:'translateY(0)',opacity:1}],{duration:480,easing:'cubic-bezier(.16,1,.3,1)'}))}

function libraryEntry(x){return x&&(data.find(y=>x.id&&y.id===x.id&&y.k===x.k)||data.find(y=>same(x,y)))}
function completionSnapshot(x){return {s:x.s,p:x.p||0,finishedAt:x.finishedAt??null}}
function newLibraryEntry(x,s){const {completionPrevious,...base}=x;return {...base,id:window.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),s,finishedAt:s===2?Date.now():null,r:0,p:s===2?100:0,n:'',f:false}}
function markCompleted(x){
 let old=libraryEntry(x);
 if(old?.s===2)return old;
 if(old){const before={...old};old.completionPrevious=completionSnapshot(old);old.genre=old.genre||x.genre;old.s=2;old.p=100;old.finishedAt=Date.now();try{save()}catch(e){Object.keys(old).forEach(k=>{if(!(k in before))delete old[k]});Object.assign(old,before);throw e}}
 else{old=newLibraryEntry(x,2);old.completionPrevious={created:true};data.push(old);try{save()}catch(e){data=data.filter(y=>y!==old);throw e}}
 return old;
}
function unmarkCompleted(x){
 const old=libraryEntry(x);if(!old||old.s!==2)return old;
 const prev=old.completionPrevious,protectedFavorite=(settings.profile?.films||[]).some(f=>f&&f.id===old.id);
 // A record created solely by the mark may be removed; keep any subsequent personal changes.
 if(prev?.created&&!old.r&&!old.n&&!old.f&&!protectedFavorite){
  const before=data;data=data.filter(y=>y!==old);try{save()}catch(e){data=before;throw e}return null
 }
 const before={...old},valid=prev&&[0,1,3,4].includes(prev.s);
 old.s=valid?prev.s:0;old.p=valid?Math.max(0,Math.min(100,Number(prev.p)||0)):0;
 old.finishedAt=valid?prev.finishedAt??null:null;delete old.completionPrevious;try{save()}catch(e){Object.assign(old,before);throw e}return old
}
function storeMatch(x,s){
 if(s===2)return markCompleted(x);
 let old=libraryEntry(x);if(!old){old=newLibraryEntry(x,0);data.push(old);save()}return old
}
function updateSeenControls(x){
 const btn=$('#seenNow'),entry=libraryEntry(x),done=entry?.s===2,label=seenLabels[x.k]||'Уже завершено';
 if(btn){btn.textContent=(done?'✓ ':'')+label;btn.setAttribute('aria-pressed',String(done))}
 const wish=$('#planinfo');
 if(wish){wish.textContent=wishLabel(x);wish.setAttribute('aria-pressed',String(entry?.s===0));wish.disabled=!!done;wish.hidden=false}
 syncWish(x);
}
function waitAnimation(el,frames,options){const animation=el.animate?.(frames,options);return animation?.finished?animation.finished.catch(()=>{}):animation?new Promise(r=>setTimeout(r,options.duration||0)):Promise.resolve()}
async function advanceMatch(i,seen){if(duelBusy||!matchActive||!pair[i])return;duelBusy=true;let x=pair[i],slot=seen?i:1-i,keep=pair[1-slot],arena=$('.cine-arena'),loser=arena?.querySelector(`[data-slot="${slot}"]`),motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;try{duelUndo=null;updateDuelUndo();
 if(seen){const already=libraryEntry(x)?.s===2,entry=storeMatch(x,2);if(!already)duelUndo={id:entry.id,pair:pair.slice(),cursor,round};toast(already?'Уже в завершённом':'Добавлено в завершённое · можно отменить')}if(loser&&motion&&cursor<pool.length)await waitAnimation(loser,[{transform:'translateY(0)',opacity:1},{transform:`translateY(${slot?105:-105}%)`,opacity:0}],{duration:230,easing:'ease-in',fill:'forwards'});if(!matchActive||!arena?.isConnected)return;round++;if(cursor<pool.length){pair[slot]=pool[cursor++];if(cursor===pool.length)pair.forEach(a=>prepareMedia(a));loser.outerHTML=duelCandidate(pair[slot],slot);let next=arena.querySelector(`[data-slot="${slot}"]`);applyPalette($('.battle'),pair[slot].img,slot?'right':'left');hydrateMatchRating(pair[slot],next.querySelector('.cine-score'),false);$('#cineCount').textContent=`${round+1} / ${pool.length-1}`;$('#cineProgress').style.width=100*round/(pool.length-1)+'%';if(motion){arena.querySelector('.cine-divider').animate([{opacity:1},{opacity:.4},{opacity:1}],{duration:500});await waitAnimation(next,[{transform:`translateY(${slot?105:-105}%)`,opacity:.3},{transform:'translateY(0)',opacity:1}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'})}}else{pair=[keep];await finishDuel(arena,keep,1-slot,motion)}}catch(e){toast('Не удалось выполнить действие. Попробуй ещё раз.')}finally{duelBusy=false;updateDuelUndo()}}
function updateDuelUndo(){const b=$('[data-m=undo]');if(b)b.disabled=duelBusy||!duelUndo}
function undoDuel(){if(duelBusy||!duelUndo||!matchActive||$('#modal').open)return;const tx=duelUndo,entry=data.find(x=>x.id===tx.id);if(!entry||entry.s!==2){duelUndo=null;updateDuelUndo();toast('Запись уже изменилась');return}try{unmarkCompleted(entry);pair=tx.pair;cursor=tx.cursor;round=tx.round;duelUndo=null;battle();toast('Отметка отменена')}catch{toast('Не удалось отменить отметку')}}

function toast(t){let n=document.createElement('div');n.className='toast';n.setAttribute('role','status');n.textContent=t;($('#modal').open?$('#modal'):document.body).append(n);setTimeout(()=>n.remove(),2400)}
function externalRating(score,source){if(!Number.isFinite(score)||score<=0)return '<p class="muted">Рейтинг недоступен</p>';let v=Math.min(10,score);return `<section class="ratingglass external-rating"><small>Рейтинг ${esc(source)}</small><div class="ratinghead"><span>${v.toLocaleString('ru-RU',{maximumFractionDigits:1})}</span><small>/10</small><em>✦</em></div><div class="ratingtrack static-rating"><div class="ticks">${Array.from({length:21},(_,i)=>`<i class="${i<=v*2?'lit':''}" style="--tick:hsl(${240+i*9},100%,65%)"></i>`).join('')}</div><span class="static-knob" style="left:${v*10}%"></span></div></section>`}
async function info(i){if(duelBusy||!pair[i])return;let x=pair[i];await openPrepared(x,false,i)}
document.addEventListener('click',e=>{let b=e.target.closest('[data-m]');if(!b)return;let [a,v]=b.dataset.m.split(':');if(a==='add')add();if(a==='setup')setup();if(a==='start')startMatch();if(a==='undo')undoDuel();if(a==='choose'||a==='seen')advanceMatch(+v,a==='seen');if(a==='info')info(+v);if(a==='plan'){let x=pair[+v];if(x){toggleWish(x);syncWish(x);}}if(a==='exit'||a==='win'){if(a==='win')storeMatch(pair[0],0);matchActive=false;duelUndo=null;page=0;render()}});document.addEventListener('input',e=>{let x=e.target,d=x.closest('.dual');if(d){let [a,b]=d.querySelectorAll('input');if(+a.value>+b.value)x.value=x===a?b.value:a.value}if(x.type==='range')paintRanges()});$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});

function cleanDesc(s){let d=new DOMParser().parseFromString(String(s||''),'text/html');d.querySelectorAll('script,style').forEach(x=>x.remove());let t=d.body.textContent.trim().replace(/#{1,6}\s*/g,'').replace(/\s+/g,' '),w=t.split(' ');return t}

function favoritesRow(fav){return `<div class="screenhead"><h2>Любимые фильмы</h2><button class="circle" data-extra="favorites" aria-label="Редактировать любимые фильмы">✎</button></div><div class="grid covers">${Array.from({length:3},(_,i)=>fav[i]?`<button class="media" data-extra="favoriteopen:${i}">${cover(fav[i])}<b>${esc(fav[i].t)}</b></button>`:`<button class="poster glass" data-extra="favorites">＋</button>`).join('')}</div>`}
function gear(){return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m10 2 4 0 1 3 3 1 3-1 2 4-2 2 0 3 2 2-2 4-3-1-3 1-1 2h-4l-1-2-3-1-3 1-2-4 2-2v-3L1 9l2-4 3 1 3-1z"/><circle cx="12" cy="12" r="3"/></svg>'}
function saveSettings(){window.AfterimageCloud.storage.setItem('af-settings',JSON.stringify(settings))}
function settingsPage(){modal(`<div class="screenhead"><h1>Настройки</h1><button class="circle" data-a="close">×</button></div><div class="settingslist">${[['Аккаунт и синхронизация','cloudaccount'],['Редактировать профиль','editprofile'],['Приватность и друзья','socialsettings'],['Основные настройки','general'],['Источники и интеграции','integrations'],['Данные и резервные копии','backup'],['Пройти обучение','tour'],['О приложении','about']].map(([t,v])=>`<button class="glass line" data-extra="${v}">${t}<span>›</span></button>`).join('')}</div>`);$('#modal').className='settingspage'}
function settingsSection(title,html){modal(`<div class="screenhead"><button class="circle" data-extra="settings">‹</button><h2>${title}</h2><button class="circle" data-a="close">×</button></div>${html}`);$('#modal').className='settingspage'}
function integrations(){settingsSection('Источники',`<label>TMDB API key (v3)<input id="tmdb" type="password" value="${esc(settings.tmdb)}"></label><label>RAWG API key<input id="rawg" type="password" value="${esc(settings.rawg)}"></label><label>Google Books API key (необязательно)<input id="googlebooks" type="password" value="${esc(settings.googlebooks)}"></label><label>OMDb API key (необязательно)<input id="omdb" type="password" value="${esc(settings.omdb)}"></label>${button('Сохранить ключи','keys')}<p><a href="https://www.omdbapi.com/apikey.aspx" target="_blank" rel="noopener">Получить ключ IMDb / Rotten Tomatoes (OMDb)</a></p><p><a href="https://rawg.io/apidocs" target="_blank" rel="noopener">Получить ключ RAWG</a></p><p>Open Library: без ключа. Google Books — дополнительный поиск по названию, если указан ключ.</p><h2>IMDb Top 250</h2><p>Вставь 250 IMDb ID из актуального официального списка. Не заменяем список рейтингом TMDB.</p><a href="https://www.imdb.com/chart/top/" target="_blank" rel="noopener">Официальный рейтинг</a><textarea id="imdbids" placeholder="tt0111161 …">${esc((settings.imdbids||[]).join('\n'))}</textarea><button data-extra="saveimdb">Сохранить список</button>`)}
function editProfile(){let p=settings.profile||{};settingsSection('Редактировать профиль',`<label>Фотография<input type="file" id="avatarfile" accept="image/*"></label><label>Имя<input id="nickname" maxlength="40" value="${esc(p.name)}"></label><label>Никнейм<input id="handle" maxlength="32" value="${esc(window.AfterimageSocial?.registeredHandle()||p.handle)}" ${window.AfterimageSocial?.registeredHandle()?'readonly':''}></label>${window.AfterimageSocial?.registeredHandle()?'<small>Никнейм для поиска меняется в настройках друзей.</small>':''}<label>Статус<input id="profilestatus" maxlength="100" value="${esc(p.status)}"></label><label>Описание<textarea id="profilebio" maxlength="500">${esc(p.bio)}</textarea></label><button class="primary" data-extra="saveprofile">Сохранить</button>`)}
let favoriteDraft=[null,null,null],favoriteSlot=-1;
function favoriteSame(a,b){return !!a&&!!b&&((a.id&&a.id===b.id)||same(a,b))}
function favoritePic(x){return `<img src="${esc(x.img||x.back||'placeholder.svg')}" alt="" loading="lazy" onerror="this.onerror=null;this.src='placeholder.svg'">`}
function favorites(){
 const saved=settings.profile?.films||[];
 favoriteDraft=Array.from({length:3},(_,i)=>saved[i]?data.find(x=>x.id===saved[i].id)||saved[i]:null);
 favoriteSlot=favoriteDraft.indexOf(null);
 modal(`<div class="fav-head"><h2>Любимые фильмы</h2><button class="plain-close" data-a="close" aria-label="Закрыть">×</button></div><div class="fav-draft-label"><span>Твоя тройка</span><small id="fav-count"></small></div><div class="fav-slots" id="fav-slots"></div><div class="library-search-field fav-search">${libSearchIcon()}<input type="search" id="fav-query" placeholder="Поиск по просмотренным" aria-label="Поиск по просмотренным фильмам" autocomplete="off"></div><div class="fav-results-head"><strong>Просмотрено</strong><small id="fav-result-count"></small></div><div class="fav-scroll" id="fav-scroll"><div class="fav-grid" id="fav-grid"></div></div><div class="fav-foot"><button class="primary" data-extra="savefavorites">Готово</button></div>`);
 $('#modal').className='settingspage favorites-editor';sizeFavoriteEditor();renderFavoriteSlots();renderFavoriteGrid();
}
function renderFavoriteSlots(){
 const box=$('#fav-slots');if(!box)return;
 box.innerHTML=favoriteDraft.map((x,i)=>`<div class="fav-slot-wrap"><button type="button" class="fav-slot ${favoriteSlot===i?'target':''}" data-fav="slot:${i}" aria-label="${x?'Заменить '+esc(x.t):'Выбрать фильм для места '+(i+1)}" aria-pressed="${favoriteSlot===i}">${x?favoritePic(x)+'<span class="fav-title">'+esc(x.t)+'</span>':'<span class="fav-empty-plus">+</span>'}</button>${x?`<button class="fav-remove" data-fav="remove:${i}" aria-label="Убрать ${esc(x.t)}">×</button>`:''}<div class="fav-slot-order">${x&&i>0?`<button type="button" data-fav="moveL:${i}" aria-label="Переместить влево">‹</button>`:'<span></span>'}<small>${i+1}</small>${x&&i<2?`<button type="button" data-fav="moveR:${i}" aria-label="Переместить вправо">›</button>`:'<span></span>'}</div></div>`).join('');
 $('#fav-count').textContent=favoriteDraft.filter(Boolean).length+' / 3';
}
function renderFavoriteGrid(){
 const grid=$('#fav-grid');if(!grid)return;
 const query=libNormalize($('#fav-query')?.value||'');
 const films=data.filter(x=>x.k===0&&x.s===2&&(!query||libNormalize([x.t,x.originalTitle,x.y].filter(Boolean).join(' ')).includes(query))).slice().sort((a,b)=>Number(b.r||0)-Number(a.r||0)||Number(b.finishedAt||0)-Number(a.finishedAt||0));
 $('#fav-result-count').textContent=String(films.length);
 grid.innerHTML=films.map(x=>`<button type="button" class="fav-card" data-fav-pick="${esc(x.id)}" aria-label="${esc(x.t)}" aria-pressed="${favoriteDraft.some(f=>favoriteSame(f,x))}">${favoritePic(x)}<span class="fav-title">${esc(x.t)}<small>${esc(x.y||'')}${x.r?' · ★ '+esc(x.r):''}</small></span><span class="fav-check" aria-hidden="true">✓</span></button>`).join('')||'<p class="fav-none">'+(query?'Ничего не найдено':'Здесь появятся твои просмотренные фильмы.')+'</p>';
}
function syncFavoritePick(){
 renderFavoriteSlots();
 document.querySelectorAll('[data-fav-pick]').forEach(b=>{const x=data.find(y=>y.id===b.dataset.favPick);b.setAttribute('aria-pressed',String(favoriteDraft.some(f=>favoriteSame(f,x))))});
}
function favoritePick(id){
 const x=data.find(y=>y.id===id&&y.k===0&&y.s===2);if(!x)return;
 let index=favoriteDraft.findIndex(f=>favoriteSame(f,x));
 if(index>=0){favoriteDraft[index]=null;favoriteSlot=index}
 else{
  const target=favoriteSlot>=0?favoriteSlot:favoriteDraft.indexOf(null);
  if(target<0){toast('Выбери одно из трёх мест для замены');return}
  favoriteDraft[target]=x;favoriteSlot=favoriteDraft.indexOf(null)
 }
 syncFavoritePick()
}
function favoriteAction(action,i){
 if(![0,1,2].includes(i))return;
 if(action==='slot'){favoriteSlot=i}
 else if(action==='remove'){favoriteDraft[i]=null;favoriteSlot=i}
 else if(action==='moveL'||action==='moveR'){
  let j=i+(action==='moveL'?-1:1);if(j<0||j>2)return;
  [favoriteDraft[i],favoriteDraft[j]]=[favoriteDraft[j],favoriteDraft[i]];
  if(favoriteSlot===i)favoriteSlot=j;else if(favoriteSlot===j)favoriteSlot=i
 }
 syncFavoritePick()
}
function saveFavoriteDraft(){
 const before=settings.profile;
 settings.profile={...before,films:favoriteDraft.slice()};
 try{saveSettings();$('#modal').close();render()}catch{settings.profile=before;toast('Не удалось сохранить любимые фильмы')}
}
function sizeFavoriteEditor(){
 const m=$('#modal');if(!m?.matches('.favorites-editor[open]'))return;
 const vv=window.visualViewport;
 if(vv){m.style.setProperty('--fav-height',vv.height+'px');m.style.setProperty('--fav-top',vv.offsetTop+'px');m.classList.toggle('fav-keyboard',vv.height<window.innerHeight-110)}
}
window.visualViewport?.addEventListener('resize',sizeFavoriteEditor);window.visualViewport?.addEventListener('scroll',sizeFavoriteEditor);
document.addEventListener('input',e=>{if(e.target.id==='fav-query'&&!e.isComposing){renderFavoriteGrid();$('#fav-scroll').scrollTop=0}});
document.addEventListener('compositionend',e=>{if(e.target.id==='fav-query'){renderFavoriteGrid();$('#fav-scroll').scrollTop=0}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fav],[data-fav-pick]');if(!b||!$('#modal').matches('.favorites-editor[open]'))return;
 if(b.dataset.favPick!=null)favoritePick(b.dataset.favPick);else{const [a,i]=b.dataset.fav.split(':');favoriteAction(a,Number(i))}
});
let avatarPending=null;document.addEventListener('change',e=>{if(e.target.id!=='avatarfile'||!e.target.files[0])return;let img=new Image(),url=URL.createObjectURL(e.target.files[0]);img.onload=()=>{let c=document.createElement('canvas');c.width=c.height=320;let d=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-d)/2,(img.height-d)/2,d,d,0,0,320,320);avatarPending=c.toDataURL('image/jpeg',.85);URL.revokeObjectURL(url);toast('Фото готово к сохранению')};img.onerror=()=>{URL.revokeObjectURL(url);toast('Не удалось открыть фото')};img.src=url});
document.addEventListener('click',e=>{let b=e.target.closest('[data-extra]');if(!b)return;let [act,v]=b.dataset.extra.split(':');if(act==='format')survey(+v);if(act==='back')setup();if(act==='expand'){let g=b.closest('.filtergroup');g.classList.toggle('expanded');b.textContent=g.classList.contains('expanded')?'Свернуть⌃':'Ещё⌄'}if(act==='settings')settingsPage();if(act==='integrations')integrations();if(act==='editprofile'){avatarPending=null;editProfile()}if(act==='socialsettings'){window.AfterimageSocial?.openSettings();return}if(act==='favorites')favorites();if(act==='general')settingsSection('Основные настройки','<p>Графические параметры: зерно 60%, стабильное матовое стекло без рефракции.</p>');if(act==='refresh-app'){refreshAfterimage();return}if(act==='about')aboutAfterimage();if(act==='preview-splash'){if(window.AfterimageSplash){$('#modal').close();window.AfterimageSplash.preview(aboutAfterimage)}else toast('Предпросмотр недоступен');return}if(act==='backup')settingsSection('Данные и резервные копии',`${button('Экспорт JSON','export')} ${button('Импорт JSON','import')}<input type="file" id="importfile" accept="application/json" hidden>`);if(act==='saveprofile'){settings.profile={...settings.profile,name:$('#nickname').value,handle:$('#handle').value.trim().replace(/^@/,''),status:$('#profilestatus').value,bio:$('#profilebio').value,...(avatarPending?{photo:avatarPending}:{})};try{saveSettings();$('#modal').close();render()}catch{toast('Не удалось сохранить профиль')}}if(act==='savefavorites'){saveFavoriteDraft()}if(act==='favoriteopen'){let x=settings.profile.films[+v],live=data.find(a=>a.id===x.id);if(live)detail(live);else toast('Фильм удалён из библиотеки')}if(act==='saveimdb'){let ids=[...new Set(($('#imdbids').value.match(/tt\d{7,}/g)||[]))];if(ids.length!==250){toast('Нужно ровно 250 уникальных IMDb ID');return}settings.imdbids=ids;saveSettings();toast('Список сохранён')}});
function countryName(code,fallback){try{return new Intl.DisplayNames(['ru'],{type:'region'}).of(code)||fallback}catch{return fallback}}
function placeCompactRating(hero, html){if(!hero)return;let col=hero.querySelector('.info-right');if(!col){col=document.createElement('div');col.className='info-right';let meta=hero.querySelector('.info-meta');hero.append(col);col.append(meta)}let prev=col.querySelector('.compact-rating');prev?.remove();let tmp=document.createElement('div');tmp.innerHTML=html;let card=tmp.firstElementChild;if(!card)return;card.classList.add('compact-rating');let detail=card.querySelector('details');let old=hero.parentElement.querySelector('.compact-breakdown');old?.remove();if(detail){let summary=detail.querySelector('summary');let btn=document.createElement('button');btn.className='compact-sources';btn.innerHTML=summary?.innerHTML||'Источники';btn.setAttribute('aria-expanded','false');detail.remove();detail.querySelector('summary')?.remove();let more=document.createElement('div');more.className='compact-breakdown info-bubble';more.hidden=true;more.innerHTML=detail.innerHTML;hero.after(more);btn.onclick=()=>{more.hidden=!more.hidden;btn.setAttribute('aria-expanded',String(!more.hidden))};card.append(btn)}col.append(card)}
function fadeScroll(){let e=$('.info-scroll');if(!e)return;/* Fixed mask is present before scrolling; padding keeps first and last controls fully visible. */e.style.setProperty('--fade-top','24px');e.style.setProperty('--fade-bottom','24px')}
async function finishDuel(arena,x,slot,motion){arena.classList.add('finalizing');$('#cineProgress').style.width='100%';$('#cineCount').textContent=`${pool.length-1} / ${pool.length-1}`;let ready=prepareMedia(x).catch(()=>({cover:x.img||'placeholder.svg',genre:x.genre,rating:'',desc:x.desc}));let shield=document.createElement('div');shield.className='victory-shield';arena.append(shield);if(motion)await waitAnimation(shield,[{opacity:0},{opacity:1}],{duration:180,fill:'forwards'});if(!arena.isConnected)return;arena.textContent='';arena.append(shield);shield.innerHTML=loaderHTML().replace(/<button[\s\S]*$/,'');let prepared=await ready;if(!arena.isConnected)return;shield.textContent='';setPreparedPalette(shield,prepared.colors);setPreparedPalette($('.battle'),prepared.colors);shield.classList.add('filling');let panel=document.createElement('div');panel.className='final-panel fluid-final';panel.innerHTML=`<span class="final-kicker">IT'S A MATCH.</span><img class="winner-cover" onerror="this.onerror=null;this.src='placeholder.svg'" src="${esc(prepared.cover)}" alt="${esc(x.t)}"><h2>${esc(x.t)}</h2><small>${esc([x.y,formatNames[x.k],prepared.genre].filter(Boolean).join(' · '))}</small><div class="winner-rating">${prepared.rating}</div>${prepared.desc?`<p>${esc(cleanDesc(prepared.desc))}</p>`:''}<button data-m="info:0">Информация</button><button class="primary" data-m="plan:0">${wishLabel(x)}</button><button data-m="exit">На главную</button>`;panel.style.visibility='hidden';arena.append(panel);if(motion)await new Promise(r=>setTimeout(r,800));if(!arena.isConnected)return;panel.style.visibility='visible';panel.classList.add('revealed');}
function renderPersonal(x,prepared){if(!x)return;modal(`<div class="infosticky"><strong>AFTERIMAGE.</strong><button class="plain-close" data-a="close" aria-label="Закрыть">×</button></div><div class="info-scroll"><div class="infohero"><img class="info-poster" src="${esc(prepared.cover)}" alt="${esc(x.t)}" onerror="this.onerror=null;this.src='placeholder.svg'"><div class="info-meta" id="personalMeta"><h1>${esc(x.t)}</h1><small>${esc(x.y)} · ${formatNames[x.k]}</small><small>${esc(x.genre||x.author||'')}</small></div></div><section class="info-bubble" id="personalFacts"><h2>Описание</h2><p>${esc(cleanDesc(x.desc)||'Описание загружается…')}</p></section><section class="ratingglass personal-rating"><small>Моя оценка</small><div class="ratinghead"><span id="rv">${x.r?x.r.toLocaleString('ru-RU'):'—'}</span><small>/10</small><em>✦</em></div><div class="ratingtrack"><div class="ticks">${Array.from({length:21},(_,i)=>`<i style="--tick:hsl(${240+i*9},100%,65%)"></i>`).join('')}</div><input id="rating" aria-label="Моя оценка" type="range" min="0" max="10" step=".5" value="${x.r||0}"></div></section><div id="personalExternal"></div><div class="detailactions"><select id="st" aria-label="Статус">${states.map((s,i)=>`<option value="${i}" ${x.s===i?'selected':''}>${i===2?status({...x,s:2}):s}</option>`).join('')}</select><button class="circle" data-a="fav:${x.id}" aria-label="Избранное">${x.f?'♥':'♡'}</button><button class="circle" data-extra="detailoptions" aria-label="Действия">···</button></div><label id="progresslabel" ${x.s!==1?'hidden':''}>Прогресс, %<input id="progress" type="range" min="0" max="100" value="${x.p||0}"></label><section class="glass notecard"><h2>Мои заметки</h2><textarea id="note" placeholder="Личные впечатления…">${esc(x.n)}</textarea><button type="button" class="social-publish-link" data-social-review="${esc(x.id)}">Опубликовать отзыв друзьям <span>›</span></button></section>${seenControl(x)}<details id="detailoptions" hidden><summary>Дополнительно</summary><label>URL обложки<input id="img" value="${esc(x.img)}"></label><button data-a="delete:${x.id}">Удалить</button></details></div>`);let m=$('#modal');m.className='matchinfo personaldetail';setPreparedPalette(m,prepared.colors);$('#rating').oninput=e=>{$('#rv').textContent=+e.target.value?(+e.target.value).toLocaleString('ru-RU'):'—';update(x);paintRanges()};['st','progress','note','img'].forEach(id=>$('#'+id).addEventListener('input',()=>{update(x);if($('#seenNow'))$('#seenNow').outerHTML=seenControl(x);$('#progresslabel').hidden=x.s!==1;if(id==='img'){applyPalette(m,x.img,'left');applyPalette(m,x.img,'right')}}));paintRanges();fadeScroll();$('#personalFacts').innerHTML=prepared.body;placeCompactRating(m.querySelector('.infohero'),prepared.rating);m.classList.add('prepared-reveal')}
function ratingSources(tmdb,o){
 const parse=(v,re,max)=>{let m=String(v??'').match(re);if(!m)return null;let n=Number(m[1]);return Number.isFinite(n)&&n>=0&&n<=max?n:null};
 const get=n=>(o?.Ratings||[]).find(a=>a.Source===n)?.Value;
 const imdb=parse(o?.imdbRating,/^(\d+(?:\.\d+)?)$/,10)??parse(get('Internet Movie Database'),/^(\d+(?:\.\d+)?)\/10$/,10);
 const rt=parse(get('Rotten Tomatoes'),/^(\d{1,3})%$/,100),mc=parse(get('Metacritic'),/^(\d{1,3})\/100$/,100)??parse(o?.Metascore,/^(\d{1,3})$/,100);
 const t=Number(tmdb);return [{name:'IMDb',badge:'IMDb',kind:'imdb',n:imdb===0?null:imdb,sub:'Зрители',unit:'/10',raw:imdb===0?null:imdb},{name:'Rotten Tomatoes',badge:'RT',kind:'rt',n:rt===null?null:rt/10,sub:'Критики · доля положительных рецензий',unit:'%',raw:rt},{name:'TMDB',badge:'TMDB',kind:'tmdb',n:Number.isFinite(t)&&t>0&&t<=10?t:null,sub:'Зрители',unit:'/10',raw:Number.isFinite(t)&&t>0&&t<=10?t:null},{name:'Metacritic',badge:'MC',kind:'mc',n:mc===null?null:mc/10,sub:'Критики',unit:'/100',raw:mc}];
}
function publicRatings(tmdb,o,message){const rows=ratingSources(tmdb,o),available=rows.filter(r=>r.n!==null),avg=available.length?available.reduce((s,r)=>s+r.n,0)/available.length:null;const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});return `<section class="ratingglass public-ratings combined-rating"><small>Оценка зрителей и критиков</small><div class="ratinghead"><span>${avg===null?'—':fmt(avg)}</span><small>/10</small><em>✦</em></div><div class="ratingtrack static-rating"><div class="ticks">${Array.from({length:21},(_,i)=>`<i class="${avg!==null&&i<=avg*2?'lit':''}" style="--tick:hsl(${240+i*9},100%,65%)"></i>`).join('')}</div>${avg===null?'':`<span class="static-knob" style="left:${avg*10}%"></span>`}</div><details class="rating-breakdown"><summary aria-label="Развернуть оценки по источникам"><span class="rating-badges">${available.map(r=>`<span class="rating-badge ${r.kind}" title="${r.name}">${r.badge}</span>`).join('') || '<span class="muted">Нет оценок</span>'}</span><span class="rating-chevron" aria-hidden="true">⌄</span></summary>${rows.map(r=>`<div class="public-rating-row"><span>${r.name}<small>${r.sub}</small></span><strong>${r.raw===null?'—':fmt(r.raw)+(r.unit==='%'?'%':' '+r.unit)}</strong></div>`).join('')}<small class="muted">Среднее доступных источников, индекс AFTERIMAGE. ${!o?esc(message||''):''}</small></details></section>`}


document.addEventListener('click',e=>{if(e.target.closest('[data-extra="detailoptions"]')){let d=$('#detailoptions');d.hidden=!d.hidden;d.open=!d.hidden}});

function wishLabel(x){let old=data.find(y=>same(x,y));return old?.s===0?'✓ Добавлено в желаемое':old?'Уже в библиотеке':'Добавить в желаемое'}
function toggleWish(x){let old=data.find(y=>same(x,y));if(!old){storeMatch(x,0);return}if(old.s!==0){toast('У произведения уже есть другой статус');return}if(old.r||old.n||old.f||old.p){toast('В желаемом есть личные данные. Измени статус в карточке.');return}data=data.filter(y=>y!==old);save()}
function syncWish(x){document.querySelectorAll('[data-m^="plan:"]').forEach(b=>{if(pair[Number(b.dataset.m.split(':')[1])]&&same(x,pair[Number(b.dataset.m.split(':')[1])])){b.textContent=wishLabel(x);b.setAttribute('aria-pressed',String(data.some(y=>same(x,y)&&y.s===0)))}})}
const matchRatingsCache=new Map();
async function matchRatings(x){let t=Number(x.rate),id=x.imdbId,remote=x.remote||(/^tmdb:\d+$/.test(x.ext||'')?x.ext.split(':')[1]:null);if(!settings.omdb)return {t,o:null};let key=[x.k,remote||id||x.ext,settings.omdb,settings.tmdb].join('|');if(matchRatingsCache.has(key))return matchRatingsCache.get(key);let promise=(async()=>{try{if(!id&&remote&&settings.tmdb){let j=await json('https://api.themoviedb.org/3/'+(x.k===0?'movie':'tv')+'/'+encodeURIComponent(remote)+'?append_to_response=external_ids&api_key='+encodeURIComponent(settings.tmdb));id=j.imdb_id||j.external_ids?.imdb_id;t=Number(j.vote_average)||t}if(!/^tt\d+$/.test(id||''))return {t,o:null};let o=await json('https://www.omdbapi.com/?i='+encodeURIComponent(id)+'&apikey='+encodeURIComponent(settings.omdb));return {t,o:o.Response==='False'?null:o}}catch{return {t,o:null}}})();matchRatingsCache.set(key,promise);let result=await promise;if(!result.o)matchRatingsCache.delete(key);return result}
async function hydrateMatchRating(x,el,full){if(!el||x.k>=2)return;let {t,o}=await matchRatings(x);if(!el.isConnected)return;if(full){el.innerHTML=publicRatings(t,o,settings.omdb?'Дополнительные оценки недоступны':'Подключи OMDb');return}let rows=ratingSources(t,o).filter(r=>r.n!==null);if(rows.length)el.innerHTML='✦ '+(rows.reduce((a,r)=>a+r.n,0)/rows.length).toLocaleString('ru-RU',{maximumFractionDigits:1})+' <small>'+rows.map(r=>r.badge).join(' · ')+'</small>'}

const preparedCache=new Map();
const bounded=(promise,ms,fallback)=>new Promise(resolve=>{let timer=setTimeout(()=>resolve(fallback),ms);Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v)},()=>{clearTimeout(timer);resolve(fallback)})});
function decodeCover(url){if(!url)return Promise.resolve('placeholder.svg');return bounded(new Promise(resolve=>{let im=new Image();im.onload=()=>{if(im.decode)im.decode().catch(()=>{}).then(()=>resolve(url));else resolve(url)};im.onerror=()=>resolve('placeholder.svg');im.src=url}),2500,'placeholder.svg')}
function setPreparedPalette(m,c){for(let side of ['left','right']){m.style.setProperty('--'+side+'1',c[0]);m.style.setProperty('--'+side+'2',c[1])}}
function preparedKey(x){return JSON.stringify([x.k,x.ext||x.remote||x.id||x.t,x.img,settings.tmdb,settings.omdb,settings.rawg])}
async function prepareMedia(x){let key=preparedKey(x),cached=preparedCache.get(key);if(cached&&Date.now()-cached.time<300000)return cached.promise;let promise=(async()=>{let desc=x.desc, facts=[],country='',genre=x.genre||x.author||'',score=Number(x.rate),o=null,source=x.k<2?'TMDB':x.k===3?'RAWG':x.ext?.startsWith('googlebooks:')?'Google Books':'Open Library',image=x.img||x.back,metaScore=null;let remote=x.remote||(/^tmdb:\d+$/.test(x.ext||'')?x.ext.split(':')[1]:null);let jobs=(async()=>{try{if(x.k<2&&remote&&settings.tmdb){let j=await json('https://api.themoviedb.org/3/'+(x.k===0?'movie':'tv')+'/'+encodeURIComponent(remote)+'?language=ru-RU&append_to_response=credits,external_ids&api_key='+encodeURIComponent(settings.tmdb));return {desc:j.overview||desc,country:(j.production_countries||[]).map(a=>countryName(a.iso_3166_1,a.name)).join(', '),genre:(j.genres||[]).map(a=>a.name).join(', ')||genre,score:Number(j.vote_average)||score,facts:[['Режиссёр / создатели',(j.credits?.crew||[]).filter(a=>a.job==='Director').map(a=>a.name).join(', ')||(j.created_by||[]).map(a=>a.name).join(', ')],['В ролях',(j.credits?.cast||[]).slice(0,5).map(a=>a.name).join(', ')],['Длительность',j.runtime?j.runtime+' мин':''],['Сезоны',j.number_of_seasons]]}}if(x.k===3&&x.remote&&settings.rawg){let j=await json('https://api.rawg.io/api/games/'+x.remote+'?key='+encodeURIComponent(settings.rawg));return {desc:j.description_raw||desc,image:image||j.background_image||j.background_image_additional,score:Number(j.rating)*2||score,metaScore:j.metacritic,facts:[['Разработчик',(j.developers||[]).map(a=>a.name).join(', ')],['Платформы',(j.platforms||[]).map(a=>a.platform.name).join(', ')]]}}if(x.k===2&&x.ext?.startsWith('/works/')){let j=await json('https://openlibrary.org'+x.ext+'.json');return {desc:(typeof j.description==='string'?j.description:j.description?.value)||desc,facts:[['Автор',x.author]]}}}catch{}return {}})();let [m,r]=await Promise.all([bounded(jobs,5500,{}),x.k<2?bounded(matchRatings(x),5500,null):null]);({desc=desc,country=country,genre=genre,score=score,facts=facts,image=image,metaScore=metaScore}=m);if(r){score=Number(r.t)||score;o=r.o}let [cover,colors]=await Promise.all([decodeCover(image),paletteCache.has(image)?Promise.resolve(paletteCache.get(image)):bounded(palette(image),3000,['#30303b','#535362'])]);if(cover==='placeholder.svg')colors=['#30303b','#535362'];if(image)paletteCache.set(image,colors);let snapshot=platformScore(x,score,o,metaScore);if(snapshot){rememberPlatform(x,snapshot);if(x.k===3&&snapshot.sources>1)source='RAWG / Metacritic'}let rating=x.k<2?publicRatings(score,o,'Дополнительные оценки недоступны'):externalRating(snapshot?.value??score,source);let body=`<h2>Описание</h2><p>${esc(cleanDesc(desc)||'Описание недоступно')}</p>${[['Страна',country],['Жанры',genre],...facts].filter(([a,b])=>b).map(([a,b])=>`<div class="info-fact"><small>${esc(a)}</small><p>${esc(b)}</p></div>`).join('')}`;return {cover,colors,rating,body,genre,country,desc}})();let record={time:Date.now(),promise,ready:null};preparedCache.set(key,record);promise.then(v=>{record.ready=v},()=>preparedCache.delete(key));if(preparedCache.size>100)preparedCache.delete(preparedCache.keys().next().value);return promise}
// Shared, CSS-only loading animation for dialogs, matches and search.
function loadingDots(compact=false){
 const colors=['#ffd1a4','#ff9b61','#ff719c','#dc8afb','#aa86ff','#827dff','#64a4ff','#56d4ff','#7cf0ed','#9ce0ff','#c2adff','#ffb7d8'];
 return '<span class="dot-loader'+(compact?' compact':'')+'" aria-hidden="true">'+colors.map((c,i)=>{
  const a=i*Math.PI/6-Math.PI/2;
  return '<i style="--dx:'+(50+39*Math.cos(a)).toFixed(2)+'%;--dy:'+(50+39*Math.sin(a)).toFixed(2)+'%;--dot-color:'+c+';--dot-delay:'+((i-12)*.1).toFixed(2)+'s"></i>';
 }).join('')+'</span>';
}
function loadingMessage(message){return '<span class="loading-message">'+loadingDots(true)+'<span>'+esc(message)+'</span></span>'}
function loaderHTML(){return `<div class="loader-center" role="status" aria-live="polite">${loadingDots()}<small>Загружаем информацию</small></div><button class="loader-close plain-close" data-a="close" aria-label="Закрыть">×</button>`}
function detail(x){if(x)openPrepared(x,true)}
async function openPrepared(x,personal,i,online=false,context=null){let m=$('#modal'),token=Symbol(),entry=preparedCache.get(preparedKey(x)),cached=entry?.ready&&Date.now()-entry.time<300000;let started=performance.now();if(!cached){modal(loaderHTML());m.className='matchinfo loading-detail'}else if(!m.open){modal('');m.className='matchinfo loading-detail';m.style.visibility='hidden'}m._loadToken=token;let prepared;try{prepared=await prepareMedia(x)}catch{prepared={cover:'placeholder.svg',colors:['#30303b','#535362'],body:'<h2>Описание</h2><p>Информация недоступна</p>',rating:externalRating(Number(x.rate),'Рейтинг'),genre:x.genre}}if(!cached)await new Promise(r=>setTimeout(r,Math.max(0,220-(performance.now()-started))));if(m._loadToken!==token||!m.open||m.classList.contains('closing')){m.style.visibility='';return}m.style.visibility='';m.currentItem=personal?x:{...x,genre:x.genre||prepared.genre};if(personal){renderPersonal(x,prepared);let poster=m.querySelector('.info-poster');poster.src=prepared.cover;let meta=m.querySelector('#personalMeta');meta.innerHTML=`<h1>${esc(x.t)}</h1><small>${esc(x.y)} · ${formatNames[x.k]}</small><small>${esc(prepared.country||'')}</small><small>${esc(prepared.genre||'')}</small>`}else{modal(`<div class="infosticky"><strong>${context==='mark'?'AFTERMARK.':context==='swipe'?'AFTERSWIPE.':online?'AFTERIMAGE.':'AFTERMATCH.'}</strong><button class="plain-close" data-a="close" aria-label="Закрыть">×</button></div><div class="info-scroll"><div class="infohero"><img class="info-poster" src="${esc(prepared.cover)}" alt="${esc(x.t)}"><div class="info-meta"><h1>${esc(x.t)}</h1><small>${esc(x.y)} · ${formatNames[x.k]}</small><small>${esc(prepared.country||'')}</small><small>${esc(prepared.genre||'')}</small></div></div><section class="info-bubble">${prepared.body}</section>${['swipe','mark'].includes(context)?'':`<button class="primary" id="planinfo" ${online?'data-lib="online-wish"':'data-m="plan:'+i+'"'} aria-pressed="${data.some(y=>same(x,y)&&y.s===0)}">${wishLabel(x)}</button>${seenControl(x)}`}</div>`);m.className='matchinfo prepared-reveal';setPreparedPalette(m,prepared.colors);placeCompactRating(m.querySelector('.infohero'),prepared.rating);fadeScroll();if(!['swipe','mark'].includes(context))updateSeenControls(x)}}

/* Library 0.9.9 */
const libraryState={statuses:new Set(),genres:new Set(),year:[1450,new Date().getFullYear()+5],rating:[0,10],order:'new',panel:'',searchDismissed:false};
let libraryYearBounds=[1450,new Date().getFullYear()+5];
function syncLibraryYearBounds(){const wasDefault=libraryState.year[0]===libraryYearBounds[0]&&libraryState.year[1]===libraryYearBounds[1];const years=data.filter(x=>cat<0||x.k===cat).map(x=>Number(x.y)).filter(y=>Number.isFinite(y)&&y>0);const min=years.length?Math.min(cat===2?1450:1900,...years):cat===2?1450:1900,max=Math.max(new Date().getFullYear()+5,...years);libraryYearBounds=[min,max];if(wasDefault)libraryState.year=[min,max];else{libraryState.year=[Math.max(min,Math.min(max,libraryState.year[0])),Math.max(min,Math.min(max,libraryState.year[1]))]}}
const libraryFilterLabels={status:'Статус',genre:'Жанр',year:'Год',rating:'Рейтинг'};
const librarySliderIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#25252e"/><circle cx="16" cy="12" r="2" fill="#25252e"/><circle cx="11" cy="18" r="2" fill="#25252e"/></svg>';
let globalTimer=0, globalController=null, globalResults=[], globalCandidate=null, libraryRatingsGeneration=0, libraryRatingBusy=false, libraryRatingProgress='';
const libSearchIcon=()=>symbol('search');
const libNormalize=v=>String(v??'').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
const numScore=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=10?Number(v):null;
function platformScore(x,score=x.rate,o=null,metaScore=x.metacritic){
 let values=x.k<2?ratingSources(score,o).map(r=>r.n).filter(n=>n!==null):[numScore(score)];
 metaScore=metaScore??x.metacritic;if(x.k===3&&metaScore!=null&&Number(metaScore)>0&&Number(metaScore)<=100)values.push(Number(metaScore)/10);
 values=values.filter(n=>n!==null);
 return values.length?{value:values.reduce((sum,n)=>sum+n,0)/values.length,sources:values.length,at:Date.now()}:null;
}
function rememberPlatform(x,record){
 if(!record)return;
 let stored=data.find(y=>same(x,y)),prev=stored?.platformRating||x.platformRating;
 // A transient outage must not replace a previously richer rating.
 if(prev&&prev.sources>record.sources&&Date.now()-prev.at<7*86400000)return;
 x.platformRating=record;
 if(stored){stored.platformRating=record;try{save()}catch{}}
}
function libraryScore(x){let v=x.platformRating?.value;return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=10?v:platformScore(x)?.value??null}
function libraryGenres(x){
 const pairs=[filmGenres,tvGenres,bookGenres,gameGenres][x.k]||[];
 let ids=[...(Array.isArray(x.genres)?x.genres:[]),...(Array.isArray(x.subjects)?x.subjects:[])].map(libNormalize);
 let labels=pairs.filter(([name,id])=>ids.includes(libNormalize(id))||ids.includes(libNormalize(name))).map(([name])=>name);
 if(x.genre)for(let name of String(x.genre).split(/[,·|]/).map(s=>s.trim()).filter(Boolean)){
  let mapped=pairs.find(([n,v])=>[libNormalize(n),libNormalize(v)].includes(libNormalize(name)));
  labels.push(mapped?mapped[0]:name);
 }
 return [...new Set(labels)].filter(x=>x.length<70);
}
function libraryGenreOptions(){
 const pairs=cat<0?[...filmGenres,...tvGenres,...bookGenres,...gameGenres]:[filmGenres,tvGenres,bookGenres,gameGenres][cat]||[];
 const names=[...data.filter(x=>cat<0||x.k===cat).flatMap(libraryGenres),...pairs.map(x=>x[0]),...libraryState.genres];
 return [...new Set(names)].sort((a,b)=>a.localeCompare(b,'ru'));
}
function librarySearchMatches(x,query){
 const words=libNormalize(query).split(/\s+/).filter(Boolean);
 const text=libNormalize([x.t,x.originalTitle,x.original_title,x.author].filter(Boolean).join(' '));
 return words.every(w=>text.includes(w));
}
function libraryFilterActive(key){
 const s=libraryState;
 return key==='status'?s.statuses.size>0:key==='genre'?s.genres.size>0:key==='year'?s.year[0]!==libraryYearBounds[0]||s.year[1]!==libraryYearBounds[1]:key==='rating'?s.rating[0]!==0||s.rating[1]!==10:false;
}
function libraryItems(query=q){
 const s=libraryState;
 let l=data.filter(x=>{
  if(cat>=0&&x.k!==cat)return false;
  if(!librarySearchMatches(x,query))return false;
  if(s.statuses.size&&!s.statuses.has(x.s))return false;
  if(s.genres.size&&!libraryGenres(x).some(g=>s.genres.has(g)))return false;
  const year=Number(String(x.y||'').match(/^\d{4}/)?.[0]);
  if(libraryFilterActive('year')&&(!year||year<s.year[0]||year>s.year[1]))return false;
  const score=libraryScore(x);
  if(libraryFilterActive('rating')&&(score===null||score<s.rating[0]||score>s.rating[1]))return false;
  return true;
 }).slice().reverse();
 if(s.order==='rating')l.sort((a,b)=>(libraryScore(b)??-1)-(libraryScore(a)??-1));
 if(s.order==='year')l.sort((a,b)=>(Number(b.y)||0)-(Number(a.y)||0));
 if(s.order==='title')l.sort((a,b)=>a.t.localeCompare(b.t,'ru'));
 return l;
}
function libraryHTML(){
 syncLibraryYearBounds();return `<section class="library-page"><h1>Библиотека</h1>
 <div class="library-categories" aria-label="Категории">${['Всё',...types].map((t,j)=>`<button data-lib="category" data-value="${j-1}" class="${cat===j-1?'selected':''}" aria-pressed="${cat===j-1}"><span>${j===0?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></svg>':glyph(j-1)}</span>${t}</button>`).join('')}</div>
 <div class="library-search-wrap"><div class="library-search-field">${libSearchIcon()}<input type="search" id="library-query" placeholder="Поиск в библиотеке" aria-label="Поиск в библиотеке" autocomplete="off" enterkeyhint="search" value="${esc(q)}"><button data-lib="clear-local" aria-label="Очистить поиск" ${q?'':'hidden'}>×</button></div><div class="library-suggestions glass" id="library-suggestions" hidden></div></div>
 <div class="library-filterbar"><button class="filter-settings" data-lib="panel" data-value="all" aria-label="Все фильтры">${librarySliderIcon}</button>${Object.entries(libraryFilterLabels).map(([key,title])=>`<button data-lib="panel" data-value="${key}">${title}<span aria-hidden="true">⌄</span></button>`).join('')}</div>
 <div id="library-filterpanel" class="library-filterpanel glass" hidden></div><div id="library-rating-note" class="library-rating-note" aria-live="polite"></div><div id="results"></div></section>`
}
function libraryChoice(key,label,value,chosen){return `<button class="library-choice ${chosen?'selected':''}" data-lib="choice" data-kind="${key}" data-value="${esc(value)}" aria-pressed="${chosen}">${esc(label)}${chosen?' <span aria-hidden="true">✓</span>':''}</button>`}
function libraryFilterSection(key){
 let s=libraryState;
 if(key==='status')return `<div class="lib-filter-body"><div class="library-choices">${libraryChoice(key,'Все статусы','*',!s.statuses.size)}${states.map((t,i)=>libraryChoice(key,t,i,s.statuses.has(i))).join('')}</div></div>`;
 if(key==='genre')return `<div class="lib-filter-body"><div class="library-choices genre-choices">${libraryChoice(key,'Все жанры','*',!s.genres.size)}${libraryGenreOptions().map(t=>libraryChoice(key,t,t,s.genres.has(t))).join('')}</div></div>`;
 let year=key==='year',bounds=year?libraryYearBounds:[0,10],label=year?'Год выпуска':'Оценки зрителей и критиков';
 return `<div class="lib-filter-body"><small>${label}</small>${rangeHTML('lib-'+key,bounds[0],bounds[1],year?1:.1)}${year?'':'<small class="library-rating-help">Среднее доступных площадок. Без личной оценки.</small>'}<button class="lib-reset-one" data-lib="reset-one" data-value="${key}">Сбросить</button></div>`
}
function renderLibraryFilter(){
 let panel=$('#library-filterpanel');if(!panel)return;
 const key=libraryState.panel,all=key==='all';
 panel.hidden=!key;
 document.querySelectorAll('.library-filterbar button').forEach(b=>{
  const active=b.dataset.value===key, used=b.dataset.value==='all'?Object.keys(libraryFilterLabels).some(libraryFilterActive)||libraryState.order!=='new':libraryFilterActive(b.dataset.value);
  b.classList.toggle('expanded',active);b.classList.toggle('filtered',used);
  b.setAttribute('aria-expanded',String(active));b.setAttribute('aria-controls','library-filterpanel');
 });
 if(!key){panel.innerHTML='';return}
 panel.innerHTML=`<div class="lib-filter-title"><strong>${all?'Фильтры':libraryFilterLabels[key]}</strong><button data-lib="close-panel" aria-label="Закрыть фильтры">×</button></div>${(all?Object.keys(libraryFilterLabels):[key]).map(k=>`<section class="lib-filter-section">${all?'<h3>'+libraryFilterLabels[k]+'</h3>':''}${libraryFilterSection(k)}</section>`).join('')}${all?`<label class="lib-sort">Порядок<select id="library-order"><option value="new">По добавлению</option><option value="rating">По рейтингу площадок</option><option value="year">По году</option><option value="title">По названию</option></select></label><button class="lib-reset-one" data-lib="reset-all">Сбросить всё</button>`:''}<button class="primary lib-apply" data-lib="close-panel">Показать результаты</button>`;
 for(let k of ['year','rating']){
  let lo=$('#lib-'+k+'lo'),hi=$('#lib-'+k+'hi');
  if(lo&&hi){lo.value=libraryState[k][0];hi.value=libraryState[k][1];lo.setAttribute('aria-label',libraryFilterLabels[k]+' от');hi.setAttribute('aria-label',libraryFilterLabels[k]+' до')}
 }
 if($('#library-order'))$('#library-order').value=libraryState.order;
 paintRanges();
}
function libraryResult(x,action,index){
 return `<button class="library-result" data-lib="${action}" data-value="${esc(index)}"><img src="${esc(x.img||x.back||'placeholder.svg')}" alt="" loading="lazy" onerror="this.onerror=null;this.src='placeholder.svg'"><span><strong>${esc(x.t)}</strong><small>${esc([x.y||x.editionYear,formatNames[x.k],x.author].filter(Boolean).join(' · '))}</small></span><i aria-hidden="true">›</i></button>`
}
function refreshLocalSuggestions(){
 let box=$('#library-suggestions');if(!box)return;
 let query=q.trim(),results=libraryItems();
 box.hidden=!query||libraryState.searchDismissed;
 if(!box.hidden)box.innerHTML=results.length?results.slice(0,6).map(x=>libraryResult(x,'local-result',x.id)).join(''):'<p class="library-empty">В библиотеке ничего не найдено</p>';
 const clear=document.querySelector('[data-lib="clear-local"]');if(clear)clear.hidden=!q;
}
function refreshLibraryGrid(){
 if(page!==1||!$('#results'))return;
 const items=libraryItems();
 const grid=$('#results'),signature=JSON.stringify(items.map(x=>[x.id,x.t,x.s,x.r,x.img,x.f]));if(grid._signature!==signature){grid._signature=signature;grid.innerHTML=items.length?cards(items):'<div class="library-empty">'+(!data.length?'Твоя библиотека пока пуста':'Ничего не найдено')+'</div>'}
 const note=$('#library-rating-note');if(note)note.textContent=libraryRatingBusy?libraryRatingProgress:((libraryFilterActive('rating')||libraryState.order==='rating')?'Оценки доступных площадок. Без оценки — после остальных или скрыты фильтром.':'');
 refreshLocalSuggestions();
}
function resetLibraryFilters(){libraryState.statuses.clear();libraryState.genres.clear();libraryState.year=[...libraryYearBounds];libraryState.rating=[0,10];libraryState.order='new'}
async function refreshLibraryRatings(){
 if(libraryRatingBusy||!settings.omdb)return;
 let candidates=data.filter(x=>x.k<2&&(cat<0||x.k===cat)&&(x.remote||x.imdbId||/^tmdb:\d+$/.test(x.ext||''))&&(!x.platformRating||Date.now()-x.platformRating.at>86400000||(x.platformRating.sources<2&&!x.platformRating.checked)));
 if(!candidates.length)return;
 const run=++libraryRatingsGeneration;libraryRatingBusy=true;let done=0;
 libraryRatingProgress='Уточняем оценки площадок…';refreshLibraryGrid();
 // Only three requests in parallel; the query remains immediately responsive.
 for(let i=0;i<candidates.length;i+=3){
  if(page!==1||run!==libraryRatingsGeneration)break;
  await Promise.all(candidates.slice(i,i+3).map(async x=>{try{let r=await matchRatings(x);let rec=platformScore(x,r.t,r.o);if(rec){rec.checked=true;rememberPlatform(x,rec)}}catch{}finally{done++}}));
  libraryRatingProgress='Уточняем оценки · '+done+' / '+candidates.length;
  if(page===1&&run===libraryRatingsGeneration)refreshLibraryGrid();
 }
 if(run===libraryRatingsGeneration){libraryRatingBusy=false;refreshLibraryGrid()}
}
function libraryHeader(){
 const header=document.querySelector('main>header'),addButton=$('#add');if(!header||!addButton)return;
 clearTimeout(globalTimer);globalController?.abort();globalController=null;globalResults=[];
 header.classList.remove('global-search-open');header.classList.toggle('library-header',page!==0);header.querySelector('.global-search-ui')?.remove();
 header.querySelector('.hubgear')?.remove();if(page===4)addButton.insertAdjacentHTML('beforebegin','<button class="circle hubgear" data-extra="settings" aria-label="Настройки">'+gear()+'</button>');
 addButton.style.display=page&&page!==5?'':'none';
 addButton.innerHTML=libSearchIcon();addButton.setAttribute('aria-label','Поиск в интернете');
 addButton.classList.add('global-launch');addButton.onclick=openGlobalSearch;
 if(page!==1){libraryState.panel='';libraryRatingsGeneration++;libraryRatingBusy=false}
 if(!page||page===5)return;
 header.insertAdjacentHTML('beforeend',`<div class="global-search-ui"><input id="global-query" type="search" placeholder="Поиск в интернете" aria-label="Поиск в интернете" autocomplete="off" enterkeyhint="search" disabled><button data-lib="close-global" aria-label="Закрыть поиск" disabled>×</button><div class="global-suggestions glass" id="global-suggestions" hidden></div></div>`);
}
function openGlobalSearch(){
 const header=document.querySelector('main>header'),input=$('#global-query');
 if(!input)return;
 if(page===1){libraryState.searchDismissed=true;refreshLocalSuggestions();libraryState.panel='';renderLibraryFilter()}
 header.classList.add('global-search-open');input.disabled=false;header.querySelector('[data-lib="close-global"]').disabled=false;
 // Force the synchronous style change before requesting the iOS keyboard.
 input.getBoundingClientRect();input.focus({preventScroll:true});renderGlobalPanel('Введите название');
}
function closeGlobalSearch(){
 clearTimeout(globalTimer);globalController?.abort();globalResults=[];
 const header=document.querySelector('main>header'),input=$('#global-query');
 if(!input)return;
 input.blur();input.value='';if(!page){$('#global-suggestions').hidden=true;return}input.disabled=true;header.classList.remove('global-search-open');header.classList.toggle('library-header',page!==0);header.querySelector('[data-lib="close-global"]').disabled=true;
 $('#global-suggestions').hidden=true;
}
function renderGlobalPanel(message,items=[]){
 const box=$('#global-suggestions');if(!box||!document.querySelector('.global-search-open'))return;
 box.hidden=false;const scroll=box.scrollTop;
 box.innerHTML=(message?`<p class="library-empty">${message.startsWith('Ищем')?loadingMessage(message):esc(message)}</p>`:'')+items.map((x,i)=>libraryResult(x,'global-result',i)).join('')+'<button class="global-manual" data-lib="manual">Добавить вручную</button>';box.scrollTop=scroll;
}
async function globalJSON(url,signal){
 let res=await fetch(url,{signal});if(!res.ok)throw Error('HTTP '+res.status);let body=await res.json();if(body.error)throw Error('Источник недоступен');return body;
}
async function runGlobalSearch(query,controller){
 const signal=controller.signal;
 const k=page===1?cat:-1, typesToSearch=k<0?[0,1,2,3]:[k], limit=k<0?5:12, encoded=encodeURIComponent(query);
 let jobs=[],missing=[];
 for(const type of typesToSearch){
  if(type<2){
   if(!settings.tmdb){missing.push('TMDB');continue}
   jobs.push(globalJSON('https://api.themoviedb.org/3/search/'+(type===0?'movie':'tv')+'?language=ru-RU&include_adult=false&api_key='+encodeURIComponent(settings.tmdb)+'&query='+encoded,signal).then(j=>(j.results||[]).slice(0,limit).map(x=>mapRemote(type,x))))
  }else if(type===2){
   jobs.push(globalJSON('https://openlibrary.org/search.json?limit='+limit+'&fields=key,title,author_name,first_publish_year,cover_i,subject,ratings_average&q='+encoded,signal).then(j=>(j.docs||[]).map(x=>mapRemote(2,x))));
   if(settings.googlebooks)jobs.push(globalJSON('https://www.googleapis.com/books/v1/volumes?maxResults='+limit+'&printType=books&q='+encoded+'&key='+encodeURIComponent(settings.googlebooks),signal).then(j=>(j.items||[]).map(mapGoogleBook)))
  }else{
   if(!settings.rawg){missing.push('RAWG');continue}
   jobs.push(globalJSON('https://api.rawg.io/api/games?page_size='+limit+'&key='+encodeURIComponent(settings.rawg)+'&search='+encoded,signal).then(j=>(j.results||[]).map(x=>mapRemote(3,x))))
  }
 }
 if(!jobs.length){if(!signal.aborted)renderGlobalPanel('Подключите '+[...new Set(missing)].join(', ')+' в настройках');return}
 let timeout=setTimeout(()=>controller.abort(),8000),pending=jobs.length,failed=0;
 const stillCurrent=()=>globalController===controller&&$('#global-query')?.value.trim()===query&&!!document.querySelector('.global-search-open');
 await Promise.all(jobs.map(async job=>{
  try{const row=await job;if(stillCurrent())for(const x of row){if(x?.t&&!globalResults.some(y=>same(y,x)))globalResults.push(x)}}
  catch{failed++}
  finally{
   pending--;
   if(stillCurrent())renderGlobalPanel(globalResults.length?(pending?'Ищем в других каталогах…':failed?'Часть источников недоступна':''):pending?'Ищем…':failed?'Источники временно недоступны':'Ничего не найдено',globalResults.slice(0,24))
  }
 }));
 clearTimeout(timeout);
}
function scheduleGlobalSearch(){
 clearTimeout(globalTimer);globalController?.abort();globalResults=[];
 let input=$('#global-query'),query=input?.value.trim()||'';
 if(!query&&!page){$('#global-suggestions').hidden=true;return}if(!query){renderGlobalPanel('Введите название');return}
 renderGlobalPanel('Ищем…');let controller=new AbortController();globalController=controller;
 globalTimer=setTimeout(()=>runGlobalSearch(query,controller).catch(()=>{if(globalController===controller&&!controller.signal.aborted)renderGlobalPanel('Поиск временно недоступен')}),320);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-lib]');if(!b){
  if(page===1&&!e.target.closest('.library-search-wrap')){libraryState.searchDismissed=true;refreshLocalSuggestions()}
  return
 }
 const a=b.dataset.lib,v=b.dataset.value,s=libraryState;
 if(a==='category'){
  cat=Number(v);libraryRatingsGeneration++;libraryRatingBusy=false;s.genres.clear();s.panel='';s.searchDismissed=true;
  const open=document.querySelector('.global-search-open'),query=$('#global-query')?.value||'';
  render();if(open){openGlobalSearch();$('#global-query').value=query;scheduleGlobalSearch()}if(libraryFilterActive('rating')||s.order==='rating')refreshLibraryRatings()
 }else if(a==='panel'){
  s.panel=s.panel===v?'':v;s.searchDismissed=true;refreshLocalSuggestions();renderLibraryFilter();
  if(s.panel==='rating'||s.panel==='all')refreshLibraryRatings()
 }else if(a==='choice'){
  let set=b.dataset.kind==='status'?s.statuses:s.genres,key=b.dataset.kind==='status'?Number(v):v;
  if(v==='*')set.clear();else if(set.has(key))set.delete(key);else set.add(key);
  renderLibraryFilter();refreshLibraryGrid()
 }else if(a==='close-panel'){s.panel='';renderLibraryFilter()}
 else if(a==='reset-one'){s[v]=v==='year'?[...libraryYearBounds]:[0,10];renderLibraryFilter();refreshLibraryGrid()}
 else if(a==='reset-all'){resetLibraryFilters();renderLibraryFilter();refreshLibraryGrid()}
 else if(a==='clear-local'){q='';$('#library-query').value='';s.searchDismissed=false;refreshLibraryGrid();$('#library-query').focus()}
 else if(a==='local-result'){s.searchDismissed=true;$('#library-query')?.blur();refreshLocalSuggestions();detail(data.find(x=>x.id===v))}
 else if(a==='close-global')closeGlobalSearch()
 else if(a==='manual'){closeGlobalSearch();add();if(cat>=0)$('#kind').value=cat}
 else if(a==='global-result'){
  let x=globalResults[Number(v)];if(!x)return;closeGlobalSearch();let saved=data.find(y=>same(x,y));
  if(saved)detail(saved);else{globalCandidate=x;openPrepared(x,false,null,true)}
 }else if(a==='online-wish'&&globalCandidate){
  toggleWish(globalCandidate);b.textContent=wishLabel(globalCandidate);b.setAttribute('aria-pressed',String(data.some(x=>same(x,globalCandidate)&&x.s===0)));refreshLibraryGrid()
 }
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='library-query'){q=t.value;libraryState.searchDismissed=false;refreshLibraryGrid()}
 if(t.id==='global-query'&&!e.isComposing)scheduleGlobalSearch()
 if(/^lib-(year|rating)(lo|hi)$/.test(t.id)){
  let key=t.id.split('-')[1].replace(/lo$|hi$/,'');libraryState[key]=[Number($('#lib-'+key+'lo').value),Number($('#lib-'+key+'hi').value)];
  document.querySelectorAll('.library-filterbar button').forEach(b=>b.classList.toggle('filtered',b.dataset.value==='all'?Object.keys(libraryFilterLabels).some(libraryFilterActive)||libraryState.order!=='new':libraryFilterActive(b.dataset.value)));
  refreshLibraryGrid();
 }
});
document.addEventListener('compositionend',e=>{if(e.target.id==='global-query')scheduleGlobalSearch()});
document.addEventListener('focusin',e=>{if(e.target.id==='library-query'){libraryState.searchDismissed=false;refreshLocalSuggestions()}});
document.addEventListener('change',e=>{if(e.target.id==='library-order'){libraryState.order=e.target.value;refreshLibraryGrid();if(libraryState.order==='rating')refreshLibraryRatings()}});
document.addEventListener('keydown',e=>{
 if(e.target.id==='library-query'&&(e.key==='Escape'||e.key==='Enter')){e.preventDefault();libraryState.searchDismissed=true;e.target.blur();refreshLocalSuggestions()}
 if(e.target.id==='global-query'&&e.key==='Escape')closeGlobalSearch();
 if(e.target.id==='global-query'&&e.key==='Enter'){e.preventDefault();e.target.blur()}
});

let profileTab=0,topKind=-1;
function seenControl(x){const done=libraryEntry(x)?.s===2,label=seenLabels[x.k]||'Уже завершено';return `<button type="button" id="seenNow" aria-pressed="${done}">${done?'✓ ':''}${label}</button>`}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');
 if(!page&&!e.target.closest('.homefind')&&$('.homefind'))$('#global-suggestions').hidden=true;
 if(!b)return;
 if(b.dataset.pt!=null||b.dataset.tk!=null){
 if(b.dataset.pt!=null)profileTab=+b.dataset.pt;else topKind=+b.dataset.tk;
 render();return}
 if(b.id==='seenNow'){
 const m=$('#modal'),x=m.currentItem;if(!x)return;
 const wasDone=libraryEntry(x)?.s===2,personal=!!$('#st');
 try{
  const entry=wasDone?unmarkCompleted(x):markCompleted(x);
  if(personal&&entry){
   m.currentItem=entry;$('#st').value=String(entry.s);$('#progress').value=entry.p||0;$('#progresslabel').hidden=entry.s!==1;
  }else if(personal&&!entry){
   // Newly created item was removed; keep the same film in a normal information dialog.
   globalCandidate=x;openPrepared(x,false,null,true);
  }
  updateSeenControls(x);
  if(!matchActive)render();
  toast(wasDone?'Отметка отменена':'Добавлено в завершённое');
 }catch{toast('Не удалось сохранить изменение')}
 }
});
document.addEventListener('focusin',e=>{if(!page&&e.target.id==='global-query'&&e.target.value)scheduleGlobalSearch()});
const ink=['#ff885a','#b79aff','#68dbff','#ff79ae'];
const avg=l=>{let a=l.filter(x=>+x.r>0);return a.length?(a.reduce((n,x)=>n+Number(x.r),0)/a.length).toFixed(1):'—'};
function profileHTML(){
 let p=settings.profile||{},done=data.filter(x=>x.s===2),films=done.filter(x=>!x.k).reverse(),recent=films.filter(x=>x.finishedAt).sort((a,b)=>b.finishedAt-a.finishedAt);
 let l=data.filter(x=>topKind<0||x.k===topKind),rated=l.filter(x=>x.r).sort((a,b)=>b.r-a.r);
 return `<section class="hub"><div class="identity"><button class="avatar" data-extra="editprofile" aria-label="Редактировать профиль">${p.photo?`<img src="${esc(p.photo)}" alt="">`:symbol('user')}</button><div class="ach-identity-copy"><div class="ach-name"><h1>${esc(p.name||'Мой профиль')}</h1><span data-ach-host>${window.Achievements?.pins()||''}</span></div>${p.handle?`<div class="ach-nickname"><small>@${esc(p.handle)}</small></div>`:''}${[p.status,p.bio].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('')}</div></div>
 <div class="counts">${types.map((t,i)=>`<div><b style="color:${ink[i]}">${done.filter(x=>x.k===i).length}</b>${t}</div>`).join('')}</div>
 <button class="editme" data-extra="editprofile">Редактировать профиль</button>
 <div class="subnav">${['Обзор','Топы','Статистика','Награды'].map((t,i)=>`<button data-pt="${i}" aria-pressed="${profileTab===i}">${t}</button>`).join('')}</div>
 ${profileTab===0?favoritesRow(p.films||[])+`<h2>${recent.length?'Недавно просмотрено':'Просмотрено · по добавлению'}</h2>`+cards((recent.length?recent:films).slice(0,3)):profileTab===1?`<div class="subnav kinds">${['Всё',...types].map((t,i)=>`<button data-tk="${i-1}" aria-pressed="${topKind===i-1}">${t}</button>`).join('')}</div>${rated.map((x,i)=>`<button class="rank" data-a="open:${esc(x.id)}"><small>${i+1}</small>${cover(x)}<span>${esc(x.t)}</span><b>★ ${x.r}</b></button>`).join('')||'<p>Пока нет оценок</p>'}<h2>Любимое</h2>${cards(l.filter(x=>x.f))}`:profileTab===2?statsPanel(done):(window.Achievements?.panelHTML()||'')}</section>`
}
function statsPanel(done){
 return `<h2>Твоя культурная аура</h2><details class="veil"><summary><div class="silk">${[0,1,2].map(()=>'<canvas width="840" height="510"></canvas>').join('')}</div><strong id="mood"></strong></summary><p id="why"></p></details>
 <div class="totals">Завершено <b>${done.length}</b> · Моя средняя оценка <b>${avg(data)}</b></div>
 ${types.map((t,i)=>{let l=data.filter(x=>x.k===i),n=states.map((_,j)=>l.filter(x=>x.s===j).length),a=genreWeights(l.filter(x=>x.s===2));
 return `<article class="breakdown" style="--ink:${ink[i]}"><div>${glyph(i)}<strong>${t}</strong><b>★ ${avg(l)}</b></div><p>${['Просмотрено','Просмотрено','Прочитано','Пройдено'][i]} ${n[2]} из ${l.length}</p><div class="meter"><i style="width:${100*n[2]/(l.length||1)}%"></i></div><small>В процессе ${n[1]} · В планах ${n[0]}${n[3]?' · Отложено '+n[3]:''}${n[4]?' · Брошено '+n[4]:''}</small>${a.length?`<p>${esc(a.slice(0,3).map(v=>v[0]).join(' · '))}</p>`:''}</article>`}).join('')}`
}
function genreWeights(l){
 let m=new Map();for(let x of l){let g=[...new Set(libraryGenres(x).map(v=>v.toLowerCase()))];for(let t of g)m.set(t,(m.get(t)||0)+1/g.length)}
 return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}
function hue(t){
 let i=[/фантаст|sci-fi/,/ужас|horror/,/драм|drama/,/мелодрам|роман|romance/,/комед|comedy/,/триллер|thriller/,/фэнтез|fantasy/,/детектив|mystery/].findIndex(r=>r.test(t.replace('мелодрам','роман')));
 return [222,355,268,329,52,22,178,150][i]??[...t].reduce((n,c)=>(n*31+c.charCodeAt(0))%360,0)
}
function paintAura(){
 let layers=document.querySelectorAll('.silk canvas');if(!layers.length)return;layers[0].parentElement.animate?.([{opacity:0},{opacity:1}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:450});
 let l=data.filter(x=>x.s===2),g=genreWeights(l).slice(0,3),recent=l.filter(x=>x.finishedAt).sort((a,b)=>b.finishedAt-a.finishedAt).slice(0,5),r=genreWeights(recent);
 let shares=types.map((_,i)=>l.filter(x=>x.k===i).length/(l.length||1)),main=shares.indexOf(Math.max(...shares)),h=g.map(v=>hue(v[0])),base=h[0]??[22,263,193,330][main];
 let palette=[base,h[1]??base+32,h[2]??base-32],accent=r.length?hue(r[0][0]):palette[2];
 $('#mood').textContent=l.length?['Свет','Ритм','Нити','Импульс'][main]+' · '+(g[0]?.[0]||types[main]):'Первые оттенки';
 $('#why').textContent=l.length?'Форма — '+types[main].toLowerCase()+'. '+(g.length?'Цвет — '+g.map(v=>v[0]).join(', ')+'. ':'Палитра по категории. ')+(r.length?'Блики — '+r[0][0]+'. ':'')+'В основе '+l.length+' завершённых произведений.':'Отметь первое завершённое произведение, чтобы задать цвет и форму.';
 layers.forEach((canvas,j)=>{
 let c=canvas.getContext('2d'),a=palette[j],phase=j*2.15+base*.012;
 c.globalCompositeOperation='lighter';
 for(let i=0;i<94;i++){
 let u=i/93-.5,edge=i%23===0;
 c.beginPath();
 for(let x=-10;x<860;x+=5){
 let t=x/840,y=252+Math.sin(5*t+phase+u*2)*123+Math.cos(10*t+phase)*44+u*(118+shares[0]*137)*Math.sin(6*t+phase)+shares[1]*46*Math.sin(24*t+u*6)+shares[3]*74*Math.tanh(5*Math.sin(11*t+phase));
 c.lineTo(x,y)}
 let grad=c.createLinearGradient(0,0,840,0);
 for(let [pos,col] of [[0,a],[.37,edge?accent:a],[.68,edge?accent:palette[(j+1)%3]],[1,a]])grad.addColorStop(pos,`hsla(${col},98%,${edge?79:55}%,${edge?.5:.086})`);
 c.strokeStyle=grad;c.lineWidth=edge?1.7:3.5-shares[2]*2.3;c.stroke();
 if(i%5===0){c.lineWidth=65;c.globalAlpha=.12;c.stroke();c.globalAlpha=1}
 }
 })
}

render();

async function validMatchCovers(items,limit=30){let out=[];for(let i=0;i<items.length&&out.length<limit;){let size=Math.min(10,limit-out.length);let batch=await Promise.all(items.slice(i,i+size).map(x=>new Promise(resolve=>{if(!x.img){resolve(null);return}let im=new Image(),timer=setTimeout(()=>resolve(null),4500);im.onload=()=>{clearTimeout(timer);resolve(im.naturalWidth>10&&im.naturalHeight>10?x:null)};im.onerror=()=>{if(x.fallbackImg&&im.src!==x.fallbackImg){im.src=x.fallbackImg;x.img=x.fallbackImg;return}clearTimeout(timer);resolve(null)};im.src=x.img})));out.push(...batch.filter(Boolean));i+=size}return out}

document.addEventListener('keydown',e=>{
 if(e.target.id==='title'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();search()}
});
document.addEventListener('input',e=>{
 if(e.target.matches('#title,#kind')){
  const results=$('#found');
  if(results){results._token=null;results.textContent=''}
 }
});

/* Safe updates: change the document URL, never remove personal data. */
function refreshAfterimage(){
 const url=new URL(location.href);
 url.searchParams.set('refresh',Date.now().toString(36));
 location.replace(url.href);
}
(function(){
 if(!('serviceWorker' in navigator)||location.protocol!=='https:')return;
 let registration=null,lastCheck=0,hadController=!!navigator.serviceWorker.controller;
 function checkUpdate(){
  if(!registration||!navigator.onLine||Date.now()-lastCheck<30000)return;
  lastCheck=Date.now();registration.update().catch(()=>{});
 }
 function notifyUpdate(){
  if(document.getElementById('update-ready'))return;
  const b=document.createElement('button');b.id='update-ready';b.className='update-ready';b.type='button';
  b.textContent='Доступно обновление · обновить';
  b.onclick=refreshAfterimage;document.body.appendChild(b);
 }
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)notifyUpdate();hadController=true});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{registration=r;checkUpdate()}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});
 window.addEventListener('pageshow',checkUpdate);
 window.addEventListener('online',checkUpdate);
})();

document.addEventListener('change',e=>{
 if(e.target.name!=='match-count')return;
 const n=Number(e.target.value),btn=document.querySelector('[data-m="start"]');
 if(btn&&[10,15,25,30].includes(n))btn.textContent='Начать подборку · до '+n;
});

function aboutAfterimage(){settingsSection('О приложении','<p>AFTERIMAGE · 1.0.0 BETA 3</p><button class="primary" type="button" data-extra="refresh-app">Проверить обновления</button><button type="button" class="glass line" style="width:100%;margin-top:12px" data-extra="preview-splash">Посмотреть заставку <span>›</span></button>')}

/* Shared range interaction: own ratings and two-thumb filters. Native inputs remain
   focusable for keyboards/assistive technology; pointer drags never start page scroll. */
(()=>{
 let drag=null;
 function getValue(input,x,rect,inset){const lo=+input.min,hi=+input.max,step=+input.step||1;let fraction=Math.max(0,Math.min(1,(x-rect.left-inset)/Math.max(1,rect.width-2*inset)));return Math.max(lo,Math.min(hi,Math.round((lo+(hi-lo)*fraction-lo)/step)*step+lo))}
 function setValue(input,value){if(!input?.isConnected)return;if(String(value)===input.value||+input.value===value)return;input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}))}
 function position(clientX){if(!drag)return;let {owner,input,dual}=drag;if(!owner.isConnected){drag=null;return}const rect=owner.getBoundingClientRect();if(dual&&drag.tie){let [lo,hi]=drag.inputs;const at=getValue(lo,clientX,rect,0);if(at!==+lo.value){input=drag.input=at<+lo.value?lo:hi;drag.tie=false;try{input.focus({preventScroll:true})}catch{}}}
 let v=getValue(input,clientX,rect,dual?0:8);if(dual){let [lo,hi]=drag.inputs;v=input===lo?Math.min(v,+hi.value):Math.max(v,+lo.value)}setValue(input,v)
 }
 document.addEventListener('pointerdown',e=>{
  if(drag||e.isPrimary===false||e.button!==0)return;const t=e.target,dual=t.closest('.dual'),rating=t.closest('#rating,#am-range');if(!dual&&!rating)return;let owner=dual||rating,input=rating,inputs=null,tie=false;if(dual){inputs=[...dual.querySelectorAll('input[type=range]')];if(inputs.length!==2)return;const [lo,hi]=inputs,rect=dual.getBoundingClientRect(),at=getValue(lo,e.clientX,rect,0);tie=+lo.value===+hi.value&&at===+lo.value;input=at<=+lo.value?lo:at>=+hi.value?hi:Math.abs(at-lo.value)<=Math.abs(at-hi.value)?lo:hi;if(tie&&inputs.includes(t))input=t}
  if(!input||input.disabled||input.closest('fieldset:disabled'))return;e.preventDefault();e.stopPropagation();drag={owner,input,inputs,dual:!!dual,id:e.pointerId,tie,original:inputs?inputs.map(i=>+i.value):[+input.value]};try{owner.setPointerCapture(e.pointerId)}catch{}try{input.focus({preventScroll:true})}catch{}position(e.clientX)
 },{capture:true,passive:false});
 document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();position(e.clientX)},{capture:true,passive:false});
 function end(e,cancel){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();if(!cancel)position(e.clientX);const d=drag;drag=null;if(!d)return;try{d.owner.releasePointerCapture(e.pointerId)}catch{}if(cancel){if(d.dual){d.inputs.forEach((v,i)=>setValue(v,d.original[i]))}else setValue(d.input,d.original[0])}if(d.input.isConnected)d.input.dispatchEvent(new Event('change',{bubbles:true}));}
 document.addEventListener('pointerup',e=>end(e,false),{capture:true,passive:false});document.addEventListener('pointercancel',e=>end(e,true),{capture:true,passive:false});
 window.addEventListener('blur',()=>{if(drag){try{drag.owner.releasePointerCapture(drag.id)}catch{}drag=null}});
})();
