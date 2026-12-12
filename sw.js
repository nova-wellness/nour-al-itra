const CACHE="nour-alitra-v78";
const SHELL=['./','index.html','app.css','app.js','data.js','zaidi.js','prayer.js','qibla.js','manifest.webmanifest','icon-192.png','icon-512.png','fonts/amiri-ar.woff2','fonts/aref-ar.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('message',e=>{ if(e.data==='skipWaiting') self.skipWaiting(); });
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
// network-first: always try the live file, fall back to cache only when offline.
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin!==location.origin) return;
  e.respondWith(
    fetch(req,{cache:'no-store'}).then(res=>{
      if(res && res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{}); }
      return res;
    }).catch(()=> caches.match(req).then(hit=> hit || caches.match('index.html')))
  );
});
