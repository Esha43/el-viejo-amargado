// Service worker: guarda la app y todas las cartas para jugar sin conexión.
const CACHE = "imaginaria-v8";
const APP = [
  "./", "index.html", "manifest.json", "css/tema.css", "ui/app.js",
  "engine/game.js", "engine/view.js", "engine/players.js", "engine/deck.js",
  "engine/states.js", "engine/scoring.js", "engine/rng.js", "storage/local.js", "ui/comun.js", "ui/online.js", "net/sala.js", "net/peerjs.min.js",
  "data/cartas.json", "data/colecciones.json", "img/icon-192.png", "img/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP);
    const cartas = await (await fetch("data/cartas.json")).json();
    await cache.addAll(cartas.map((c) => c.file));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("imaginaria-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Primero la red (para recibir actualizaciones) y, sin conexión, la copia guardada.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request);
      if (r.ok) (await caches.open(CACHE)).put(e.request, r.clone());
      return r;
    } catch {
      return (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
