const VERSION='1.0.0-beta.3';
const CACHE='afterimage-v'+VERSION;
const FILES=['./','index.html','style.css','app.js','cloud.js','cloud.js?v='+VERSION,'social.js','social.js?v='+VERSION,'tour.js','tour.js?v='+VERSION,'placeholder.svg','icon.svg','manifest.json','grain.svg','grain-fine.png','achievement-art.png','achievements.js','achievements.js?v='+VERSION,'splash.js','splash-font.ttf','splash-grain.png','splash.js?v='+VERSION,'effects.js','swipe.js','mark.js','mark.js?v='+VERSION,'swipe.js?v='+VERSION,'effects.js?v='+VERSION,'style.css?v='+VERSION,'app.js?v='+VERSION];
const scope=new URL(self.registration.scope);
const absolute=path=>new URL(path,scope).href;

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(path=>new Request(absolute(path),{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(key=>key.startsWith('afterimage-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 const isNavigation=request.mode==='navigate';
 const isAppAsset=FILES.some(path=>absolute(path)===url.href);
 if(!isNavigation&&!isAppAsset)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  // Network-first navigation bypasses Safari's HTTP cache.
  try{
   const response=await fetch(request,{cache:'no-store'});
   if(response.ok){
    if(isNavigation)await cache.put(absolute('index.html'),response.clone()).catch(()=>{});
    else await cache.put(request,response.clone()).catch(()=>{});
    return response;
   }
   if(response.status<500)return response;
  }catch{}
  const saved=await cache.match(isNavigation?absolute('index.html'):request);
  if(saved)return saved;
  return new Response('AFTERIMAGE: нет сети, попробуйте ещё раз.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 })());
});
