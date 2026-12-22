/* AFTERIMAGE 1.0 BETA 3. Client-only gateway. No privileged keys, no open signup.
   Only a verified Auth session + ai_beta_claim_access may load the application. */
(()=>{
'use strict';
const ORIGIN='https://uxlhparwcbhvlqhfhgra.supabase.co';
const KEY='sb_publishable_TPZGa_Es2-n0ma8_U3IPyw_goZ5eoXU';
const HOME='https://evdokimwork.github.io/afterimage/';
const VERSION='1.0.0-beta.3', TOKEN_KEY='ai-beta-session-v1', PREFIX='ai-beta-account-v1:';
const legacyKeys=['af-data','af-settings','af-swipe-dismissed'];
const raw=window.localStorage, q=s=>document.querySelector(s), jsonCopy=v=>JSON.parse(JSON.stringify(v));
let session=null, member=null, ownerId=null, state=null, stateKey='', lastDisk=null;
let refreshTask=null, syncTask=null, timer=0, syncState='wait', syncText='Ожидает синхронизации', started=false, entering=false;
let visibleCheck=0, checkTask=null, mode='signin', emailDraft='', gateMessage='', gateBusy=false;
const validUuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function read(key,fallback){try{let v=raw.getItem(key);return v===null?fallback:JSON.parse(v)}catch{return fallback}}
function write(key,v){raw.setItem(key,JSON.stringify(v))}
function err(message,status=0){return Object.assign(new Error(message),{status})}
function publicError(e){
 if(!e.status||e.name==='AbortError')return 'Не удалось связаться с сервером. Проверь подключение и попробуй снова.';
 if(e.status===401||e.status===400)return 'Не удалось войти. Проверь почту, пароль или срок действия приглашения.';
 if(e.status===429)return 'Слишком много попыток. Попробуй немного позже.';
 if(e.status===403)return 'Доступ к закрытой бете не подтверждён.';
 return 'Не удалось выполнить запрос. Попробуй ещё раз.';
}
async function request(path,{method='GET',body,token,headers={}}={}){
 if(!path.startsWith('/auth/v1/')&&!path.startsWith('/rest/v1/'))throw Error('Unexpected API path');
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),18000);
 try{
  const h={apikey:KEY,Accept:'application/json',...headers};
  if(token)h.Authorization='Bearer '+token;
  if(body!==undefined)h['Content-Type']='application/json';
  const r=await fetch(ORIGIN+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',signal:abort.signal,redirect:'error'});
  const t=await r.text();let result=null;if(t){try{result=JSON.parse(t)}catch{result=null}}
  if(!r.ok)throw err('API request failed',r.status);
  return result;
 }finally{clearTimeout(timeout)}
}
function sessionFrom(v){
 if(!v||typeof v.access_token!=='string'||typeof v.refresh_token!=='string'||!v.access_token||!v.refresh_token)throw err('Invalid session',401);
 return {access_token:v.access_token,refresh_token:v.refresh_token,expires_at:Number(v.expires_at)||Math.floor(Date.now()/1000)+(Number(v.expires_in)||300),user_id:v.user?.id||v.user_id||null};
}
function storeSession(){if(session)write(TOKEN_KEY,session)}
function clearSession(){session=null;member=null;try{raw.removeItem(TOKEN_KEY)}catch{}}
async function refresh(force=false,oldAccess=null){
 if(!session)throw err('No session',401);
 if(!force&&session.expires_at>Date.now()/1000+60)return session;
 if(refreshTask)return refreshTask;
 const work=async()=>{
  if(!session)throw err('No session',401);
  // A second tab may have rotated the token. Never adopt another account's session.
  const newer=read(TOKEN_KEY,null);
  if(newer?.user_id===session.user_id&&newer.access_token!==session.access_token&&newer.expires_at>Date.now()/1000+60)session=sessionFrom(newer);
  if(session.expires_at>Date.now()/1000+60&&(!force||(oldAccess&&session.access_token!==oldAccess)))return session;
  const before=session;
  const response=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:before.refresh_token}});
  const next=sessionFrom(response);
  if(before.user_id&&next.user_id&&before.user_id!==next.user_id)throw err('Account changed',401);
  next.user_id=next.user_id||before.user_id;session=next;storeSession();return session;
 };
 refreshTask=(navigator.locks?.request?navigator.locks.request('afterimage-session-refresh',work):work()).finally(()=>refreshTask=null);
 return refreshTask;
}
async function authed(path,opts={}){
 await refresh();const used=session.access_token;
 try{return await request(path,{...opts,token:used})}
 catch(e){if(e.status!==401)throw e;await refresh(true,used);return request(path,{...opts,token:session.access_token})}
}
async function rpc(name,body={}){return authed('/rest/v1/rpc/'+name,{method:'POST',body})}
async function validate({persist=true}={}){
 const u=await authed('/auth/v1/user');
 if(!validUuid(u?.id)||!u.email_confirmed_at)throw err('Unverified account',403);
 if(session.user_id&&session.user_id!==u.id)throw err('Account changed',403);
 session.user_id=u.id;
 const requiresPassword=await rpc('ai_beta_password_status');
 if(requiresPassword===true){
  member={id:u.id,email:String(u.email||''),role:'tester',requiresPassword:true};
  return member;
 }
 if(requiresPassword!==false)throw err('Invalid password status',503);
 const access=await rpc('ai_beta_claim_access');
 if(!access?.active||!['owner','tester'].includes(access.role))throw err('No beta membership',403);
 member={id:u.id,email:String(u.email||''),role:access.role};
 if(persist)storeSession();return member;
}
function empty(){return {records:[],settings:{},dismissed:[],queue:[],profileRev:0,seq:0,legacyChoice:null}}
function normalizeItem(x){if(!x||typeof x!=='object'||Array.isArray(x)||typeof x.id!=='string'||!x.id||x.id.length>200)throw Error('Некорректный идентификатор записи');return jsonCopy(x)}
function normalizedItems(list){
 if(!Array.isArray(list))throw Error('Некорректная библиотека');
 const ids=new Set();return list.map(x=>{const y=normalizeItem(x);if(ids.has(y.id))throw Error('В библиотеке есть дубли идентификаторов');ids.add(y.id);return y});
}
const localFields=['tmdb','rawg','omdb','googlebooks','imdbids'];
function localOnly(s){const out={};for(const k of localFields){if(s&&s[k]!==undefined)out[k]=jsonCopy(s[k])}return out}
function profileOnly(s){const p={};for(const k of ['name','handle','status','bio','photo','films'])if(s?.profile?.[k]!==undefined)p[k]=jsonCopy(s.profile[k]);return p}
function cloudProfile(s){
 const preferences={};
 if(s.settings.achievements!==undefined)preferences.achievements=jsonCopy(s.settings.achievements);
 if(s.dismissed.length)preferences.swipeDismissed=jsonCopy(s.dismissed);
 return {profile:profileOnly(s.settings),preferences};
}
function equal(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function commit(next){
 // A single atomic write covers the local data and its outbox. The legacy keys are never touched.
 if(!stateKey||!member||member.id!==ownerId)throw Error('Сначала войди в аккаунт');
 if(raw.getItem(stateKey)!==lastDisk)throw Error('Библиотека изменилась в другом окне. Обнови приложение.');
 const value=JSON.stringify(next);raw.setItem(stateKey,value);lastDisk=value;state=next;
}
function rowOf(rec){return {owner_id:ownerId,entry_id:rec.id,payload:{...rec.payload,__aiOrder:rec.order}}}
function queueChange(next,rec,id){
 const rev=++next.seq;
 next.queue=next.queue.filter(x=>x.id!==id);
 next.queue.push(rec?{id,rev,op:'put',row:rowOf(rec)}:{id,rev,op:'delete'});
}
function replaceItems(next,items){
 const clean=normalizedItems(items),before=new Map(next.records.map(r=>[r.id,r]));
 const ids=new Set(clean.map(x=>x.id));
 const expected=next.records.filter(r=>ids.has(r.id)).map(r=>r.id).concat(clean.filter(x=>!before.has(x.id)).map(x=>x.id));
 const reordered=!equal(expected,clean.map(x=>x.id));
 let largest=next.records.reduce((n,r)=>Math.max(n,Number(r.order)||0),Date.now());
 const nextRecords=clean.map((payload,i)=>{
  const prior=before.get(payload.id);
  const rec={id:payload.id,payload,order:prior&&!reordered?prior.order:++largest};
  if(!prior||!equal(prior.payload,payload)||prior.order!==rec.order)queueChange(next,rec,rec.id);
  before.delete(rec.id);return rec;
 });
 for(const id of before.keys())queueChange(next,null,id);
 next.records=nextRecords;
}
function storageGet(key){
 if(!state)throw Error('Account storage is locked');
 if(key==='af-data')return JSON.stringify(state.records.map(r=>r.payload));
 if(key==='af-settings')return JSON.stringify(state.settings);
 if(key==='af-swipe-dismissed')return JSON.stringify(state.dismissed);
 return null;
}
function storageSet(key,value){
 if(!state||!member)throw Error('Account storage is locked');
 const next=jsonCopy(state),decoded=JSON.parse(value),before=cloudProfile(next);
 if(key==='af-data')replaceItems(next,decoded);
 else if(key==='af-settings'){if(!decoded||Array.isArray(decoded)||typeof decoded!=='object')throw Error('Invalid settings');next.settings=decoded}
 else if(key==='af-swipe-dismissed'){if(!Array.isArray(decoded))throw Error('Invalid exclusions');next.dismissed=decoded}
 else throw Error('Unsupported storage key');
 if(!equal(before,cloudProfile(next)))next.profileRev=++next.seq;
 if(equal(next,state))return;
 try{commit(next)}catch(e){setStatus('error','Не удалось сохранить на устройстве. Проверь память или обнови страницу.');if(started&&typeof window.toast==='function')window.toast('Не удалось сохранить. Обнови приложение.');throw e}
 schedule();
}
const storage={getItem:storageGet,setItem:storageSet,removeItem:key=>storageSet(key,key==='af-settings'?'{}':'[]')};
function setStatus(kind,text){syncState=kind;syncText=text;const el=q('#ai-sync-line');if(el){el.dataset.state=kind;const v=el.querySelector('span:last-child');if(v)v.textContent=text}}
function pending(){return Boolean(state&&(state.queue.length||state.profileRev))}
function schedule(delay=950){if(!started||!pending())return;clearTimeout(timer);setStatus('wait','Изменения сохранены на устройстве');timer=setTimeout(()=>{flush().catch(()=>{})},delay)}
async function flush(){
 if(syncTask)return syncTask;
 if(!pending()){setStatus('ok','Синхронизировано');return true}
 const run=async()=>{
  if(raw.getItem(stateKey)!==lastDisk)throw Error('Local account changed in another window');
  setStatus('wait','Синхронизируем…');
  // Verify membership before every batch of writes, including deletions.
  const a=await rpc('ai_beta_claim_access');if(!a?.active)throw err('Membership revoked',403);
  const jobs=jsonCopy(state.queue),profileRev=state.profileRev,profile=cloudProfile(state);
  const puts=jobs.filter(j=>j.op==='put');
  for(let i=0;i<puts.length;i+=40){
   await authed('/rest/v1/ai_library?on_conflict=owner_id%2Centry_id',{method:'POST',body:puts.slice(i,i+40).map(j=>j.row),headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
  }
  for(const j of jobs.filter(j=>j.op==='delete')){
   const p=new URLSearchParams({owner_id:'eq.'+ownerId,entry_id:'eq.'+j.id});
   await authed('/rest/v1/ai_library?'+p,{method:'DELETE',headers:{Prefer:'return=minimal'}});
  }
  if(profileRev){
   await authed('/rest/v1/ai_profile?on_conflict=owner_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{owner_id:ownerId,...profile}});
  }
  const check=await rpc('ai_beta_claim_access');if(!check?.active)throw err('Membership revoked',403);
  const next=jsonCopy(state),finished=new Map(jobs.map(x=>[x.id,x.rev]));
  next.queue=next.queue.filter(j=>finished.get(j.id)!==j.rev);
  if(next.profileRev===profileRev)next.profileRev=0;
  commit(next);
  setStatus(pending()?'wait':'ok',pending()?'Остались изменения':'Синхронизировано');
  return !pending();
 };
 syncTask=run().catch(async e=>{
  setStatus('error','Облако недоступно. Изменения сохранены на устройстве.');
  if(started&&typeof window.toast==='function')window.toast('Не удалось синхронизировать. Локальная копия сохранена.');
  if(e.status===403||e.status===401){
   // A bad row or stale token must not cause a false revocation. Check membership anew.
   try{const a=await rpc('ai_beta_claim_access');if(!a?.active)lockAndReload()}catch(x){if(x.status===401||x.status===403)lockAndReload()}
  }
  return false;
 }).finally(()=>{syncTask=null;if(pending()&&started&&syncState!=='error')schedule(300)});
 return syncTask;
}
function lockAndReload(){
 document.documentElement.classList.add('beta-locked');q('#beta-gate').innerHTML='<div class="beta-shell"><p class="beta-initial">Вход в аккаунт…</p></div>';
 started=false;clearTimeout(timer);clearSession();location.reload();
}
async function loadCloud(){
 let rows=[],offset=0;
 for(;;){
  const p=new URLSearchParams({select:'entry_id,payload,updated_at',owner_id:'eq.'+ownerId,order:'entry_id.asc',limit:'200',offset:String(offset)});
  const batch=await authed('/rest/v1/ai_library?'+p);
  if(!Array.isArray(batch))throw Error('Invalid library response');
  rows.push(...batch);if(batch.length<200)break;offset+=batch.length;if(offset>100000)throw Error('Too many entries');
 }
 const p=new URLSearchParams({select:'profile,preferences',owner_id:'eq.'+ownerId,limit:'1'});
 const profiles=await authed('/rest/v1/ai_profile?'+p);
 if(!Array.isArray(profiles))throw Error('Invalid profile response');
 const remote=rows.map(r=>{
  if(!r.payload||typeof r.payload!=='object'||r.payload.id!==r.entry_id)throw Error('Invalid entry');
  const payload=jsonCopy(r.payload),order=Number(payload.__aiOrder)||Date.parse(r.updated_at)||0;delete payload.__aiOrder;
  return {id:r.entry_id,payload:normalizeItem(payload),order};
 });
 const old=state, map=new Map(remote.map(r=>[r.id,r]));
 // Reload only remote records, overlay every local unsent operation. Never drop the outbox.
 for(const job of old.queue){
  if(job.op==='delete')map.delete(job.id);
  else{const payload=jsonCopy(job.row.payload),order=Number(payload.__aiOrder)||Date.now();delete payload.__aiOrder;map.set(job.id,{id:job.id,payload,order})}
 }
 const next=jsonCopy(old);
 next.records=[...map.values()].sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
 if(!old.profileRev){
  const c=profiles[0]||{},p=c.preferences||{},s=localOnly(old.settings);
  if(c.profile)s.profile=jsonCopy(c.profile);
  if(p.achievements)s.achievements=jsonCopy(p.achievements);
  next.settings=s;next.dismissed=Array.isArray(p.swipeDismissed)?jsonCopy(p.swipeDismissed):[];
 }
 commit(next);
 return {remoteCount:rows.length,remoteProfile:!!profiles.length};
}
function readLegacy(){
 return {items:read('af-data',[]),settings:read('af-settings',{}),dismissed:read('af-swipe-dismissed',[])};
}
function hasLegacy(l){return Array.isArray(l.items)&&l.items.length>0||!!l.settings?.profile||!!l.settings?.achievements}
function downloadLegacy(){
 const l=readLegacy(),safe={version:'0.10.12',data:l.items,profile:profileOnly(l.settings),achievements:l.settings?.achievements||{},swipeDismissed:l.dismissed};
 const url=URL.createObjectURL(new Blob([JSON.stringify(safe,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='AFTERIMAGE-local-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function downloadAccount(){
 const safe={version:VERSION,data:state.records.map(r=>r.payload),...cloudProfile(state)};
 const url=URL.createObjectURL(new Blob([JSON.stringify(safe,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='AFTERIMAGE-account-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
async function enter(){
 if(entering||started)return;
 entering=true;mode='loading';renderGate();
 try{
  await validate();
  if(member.requiresPassword){
   mode='firstpass';gateMessage='';emailDraft=member.email;renderGate();return;
  }
  ownerId=member.id;stateKey=PREFIX+ownerId;lastDisk=raw.getItem(stateKey);
  state=lastDisk?JSON.parse(lastDisk):empty();
  if(!Array.isArray(state.records)||!Array.isArray(state.queue)||!state.settings||!Array.isArray(state.dismissed))throw Error('Invalid local account cache');
  const cloud=await loadCloud();
  if(member.role==='owner'&&!state.legacyChoice&&hasLegacy(readLegacy())&&!state.records.length&&!state.profileRev){
   mode='migrate';renderGate();return;
  }
  if(member.role==='owner'&&!state.legacyChoice){const next=jsonCopy(state);next.legacyChoice='keep';commit(next)}
  await launch();
 }catch(e){if(e.status===401||e.status===403){clearSession();mode='signin';gateMessage=e.status===403?'Этот аккаунт не допущен к закрытой бете.':'Войди в аккаунт снова.'}
 else{mode='signin';gateMessage='Не удалось подключиться к библиотеке. Твои данные не изменены. Попробуй снова.'}renderGate()}
 finally{entering=false}
}
async function chooseMigration(importData){
 if(entering||mode!=='migrate')return;
 entering=true;gateBusy=true;gateMessage='';renderGate();
 try{
  const l=readLegacy(),next=jsonCopy(state);
  if(importData){
   if(member.role!=='owner'||next.records.length||next.profileRev)throw Error('Облако уже содержит данные');
   replaceItems(next,l.items);next.settings={...next.settings,...localOnly(l.settings),profile:{...profileOnly(next.settings),...profileOnly(l.settings)}};
   if(l.settings?.achievements)next.settings.achievements=jsonCopy(l.settings.achievements);
   next.dismissed=Array.isArray(l.dismissed)?jsonCopy(l.dismissed):[];
   next.profileRev=++next.seq;next.legacyChoice='imported';
  }else{next.settings={...localOnly(l.settings),...next.settings};next.legacyChoice='skip'}
  commit(next);
  // The old local data remains untouched, even if the network is interrupted.
  await launch();
 }catch(e){mode='migrate';gateMessage='Не удалось перенести библиотеку. Исходные данные не изменены. Скачай резервную копию или повтори попытку.';renderGate()}
 finally{entering=false;gateBusy=false}
}
async function launch(){
 if(started)return;
 started=true;clearTimeout(timer);
 try{
  for(const name of ['achievements.js','app.js','effects.js','swipe.js','mark.js','social.js','tour.js']){
   await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=name+'?v='+VERSION;s.async=false;s.onload=resolve;s.onerror=()=>reject(Error('App resource unavailable'));document.body.append(s)});
  }
  document.documentElement.classList.remove('beta-locked');q('#beta-gate').hidden=true;
  if(typeof window.render==='function')window.render();window.dispatchEvent(new Event('resize'));
  visibleCheck=Date.now();setStatus(pending()?'wait':'ok',pending()?'Изменения сохранены на устройстве':'Синхронизировано');
  if(pending())schedule(100);window.AfterimageTour?.maybeStart();
 }catch(e){started=false;mode='restart';gateMessage='Не удалось загрузить приложение. Библиотека сохранена. Обнови страницу.';renderGate()}
}
const lockIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
function renderGate(){
 const gate=q('#beta-gate');gate.hidden=false;
 const footer='<p class="beta-footer"><span class="beta-lock">'+lockIcon+' Только по приглашению</span><br>VERSION 1.0 · CLOSED BETA</p>';
 // All returned emails, names and error values are set via textContent or value below, not interpolated into markup.
 let content='';
 if(mode==='loading')content='<div class="beta-intro"><h1>Твой мир.</h1><p>Проверяем доступ и подключаем библиотеку.</p></div><div class="beta-initial" role="status">Подключаемся…</div>';
 else if(mode==='migrate')content='<div class="beta-intro"><h1>Твоя история<br>остаётся с тобой.</h1><p>Найдена библиотека предыдущей версии на этом устройстве.</p></div><div class="beta-card"><div class="beta-counts"><div><b id="beta-found-count">0</b><small>Произведений</small></div><div><b id="beta-found-rated">0</b><small>Личных оценок</small></div></div><p>Профиль, любимые фильмы, оценки, статусы и достижения переедут в твой аккаунт. Исходная копия останется на телефоне.</p></div><button type="button" class="beta-action" data-beta="import">Перенести библиотеку</button><button type="button" class="beta-secondary" data-beta="backup">Скачать резервную копию</button><button type="button" class="beta-quiet" data-beta="skip">Начать без переноса</button>';
 else if(mode==='restart')content='<div class="beta-intro"><h1>Нужна перезагрузка</h1></div><button class="beta-action" data-beta="reload">Обновить</button>';
 else if(mode==='reset')content='<div class="beta-intro"><h1>Восстановление<br>пароля.</h1><p>Введи адрес, по которому был создан аккаунт.</p></div><form class="beta-form" id="beta-form"><label>Электронная почта<input id="beta-email" type="email" autocomplete="email" required></label><button class="beta-action" type="submit">Получить письмо</button><button type="button" class="beta-quiet" data-beta="signin">Вернуться ко входу</button></form>';
 else if(mode==='firstpass')content='<div class="beta-intro"><h1>Твой личный пароль.</h1><p>Ты вошёл по временному паролю. Замени его своим, чтобы открыть AFTERIMAGE.</p></div><form class="beta-form" id="beta-form"><label>Временный пароль<input id="beta-current" type="password" autocomplete="current-password" required></label><label>Новый пароль<input id="beta-password" type="password" minlength="12" autocomplete="new-password" placeholder="Не менее 12 символов" required></label><label>Повтори пароль<input id="beta-repeat" type="password" minlength="12" autocomplete="new-password" required></label><button class="beta-action" type="submit">Сохранить и войти</button><button type="button" class="beta-quiet" data-beta="cancel">Выйти</button></form>';
 else if(mode==='setpass')content='<div class="beta-intro"><h1>Новый пароль.</h1><p>Задай пароль для своего аккаунта AFTERIMAGE.</p></div><form class="beta-form" id="beta-form"><label>Пароль<input id="beta-password" type="password" minlength="12" autocomplete="new-password" placeholder="Не менее 12 символов" required></label><label>Повтори пароль<input id="beta-repeat" type="password" minlength="12" autocomplete="new-password" required></label><button class="beta-action" type="submit">Сохранить пароль</button><button class="beta-quiet" type="button" data-beta="cancel">Отмена</button></form>';
 else content='<div class="beta-intro"><h1>Войти в свой мир.</h1><p>Войди, чтобы открыть свою библиотеку.</p></div><form class="beta-form" id="beta-form"><label>Электронная почта<input id="beta-email" type="email" autocomplete="username" inputmode="email" placeholder="name@example.com" required></label><label>Пароль<span class="beta-pass"><input id="beta-password" type="password" autocomplete="current-password" placeholder="Твой пароль" required><button type="button" data-beta="showpass" aria-label="Показать пароль">Показать</button></span></label><button class="beta-action" type="submit">Войти</button><button class="beta-quiet" type="button" data-beta="reset">Забыли пароль?</button></form>';
 gate.innerHTML='<div class="beta-shell"><span class="beta-wordmark">AFTERIMAGE.</span><div class="beta-visual" aria-hidden="true"><i></i></div>'+content+'<p class="beta-message" role="status"></p>'+footer+'</div>';
 const inp=q('#beta-email');if(inp)inp.value=emailDraft;
 const msg=gate.querySelector('.beta-message');msg.textContent=gateMessage;
 if(mode==='migrate'){const l=readLegacy();const items=Array.isArray(l.items)?l.items:[];q('#beta-found-count').textContent=items.length;q('#beta-found-rated').textContent=items.filter(x=>Number(x.r)>0).length}
 if(gateBusy){gate.querySelectorAll('button,input').forEach(e=>e.disabled=true)}
}
function setGateError(message){gateMessage=message;const el=q('#beta-gate .beta-message');if(el)el.textContent=message}
function busy(value){gateBusy=value;q('#beta-gate')?.querySelectorAll('button,input').forEach(e=>e.disabled=value)}
async function login(email,password){
 setGateError('');busy(true);
 try{
  const response=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
  session=sessionFrom(response);await enter();
 }catch(e){clearSession();setGateError(publicError(e))}
 finally{busy(false)}
}
async function reset(email){
 busy(true);setGateError('');
 try{await request('/auth/v1/recover?redirect_to='+encodeURIComponent(HOME),{method:'POST',body:{email}});setGateError('Если адрес зарегистрирован и почта настроена, придёт письмо с инструкцией.')}
 catch(e){setGateError('Восстановление по почте пока недоступно. Обратись к владельцу беты.')}
 finally{busy(false)}
}
async function setPassword(password,repeat){
 if(password.length<12){setGateError('Новый пароль должен содержать минимум 12 символов.');return}
 if(password!==repeat){setGateError('Пароли не совпадают.');return}
 setGateError('');busy(true);
 try{
  await validate({persist:false});
  await authed('/auth/v1/user',{method:'PUT',body:{password}});
  gateMessage='';await enter();
 }catch(e){setGateError(publicError(e))}
 finally{busy(false)}
}
function passwordProblem(current,password,repeat){
 if(password.length<12)return 'Новый пароль должен содержать минимум 12 символов.';
 if(password!==repeat)return 'Пароли не совпадают.';
 if(password===current)return 'Новый пароль должен отличаться от предыдущего.';
 return '';
}
async function reauthenticate(email,password){
 const oldId=session?.user_id;
 const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
 const next=sessionFrom(result);
 if(!next.user_id||next.user_id!==oldId)throw err('Account changed',403);
 session=next;storeSession();
 // Invalidate refresh tokens of other sessions; already issued access tokens can expire normally.
 try{await authed('/auth/v1/logout?scope=others',{method:'POST'})}catch{}
}
async function firstPassword(current,password,repeat){
 const problem=passwordProblem(current,password,repeat);
 if(problem){setGateError(problem);return}
 busy(true);setGateError('');
 let changed=false;
 try{
  const verified=await validate({persist:false});
  if(verified.requiresPassword){
   await authed('/auth/v1/user',{method:'PUT',body:{password,current_password:current}});
   changed=true;
  }
  await reauthenticate(verified.email,password);
  gateMessage='';await enter();
 }catch(e){
  if(changed){
   clearSession();mode='signin';gateMessage='Пароль изменён. Войди с новым паролем.';renderGate();
  }else setGateError(e.status===400||e.status===401||e.status===422?'Проверь временный пароль и требования к новому паролю.':publicError(e));
 }finally{busy(false)}
}
let changingPassword=false;
function passwordPage(){
 if(!started||!member)return;
 settingsSection('Изменить пароль','<div class="beta-account-box"><form class="beta-form" id="beta-change-password"><label>Текущий пароль<input id="beta-change-current" type="password" autocomplete="current-password" required></label><label>Новый пароль<input id="beta-change-new" type="password" minlength="12" autocomplete="new-password" placeholder="Не менее 12 символов" required></label><label>Повтори новый пароль<input id="beta-change-repeat" type="password" minlength="12" autocomplete="new-password" required></label><button class="beta-action" type="submit">Сохранить пароль</button><p class="beta-message" id="beta-change-message" role="status"></p></form></div><button class="beta-secondary" data-beta="account">К аккаунту</button>');
}
async function changePassword(form){
 if(changingPassword||!member||!started)return;
 const current=q('#beta-change-current').value,password=q('#beta-change-new').value,repeat=q('#beta-change-repeat').value;
 const show=message=>{let el=form.querySelector('#beta-change-message');if(el)el.textContent=message};
 const problem=passwordProblem(current,password,repeat);
 if(problem){show(problem);return}
 changingPassword=true;form.querySelectorAll('input,button').forEach(el=>el.disabled=true);show('Сохраняем…');
 let changed=false;
 try{
  const verified=await validate();
  if(verified.requiresPassword)throw err('Password setup required',403);
  await authed('/auth/v1/user',{method:'PUT',body:{password,current_password:current}});
  changed=true;
  await reauthenticate(verified.email,password);
  await validate();
  form.reset();show('Пароль изменён.');
 }catch(e){
  if(changed){alert('Пароль изменён. Войди с новым паролем.');lockAndReload();return}
  show(e.status===400||e.status===401||e.status===422?'Проверь текущий пароль и требования к новому паролю.':publicError(e));
 }finally{changingPassword=false;form.querySelectorAll('input,button').forEach(el=>el.disabled=false)}
}
async function logout(){
 if(pending()){
  await flush();
  if(pending()&&!confirm('Есть изменения, сохранённые только на этом устройстве. Выйти? Они останутся в локальной копии именно этого аккаунта.'))return;
 }
 try{if(session)await request('/auth/v1/logout?scope=local',{method:'POST',token:session.access_token})}catch{}
 lockAndReload();
}
function accountPage(){
 if(!started||!member)return;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const title=member.role==='owner'?'Владелец':'Участник закрытой беты';
 settingsSection('Аккаунт', '<div class="beta-account-box"><h3>'+title+'</h3><span class="beta-account-email">'+escape(member.email)+'</span><div class="beta-syncline" id="ai-sync-line" data-state="'+syncState+'"><span class="beta-syncdot"></span><span>'+escape(syncText)+'</span></div><p>Библиотека, профиль и достижения сохраняются в твоём аккаунте. Ключи каталогов остаются на устройстве.</p><button class="beta-secondary" data-beta="change-password">Изменить пароль</button><button class="beta-secondary" data-beta="sync">Синхронизировать</button><button class="beta-secondary" data-beta="account-backup">Резервная копия аккаунта</button>'+(member.role==='owner'&&hasLegacy(readLegacy())?'<button class="beta-secondary" data-beta="backup">Копия старой библиотеки</button>'+(!state.records.length&&state.legacyChoice!=='imported'?'<button class="beta-secondary" data-beta="late-import">Перенести старую библиотеку</button>':''):'')+'</div>'+(member.role==='owner'?'<div class="beta-account-box"><h3>Closed Beta · 100 мест</h3><p>Открывай доступ конкретным людям и управляй участниками.</p><button class="beta-secondary" data-beta="members">Участники бета-теста</button></div>':'')+'<button class="beta-secondary" data-beta="logout">Выйти из аккаунта</button>');
}
const adminEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let adminSeq=0,adminBusy=false;
function memberPanel(){
 if(!started||member?.role!=='owner')return;
 const seq=++adminSeq;
 settingsSection('Закрытая бета','<div class="beta-account-box"><h3>Участники</h3><p id="beta-member-count">Загружаем…</p><div class="beta-seat-track" aria-hidden="true"><i id="beta-seat-fill"></i></div><p>Создай пользователя в Supabase с временным паролем, затем укажи ту же почту здесь. Доступ откроется после смены пароля.</p><button class="beta-secondary" type="button" data-beta="copy-auth-link">Скопировать ссылку на Supabase</button><form id="beta-member-form" class="beta-form"><label>Электронная почта<input id="beta-member-email" type="email" placeholder="name@example.com" autocomplete="off" required></label><button class="beta-action" type="submit">Выдать доступ</button></form><p id="beta-member-message" class="beta-message" role="status"></p></div><button class="beta-secondary" data-beta="copy-app-link">Скопировать ссылку на AFTERIMAGE</button><div id="beta-member-list" class="beta-member-list"></div><button class="beta-secondary" data-beta="account">К аккаунту</button>');
 q('#beta-member-form').dataset.seq=String(seq);
 loadMembers(seq);
}
function adminMessage(message){
 const el=q('#beta-member-message');if(el)el.textContent=message;
}
async function loadMembers(seq=adminSeq){
 try{
  const result=await rpc('ai_beta_members');if(seq!==adminSeq||!q('#beta-member-list'))return;
  const list=Array.isArray(result?.members)?result.members:[];
  const occupied=list.filter(m=>m.state==='pending'||m.state==='active').length;
  q('#beta-member-count').textContent=occupied+' / 100 мест занято';
  q('#beta-seat-fill').style.width=Math.min(100,occupied)+'%';
  q('#beta-member-list').innerHTML=list.length?list.map((m,i)=>'<div class="beta-member-row"><div><b>'+adminEsc(m.email)+'</b><small>'+({'pending':'Ожидает первого входа','active':'Активен','revoked':'Доступ отозван'}[m.state]||'—')+'</small></div>'+(m.state==='pending'||m.state==='active'?'<button type="button" data-beta="revoke" data-email="'+adminEsc(m.email)+'">Отозвать</button>':'')+'</div>').join(''):'<p class="beta-empty">Пока нет участников.</p>';
 }catch(e){if(seq===adminSeq)adminMessage('Не удалось загрузить список. Открой раздел снова.')}
}
async function admitTester(form){
 if(adminBusy||member?.role!=='owner')return;
 const email=q('#beta-member-email').value.trim().toLowerCase(),seq=adminSeq;
 if(!email||!form.checkValidity())return;
 adminBusy=true;form.querySelectorAll('input,button').forEach(e=>e.disabled=true);adminMessage('Проверяем аккаунт…');
 try{
  await rpc('ai_beta_prepare_tester',{invited_email:email});
  if(seq!==adminSeq||!form.isConnected)return;
  form.reset();adminMessage('Доступ подготовлен. Отправь участнику ссылку и его временный пароль.');await loadMembers(seq);
 }catch(e){if(seq===adminSeq)adminMessage(e.status===400?'Не удалось выдать доступ. Проверь, что аккаунт с этой почтой создан и подтверждён в Supabase, и есть свободное место.':publicError(e))}
 finally{adminBusy=false;form.querySelectorAll('input,button').forEach(e=>e.disabled=false)}
}
async function revokeTester(target){
 if(adminBusy||member?.role!=='owner')return;
 const email=target.dataset.email,seq=adminSeq;
 if(!confirm('Отозвать доступ у '+email+'? Библиотека сохранится, но пользователь не сможет войти.'))return;
 adminBusy=true;target.disabled=true;
 try{await rpc('ai_beta_revoke_email',{invited_email:email});if(seq===adminSeq){adminMessage('Доступ отозван.');await loadMembers(seq)}}
 catch(e){if(seq===adminSeq)adminMessage(publicError(e))}
 finally{adminBusy=false;target.disabled=false}
}
async function copyLink(link){
 try{await navigator.clipboard.writeText(link);adminMessage('Ссылка скопирована.')}
 catch{adminMessage(link)}
}
async function tourState(action){
 if(!started||!member||member.requiresPassword)throw err('Account locked',403);
 const key='ai-beta-tour-v1:'+member.id;
 if(action==='finish'){
  try{raw.setItem(key,'done')}catch{}
  return await rpc('ai_beta_tour',{action:'finish'});
 }
 const done=await rpc('ai_beta_tour',{action:'status'});
 if(done===false&&raw.getItem(key)==='done'){
  try{await rpc('ai_beta_tour',{action:'finish'})}catch{}
  return true;
 }
 return done;
}
document.addEventListener('submit',e=>{
 if(e.target.id==='beta-member-form'){e.preventDefault();admitTester(e.target);return}
 if(e.target.id==='beta-change-password'){e.preventDefault();changePassword(e.target);return}
 if(e.target.id!=='beta-form')return;e.preventDefault();
 if(gateBusy)return;
 emailDraft=q('#beta-email')?.value.trim()||emailDraft;
 const password=q('#beta-password')?.value||'';
 if(mode==='signin')login(emailDraft,password);
 if(mode==='reset')reset(emailDraft);
 if(mode==='firstpass')firstPassword(q('#beta-current')?.value||'',password,q('#beta-repeat')?.value||'');
 if(mode==='setpass')setPassword(password,q('#beta-repeat')?.value||'');
});
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-beta],[data-extra="cloudaccount"]');if(!target)return;
 if(target.dataset.extra==='cloudaccount'){accountPage();return}
 const a=target.dataset.beta;
 if(a==='members'){memberPanel();return}
 if(a==='revoke'){revokeTester(target);return}
 if(a==='copy-auth-link'){copyLink('https://supabase.com/dashboard/project/uxlhparwcbhvlqhfhgra/auth/users');return}
 if(a==='copy-app-link'){copyLink(HOME);return}
 if(a==='change-password'){passwordPage();return}
 if(a==='account'){accountPage();return}
 if(a==='showpass'){const input=q('#beta-password');input.type=input.type==='password'?'text':'password';target.textContent=input.type==='password'?'Показать':'Скрыть';target.setAttribute('aria-label',input.type==='password'?'Показать пароль':'Скрыть пароль');return}
 if(a==='reset'||a==='signin'){emailDraft=q('#beta-email')?.value.trim()||emailDraft;mode=a;gateMessage='';renderGate()}
 if(a==='cancel'){clearSession();mode='signin';gateMessage='';renderGate()}
 if(a==='reload')location.reload();
 if(a==='import')chooseMigration(true);
 if(a==='skip')chooseMigration(false);
 if(a==='backup')downloadLegacy();
 if(a==='account-backup')downloadAccount();
 if(a==='late-import'&&member?.role==='owner'&&!state.records.length){target.disabled=true;(async()=>{if(await flush()){try{const next=jsonCopy(state);next.legacyChoice=null;commit(next);location.reload();return}catch{}}target.disabled=false})()}
 if(a==='logout')logout();
 if(a==='sync'){target.disabled=true;(async()=>{const ok=await flush();if(ok&&!pending())location.reload();else target.disabled=false})()}
});
async function checkAccess(){
 if(!started||checkTask)return;
 checkTask=(async()=>{try{await validate();if(member.requiresPassword){lockAndReload();return}visibleCheck=Date.now();if(pending())schedule(100)}catch(e){
  if(e.status===401||e.status===403){lockAndReload();return}
  // A network failure cannot approve access; after five minutes require a fresh connection.
  if(Date.now()-visibleCheck>300000){document.documentElement.classList.add('beta-locked');started=false;location.reload()}
 }})().finally(()=>checkTask=null);
 return checkTask;
}
function onVisible(){if(document.visibilityState==='visible'&&started)checkAccess()}
document.addEventListener('visibilitychange',onVisible);
window.addEventListener('online',()=>{if(started)checkAccess()});
window.addEventListener('storage',e=>{if(e.key===TOKEN_KEY&&started){const latest=read(TOKEN_KEY,null);if(!latest||latest.user_id!==ownerId){document.documentElement.classList.add('beta-locked');started=false;location.reload()}}});
setInterval(()=>{if(started&&document.visibilityState==='visible')checkAccess()},120000);
window.AfterimageCloud={storage,flush,accountPage,tourState,social:(cmd,a={})=>{if(!started||!member)throw err('Account locked',403);return rpc('ai_social',{cmd,a})}};
function authCallback(){
 const p=new URLSearchParams(location.hash.slice(1));
 if(p.has('access_token')||p.has('error')||p.has('error_description')){
  history.replaceState(null,'',location.pathname+location.search);
  if(p.has('error')){gateMessage='Ссылка недействительна или уже использована.';return false}
  const type=p.get('type');
  if(type!=='invite'&&type!=='recovery'){gateMessage='Войди с помощью почты и пароля.';return false}
  try{session=sessionFrom({access_token:p.get('access_token'),refresh_token:p.get('refresh_token'),expires_at:p.get('expires_at'),expires_in:p.get('expires_in')});mode='setpass';return true}catch{gateMessage='Ссылка недействительна.'}
 }
 return false;
}
(async()=>{
 if(authCallback()){renderGate();return}
 session=read(TOKEN_KEY,null);
 if(session){try{session=sessionFrom(session)}catch{clearSession()}}
 if(session)await enter();else renderGate();
})();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
