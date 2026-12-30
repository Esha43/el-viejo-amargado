// La conexión entre la tele y los móviles: WebRTC con PeerJS. Hace falta internet para encontrarse; después los datos van directos.
// La tele abre un código y los móviles se conectan a él. Cada lado manda un pulso para notar pronto un corte.
const PREFIJO = "imitation-war-game-v1-", LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ", PULSO = 4000, SILENCIO = 13000;
export const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETRAS[n % LETRAS.length]).join("");
export const normalizarCodigo = (c) => String(c ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
export const nuevoToken = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("");

let cargando = null;
/** PeerJS solo se descarga si se juega con móviles. */
const cargar = () => (cargando ??= new Promise((bien, mal) => {
  const s = document.createElement("script"); s.src = new URL("peerjs.js", document.baseURI); s.onload = bien;
  s.onerror = () => { cargando = null; s.remove(); mal(new Error("PeerJS no se ha cargado")); };
  document.head.append(s);
}));
/** Con ?peer=máquina:puerto se usa otro servidor, para las pruebas. */
function opciones() {
  const p = new URLSearchParams(location.search).get("peer");
  if (!p) return { debug: 0 };
  const [host, port] = p.split(":");
  return { host, port: +port, path: "/", secure: false, debug: 0 };
}

/** Lado de la tele. */
export class RedTele {
  /** @param {{codigo:string, alAbrir:()=>void, alEntrar:(token,nombre)=>string|null, alMensaje:(token,msg)=>void, alSalir:(token)=>void, alFallar:(que:"red"|"ocupado")=>void}} o */
  constructor(o) { Object.assign(this, o); this.conexiones = new Map(); this.intentos = 0; }
  async abrir() {
    this.cerrada = false;
    try { await cargar(); } catch { return this.alFallar("red"); }
    if (this.cerrada) return;
    const peer = this.peer = new Peer(PREFIJO + this.codigo, opciones());
    peer.on("open", () => { this.intentos = 0; this.alAbrir(); });
    peer.on("connection", (c) => {
      c.on("data", (m) => this.recibir(c, m)); c.on("close", () => this.fuera(c)); c.on("error", () => this.fuera(c));
    });
    peer.on("disconnected", () => setTimeout(() => { if (!this.cerrada && this.peer === peer && !peer.destroyed) peer.reconnect(); }, 2000));
    peer.on("error", (e) => {
      if (this.cerrada || this.peer !== peer) return;
      // Al recargar la tele, el servicio tarda unos segundos en soltar el código.
      if (e.type === "unavailable-id") {
        peer.destroy();
        if (this.intentos++ < 8) this.otra = setTimeout(() => this.abrir(), 3000); else this.alFallar("ocupado");
      } else if (["network", "server-error", "socket-error", "socket-closed", "browser-incompatible", "ssl-unavailable"].includes(e.type)) this.alFallar("red");
    });
    clearInterval(this.guardia);
    this.guardia = setInterval(() => {
      for (const [token, c] of this.conexiones) if (Date.now() - c.oido > SILENCIO) { this.conexiones.delete(token); c.close(); this.alSalir(token); } else c.open && c.send({ t: "pulso" });
    }, PULSO);
  }
  recibir(c, m) {
    c.oido = Date.now();
    if (m?.t === "entrar" && typeof m.token === "string") {
      const antes = this.conexiones.get(m.token);
      this.conexiones.set(m.token, c);
      const motivo = this.alEntrar(m.token, m.nombre);
      if (motivo) { this.conexiones.delete(m.token); c.send({ t: "rechazo", motivo }); setTimeout(() => c.close(), 1500); return; }
      if (antes && antes !== c) antes.close();
      return;
    }
    if (m?.t === "pulso") return;
    for (const [token, x] of this.conexiones) if (x === c) return this.alMensaje(token, m);
  }
  fuera(c) { for (const [token, x] of this.conexiones) if (x === c) { this.conexiones.delete(token); this.alSalir(token); } }
  enviar(token, msg) { const c = this.conexiones.get(token); if (c?.open) c.send(msg); }
  cerrar() { this.cerrada = true; clearInterval(this.guardia); clearTimeout(this.otra); this.conexiones.clear(); this.peer?.destroy(); }
}

/** Lado del móvil. Si se corta, vuelve a intentarlo hasta que se cierre. */
export class RedMovil {
  /** @param {{codigo:string, token:string, nombre:string, alMensaje:(msg)=>void, alEstado:(e:"conectado"|"sin-sala"|"sin-red"|"cortado")=>void}} o */
  constructor(o) { Object.assign(this, o); }
  async abrir() {
    try { await cargar(); } catch { this.alEstado("sin-red"); return this.luego(() => this.abrir()); }
    if (this.cerrada) return;
    const peer = this.peer = new Peer(opciones());
    peer.on("open", () => this.conectar());
    peer.on("error", (e) => {
      if (this.cerrada || this.peer !== peer) return;
      this.alEstado(e.type === "peer-unavailable" ? "sin-sala" : "sin-red"); this.repetir();
    });
    this.guardia ??= setInterval(() => {
      if (!this.con?.open) return;
      if (Date.now() - this.con.oido > SILENCIO) { this.alEstado("cortado"); this.repetir(0); } else this.con.send({ t: "pulso" });
    }, PULSO);
  }
  conectar() {
    if (this.cerrada) return;
    const c = this.con = this.peer.connect(PREFIJO + this.codigo, { reliable: true });
    // Hay redes en las que la conexión ni se abre ni falla: a los 12 s se prueba otra vez.
    const tope = setTimeout(() => { if (this.con === c && !c.open) { this.alEstado("cortado"); this.repetir(0); } }, 12000);
    c.on("open", () => { clearTimeout(tope); c.oido = Date.now(); this.alEstado("conectado"); c.send({ t: "entrar", token: this.token, nombre: this.nombre }); });
    c.on("data", (m) => { c.oido = Date.now(); if (m?.t !== "pulso" && this.con === c) this.alMensaje(m); });
    c.on("close", () => { clearTimeout(tope); if (this.con === c && !this.cerrada) { this.alEstado("cortado"); this.repetir(); } });
  }
  luego(f, ms = 2500) { if (this.cerrada || this.otra) return; this.otra = setTimeout(() => { this.otra = null; f(); }, ms); }
  /** Empieza de cero, con una conexión nueva: es más lento que retomarla, pero no se queda a medias. */
  repetir(ms) { this.luego(() => { const viejo = this.peer; this.con = this.peer = null; viejo?.destroy(); this.abrir(); }, ms); }
  /** Al volver a la pantalla después de tenerla apagada. */
  comprobar() { if (!this.cerrada && !this.con?.open) this.repetir(0); }
  enviar(msg) { if (this.con?.open) { this.con.send(msg); return true; } this.alEstado("cortado"); return false; }
  cerrar() { this.cerrada = true; clearInterval(this.guardia); clearTimeout(this.otra); this.peer?.destroy(); }
}

// Sin televisión: la tele va dentro de la página del móvil, en un marco, y se hablan sin red.
const copia = (m) => JSON.parse(JSON.stringify(m));
/** Lado del móvil: abre la tele en un marco escondido detrás de la pantalla. */
export class RedLocal {
  /** @param {{direccion:string, sitio:HTMLElement, token:string, nombre:string, seguir:boolean, alMensaje:(msg)=>void}} o */
  constructor(o) { Object.assign(this, o); }
  abrir() {
    window.__local = this;
    const f = this.marco = document.createElement("iframe");
    f.id = "tvm"; f.title = "Mapa del mundo"; f.allow = "autoplay"; f.src = this.direccion; this.sitio.append(f); this.mostrar(false);
  }
  /** La llama la tele cuando ya puede recibir. */
  lista(tele) { this.tele = tele; tele.alEntrar(this.token, this.nombre); if (this.seguir) tele.alMensaje(this.token, { t: "seguir" }); }
  llega(m) { if (!this.cerrada) this.alMensaje(m); }
  mostrar(v) { this.visible = v; this.marco.className = v ? "ve" : ""; this.marco.inert = !v; this.sitio.classList.toggle("tele", v); }
  enviar(m) { const c = copia(m); setTimeout(() => !this.cerrada && this.tele && this.tele.alMensaje(this.token, c), 0); return true; }
  comprobar() {}
  cerrar() { this.cerrada = true; this.mostrar(false); this.marco.remove(); }
}
/** Lado de la tele. */
export class RedTeleLocal {
  constructor(o, movil) { Object.assign(this, o); this.movil = movil; }
  abrir() { setTimeout(() => { this.alAbrir(); this.movil.lista(this); }, 0); }
  enviar(token, m) { const c = copia(m); setTimeout(() => this.movil.llega(c), 0); }
  cerrar() {}
}
