// Offline mode. publish.py fills in the version and the file list.
const V='garis-umur-2788e1d3', FILES=["./", "data.js?v=9d34a9ed", "tips.js?v=7b43df90", "detect.js?v=df328a2d", "vendor/pdf.min.mjs?v=f548e26b", "vendor/pdf.worker.min.mjs?v=8860b503", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('garis-umur-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
const cached=r=>caches.match(r,{cacheName:V});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 // the page itself: newest from the internet, saved copy when offline or after 4 seconds
 if(r.mode==='navigate'){const net=fetch(r),slow=new Promise(ok=>setTimeout(ok,4000));e.respondWith((async()=>{try{const a=await Promise.race([net,slow]);if(a?.ok)return a}catch(x){}return await cached('./')||net})());return}
 e.respondWith(cached(r).then(a=>a||fetch(r)))});
