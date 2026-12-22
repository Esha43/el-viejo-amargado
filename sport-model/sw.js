// © 2026 Emilio · Sport Model: The Unknown. Guarda el juego para jugar sin conexión.
const C = 'sportmodel-v6';
const F = ['./', 'index.html', 'three.min.js', 'terreno.js', 'mundo.js', 'nave.js', 'controles.js', 'audio.js', 'lab.js', 'juego.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sportmodel-') && x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
// Red primero (para recibir mejoras) y, sin conexión, lo guardado
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
