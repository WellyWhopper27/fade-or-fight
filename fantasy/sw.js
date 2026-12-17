/* FOF Fantasy service worker v142.
   Navigation is network-first and never modifies the navigate request:
   fetch(request,{cache:'no-store'}) on a navigate request throws in Safari,
   which made the old worker fall back to stale cached HTML forever
   (installed app stuck black on an old build). Fetch by URL string instead.
   Cache is offline fallback only, never the source of truth for HTML. */
const C='fade-or-fight-fantasy-v142';
const ASSETS=['./manifest-v3.webmanifest','./icon-192-v3.svg','./icon-512-v3.svg','./history-data.js','./fighter-data.js'];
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
  if(e.request.mode==='navigate'){
    e.respondWith((async()=>{
      try{
        const r=await fetch(url.href,{cache:'no-store'});
        if(r&&r.ok){const copy=r.clone();caches.open(C).then(c=>c.put('./index.html',copy)).catch(()=>{});}
        return r;
      }catch(err){
        const hit=await caches.match('./index.html',{ignoreSearch:true});
        if(hit)return hit;
        return new Response('<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#070b08;color:#f2f5f0;font-family:-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100dvh;margin:0;text-align:center;padding:24px"><div><h1>FOF Fantasy</h1><p>You are offline. Reconnect and reopen the app.</p></div></body>',{status:200,headers:{'Content-Type':'text/html'}});
      }
    })());
    return;
  }
  e.respondWith((async()=>{
    try{
      const r=await fetch(e.request);
      if(r&&r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy)).catch(()=>{});}
      return r;
    }catch(err){
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      return new Response('',{status:504,statusText:'Offline'});
    }
  })());
});
