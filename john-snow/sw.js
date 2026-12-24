// Guarda el juego entero para abrirlo sin internet.
// Siempre se juega con una versión completa: la nueva se descarga aparte y espera a que alguien pulse «Actualizar».
// Las dos líneas siguientes las escribe `npm run version`.
const VERSION = "072e3b9995";
const ARCHIVOS = ["index.html","movil.html","manifest.json","antiguo/app.js","antiguo/fuentes.css","antiguo/movil.css","antiguo/movil.js","antiguo/peerjs.min.js","antiguo/tema.css","css/fuentes.css","css/movil.css","css/tema.css","data/preguntas.json","data/soho-base.svg","data/soho.json","engine/archivos.js","engine/azar.js","engine/epidemia.js","engine/equipos.js","engine/partida.js","engine/preguntas.js","engine/reglas.js","fonts/fell-sc.woff2","fonts/fell.woff2","fonts/standard-cursiva.woff2","fonts/standard-negrita.woff2","fonts/standard.woff2","img/icono-192.png","img/icono-512.png","net/peerjs.min.js","net/qrcode.js","net/red.js","net/sala.js","ui/app.js","ui/arranque.js","ui/bombas.js","ui/camara.js","ui/corcho.js","ui/equipos.js","ui/estampas.js","ui/fichas.js","ui/guion.js","ui/mando.js","ui/movil.js","ui/pantallas.js","ui/sala.js","ui/sonido.js","ui/tablero.js","ui/version.js","ui/voz.js"];
const CACHE = `john-snow-${VERSION}`;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // La versión en la dirección evita que una copia intermedia devuelva un archivo antiguo.
    await Promise.all(ARCHIVOS.map(async (f) => {
      const r = await fetch(`${f}?v=${VERSION}`, { cache: "no-store" });
      if (!r.ok) throw new Error(`${f}: ${r.status}`);
      await cache.put(f, r);
    }));
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // En esta web hay otros juegos: solo se borra lo de John Snow.
    for (const k of await caches.keys()) if (k.startsWith("john-snow-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (e) => { if (e.data === "actualizar") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url), raiz = new URL("./", self.location);
  if (e.request.method !== "GET" || !url.href.startsWith(raiz.href)) return;
  const archivo = url.pathname === raiz.pathname ? new URL("index.html", raiz) : new URL(url.pathname, raiz);
  e.respondWith((async () => (await (await caches.open(CACHE)).match(archivo.href)) || fetch(e.request))());
});
