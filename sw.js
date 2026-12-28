// 更新時 version.txt、app.js 的 VER、index.html 的 ?v= 和這裡的快取名稱要一起加 1
// 先連網取最新檔案，沒有網路時用上次存下的版本
const C="parking-11",F=["./","index.html","core.js","app.js","lots.json","vendor/leaflet.js","vendor/leaflet.css","manifest.webmanifest","icon-180.png","icon-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
