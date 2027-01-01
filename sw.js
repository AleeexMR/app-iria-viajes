// Guarda la app en el móvil. Lo que pesa sale siempre de la copia; lo demás se busca
// primero en internet, así que los cambios llegan solos y no hay que tocar este archivo.
const V='mapamudo-13', FIJOS=['leaflet.css','leaflet.js','mundo.js','lugares.js','firebase.js','f/playpen.woff2','f/atk4.woff2','f/atk7.woff2','icono-180.png','icono-192.png','icono-512.png'], VIVOS=['./','index.html','estilo.css','config.js','nube.js','mapa.js','app.js','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll([...FIJOS,...VIVOS].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mapamudo-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const q=e.request, u=new URL(q.url); if(q.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith((async()=>{ const c=await caches.open(V), g=await c.match(q,{ignoreSearch:true}); if(g&&FIJOS.some(f=>u.pathname.endsWith('/'+f))) return g;
    const red=fetch(q.url,{cache:'no-cache'}).then(r=>{ if(r.ok) c.put(q,r.clone()); return r }); if(!g) return red; red.catch(()=>{});
    return Promise.race([red.then(r=>r.ok?r:g,()=>g),new Promise(ok=>setTimeout(()=>ok(g),1800))]) })()) });
