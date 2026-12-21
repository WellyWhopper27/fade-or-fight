/* Fade or Fight service worker v12.
   Dec 18, 2026: Daniel's installed app kept showing the pre-v6 header.
   Causes: navigation fetch used default HTTP cache (GitHub Pages serves
   max-age=600, so stale HTML could be served for 10 minutes), install
   precached index.html (could cache that same stale copy), and the page
   never checked for updates on resume or reloaded on controller change.
   Same proven pattern as fantasy v109: navigation is network-first by
   URL string with cache:'no-store'. Never modify the navigate request
   object, fetch(request,{cache:'no-store'}) throws in Safari and the old
   worker then serves stale cached HTML forever. Cache is offline
   fallback only, never the source of truth for HTML. */
const C='fade-or-fight-v14';
const ASSETS=['./manifest.webmanifest','./icon-192.svg','./icon-512.svg'];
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
        return new Response('<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#070a07;color:#f2f5f0;font-family:-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100dvh;margin:0;text-align:center;padding:24px"><div><h1>Fade or Fight</h1><p>You are offline. Reconnect and reopen the app.</p></div></body>',{status:200,headers:{'Content-Type':'text/html'}});
      }
    })());
    return;
  }
  e.respondWith((async()=>{
    try{
      const fresh=/\.(?:js|html|webmanifest)$/.test(url.pathname);
      const r=fresh?await fetch(url.href,{cache:'no-store'}):await fetch(e.request);
      if(r&&r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy)).catch(()=>{});}
      return r;
    }catch(err){
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      return new Response('',{status:504,statusText:'Offline'});
    }
  })());
});
