const V='qrgen-v2';
const FILES=['./','index.html','extra.js','manifest.json','icon-192.png','icon-512.png',
'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
'https://cdn.jsdelivr.net/npm/bwip-js@4.5.1/dist/bwip-js-min.js',
'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!=V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('message',e=>{if(e.data=='update')skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method=='GET')e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
