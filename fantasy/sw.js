const C='fade-or-fight-fantasy-v101';
const ASSETS=['./','./index.html','./manifest-v3.webmanifest','./icon-192-v3.svg','./icon-512-v3.svg','./history-data.js','./fighter-data.js'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==C).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{
    try{
      const r=await fetch(e.request,{cache:'no-store'});
      const copy=r.clone();
      caches.open(C).then(c=>c.put(e.request,copy)).catch(()=>{});
      return r;
    }catch(err){
      const hit=await caches.match(e.request,{ignoreSearch:true});
      return hit||caches.match('./index.html');
    }
  })());
});
