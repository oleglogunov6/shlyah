// Офлайн: файли програми зберігаються в телефоні. Після зміни будь-якого файлу збільш номер версії.
const V='shlyah-3',F=['./','index.html','store.js','logic.js','look.js','lessons.js','lessons-js.js','english.js','lessons-more.js','runner.js','study.js','app.js','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('shlyah-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin&&!/fonts\.g/.test(u.host))return;
 e.respondWith(caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||fetch(e.request).then(n=>{if(n.ok||n.type==='opaque'){const c=n.clone();caches.open(V).then(k=>k.put(e.request,c))}return n}).catch(()=>e.request.mode==='navigate'?caches.match('index.html'):Response.error())))});
