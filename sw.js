// Офлайн: файли програми зберігаються в телефоні. Після зміни файлів збільш номер версії.
const V='shlyah-1',F=['./','index.html','store.js','logic.js','look.js','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(n=>{if(/fonts\.g/.test(e.request.url)){const c=n.clone();caches.open(V).then(k=>k.put(e.request,c))}return n}).catch(()=>e.request.mode==='navigate'?caches.match('index.html'):Response.error())))});
