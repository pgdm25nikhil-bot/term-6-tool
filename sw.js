/* MDI Term VI Schedule Hub: offline support.
   Network first: when online, always load the latest version and refresh the saved copy.
   When offline (or the network takes over 5 s), fall back to the saved copy. */
const CACHE='mdi6-hub-v1';
const CORE=['./','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==self.location.origin)return;
  const nav=r.mode==='navigate',key=nav?'./':r;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const net=fetch(nav?new Request(u.origin+u.pathname,{cache:'no-cache'}):r).then(res=>{if(res&&res.ok)c.put(key,res.clone());return res});
    const saved=await c.match(key,{ignoreSearch:true});
    if(!saved)return net.catch(()=>Response.error());
    const timeout=new Promise(ok=>setTimeout(()=>ok(saved),5000));
    try{return await Promise.race([net,timeout])}catch(x){return saved}
  })());
});
