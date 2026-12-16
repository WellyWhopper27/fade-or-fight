const C='fade-or-fight-fantasy-v106';
const ASSETS=['./','./index.html','./manifest-v3.webmanifest','./icon-192-v3.svg','./icon-512-v3.svg','./history-data.js','./fighter-data.js'];
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    await self.skipWaiting();
    const c=await caches.open(C);
    await Promise.allSettled(ASSETS.map(u=>c.add(new Request(u,{cache:'reload'}))));
  })());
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
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  e.respondWith((async()=>{
    try{
      const r=await fetch(e.request,{cache:'no-store'});
      if(r&&r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy)).catch(()=>{});}
      return r;
    }catch(err){
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      if(e.request.mode==='navigate')return caches.match('./index.html');
      return new Response('',{status:504,statusText:'Offline'});
    }
  })());
});
