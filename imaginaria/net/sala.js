// Salas para jugar con varios móviles (y la tele) sin servidor propio.
//
// El móvil que crea la sala es el anfitrión: guarda la partida, valida cada
// jugada con el motor y envía a cada conexión solo su vista filtrada
// (playerView para jugadores, publicView para la tele). La conexión entre
// dispositivos es WebRTC con PeerJS: hace falta internet para encontrarse,
// y después los datos van directos entre los móviles.
import { createGame, applyAction, GameError } from "../engine/game.js";
import { playerView, publicView } from "../engine/view.js";
import { MIN_PLAYERS, MAX_PLAYERS } from "../engine/players.js";

const PREFIJO = "imaginaria-v1-";
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CLAVE_ANFITRION = "imaginaria.anfitrion";
const CLAVE_INVITADO = "imaginaria.invitado";

export const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETRAS[n % LETRAS.length]).join("");
export const nuevoToken = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("");
export const normalizarCodigo = (c) => String(c).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);

/** Opciones de PeerJS. Con ?peer=host:puerto se usa un servidor propio (pruebas). */
function opcionesPeer() {
  const p = new URLSearchParams(location.search).get("peer");
  if (!p) return { debug: 0 };
  const [host, port] = p.split(":");
  return { host, port: +port, path: "/", secure: false, debug: 0 };
}

const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const borrar = (k) => { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } };

export const anfitrionGuardado = () => leer(CLAVE_ANFITRION);
export const invitadoGuardado = () => leer(CLAVE_INVITADO);
export const olvidarSala = () => { borrar(CLAVE_ANFITRION); borrar(CLAVE_INVITADO); };

/** Lista de la sala sin datos privados. */
const listaPublica = (miembros, conexiones) => miembros.map((m) => ({
  name: m.name, avatar: m.avatar, role: m.role, playerId: m.playerId ?? null,
  conectado: m.token === "anfitrion" || conexiones.has(m.token),
}));

export class Anfitrion {
  /**
   * @param {{codigo?:string, nombre:string, avatar:number, cartas:string[], alCambiar:(estado)=>void, alError:(msg)=>void}} o
   */
  constructor(o) {
    const g = o.restaurar ? anfitrionGuardado() : null;
    this.codigo = g?.codigo ?? nuevoCodigo();
    this.miembros = g?.miembros ?? [{ token: "anfitrion", name: o.nombre.trim(), avatar: o.avatar, role: "jugador" }];
    this.G = g?.G ?? null;
    this.cartas = g?.cartas ?? o.cartas;
    this.alCambiar = o.alCambiar;
    this.alError = o.alError;
    this.conexiones = new Map(); // token → DataConnection
    this.intentos = 0;
  }

  abrir() {
    this.peer = new Peer(PREFIJO + this.codigo, opcionesPeer());
    this.peer.on("open", () => { this.intentos = 0; this.guardar(); this.emitir(); });
    this.peer.on("connection", (conn) => {
      conn.on("data", (msg) => this.recibir(conn, msg));
      conn.on("close", () => this.desconectado(conn));
      conn.on("error", () => this.desconectado(conn));
    });
    this.peer.on("disconnected", () => { if (!this.cerrado) setTimeout(() => this.peer.reconnect(), 2000); });
    this.peer.on("error", (e) => {
      // El servidor tarda unos segundos en liberar el código tras recargar.
      if (e.type === "unavailable-id" && this.intentos++ < 10) { this.peer.destroy(); setTimeout(() => this.abrir(), 3000); return; }
      if (e.type === "network" || e.type === "server-error" || e.type === "socket-error") this.alError("Sin conexión. Reintentando…");
    });
  }

  cerrar() { this.cerrado = true; this.peer?.destroy(); borrar(CLAVE_ANFITRION); }

  guardar() { escribir(CLAVE_ANFITRION, { codigo: this.codigo, miembros: this.miembros, G: this.G, cartas: this.cartas }); }

  recibir(conn, msg) {
    if (msg?.t === "unirse") return this.unirse(conn, msg);
    const m = this.miembros.find((x) => this.conexiones.get(x.token) === conn);
    if (!m) return;
    if (msg?.t === "jugada" && m.role === "jugador") this.jugada(m, msg.accion, conn);
  }

  unirse(conn, { token, name, avatar, role }) {
    let m = this.miembros.find((x) => x.token === token);
    if (!m) {
      const nombre = String(name ?? "").trim().slice(0, 14);
      const jugadores = this.miembros.filter((x) => x.role === "jugador");
      if (role !== "mesa") {
        if (this.G) return conn.send({ t: "rechazo", motivo: "La partida ya ha empezado" });
        if (!nombre) return conn.send({ t: "rechazo", motivo: "Escribe tu nombre" });
        if (jugadores.length >= this.maxJugadores()) return conn.send({ t: "rechazo", motivo: "La sala está completa" });
        if (jugadores.some((x) => x.name.toLowerCase() === nombre.toLowerCase())) return conn.send({ t: "rechazo", motivo: "Ese nombre ya está en la sala" });
      }
      m = { token, name: role === "mesa" ? "Mesa" : nombre, avatar: +avatar || 0, role: role === "mesa" ? "mesa" : "jugador" };
      this.miembros.push(m);
    }
    const anterior = this.conexiones.get(token);
    if (anterior && anterior !== conn) anterior.close();
    this.conexiones.set(token, conn);
    this.guardar();
    this.emitir();
  }

  desconectado(conn) {
    for (const [token, c] of this.conexiones) if (c === conn) this.conexiones.delete(token);
    this.emitir();
  }

  /** Quita a alguien de la sala antes de empezar. */
  expulsar(token) {
    if (this.G || token === "anfitrion") return;
    this.conexiones.get(token)?.send({ t: "rechazo", motivo: "El anfitrión te ha quitado de la sala" });
    this.conexiones.get(token)?.close();
    this.conexiones.delete(token);
    this.miembros = this.miembros.filter((m) => m.token !== token);
    this.guardar(); this.emitir();
  }

  maxJugadores() { return Math.min(MAX_PLAYERS, Math.floor(this.cartas.length / 6)); }
  puedeEmpezar() {
    const n = this.miembros.filter((m) => m.role === "jugador").length;
    return !this.G && n >= MIN_PLAYERS && n <= this.maxJugadores();
  }

  empezar() {
    if (!this.puedeEmpezar()) return;
    const jugadores = this.miembros.filter((m) => m.role === "jugador");
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    this.G = createGame({ players: jugadores.map((m) => ({ name: m.name, avatar: m.avatar })), cardIds: this.cartas, seed });
    jugadores.forEach((m, i) => (m.playerId = this.G.players[i].id));
    this.guardar(); this.emitir();
  }

  /** Jugada del propio anfitrión. */
  jugar(accion) { return this.jugada(this.miembros[0], accion, null); }

  jugada(m, accion, conn) {
    if (!this.G || !accion) return;
    try {
      // El jugador solo puede actuar en su nombre, diga lo que diga el mensaje.
      this.G = applyAction(this.G, { ...accion, playerId: m.playerId });
    } catch (e) {
      if (!(e instanceof GameError)) throw e;
      if (conn) conn.send({ t: "error", code: e.code }); else this.alError(e.code);
      return;
    }
    this.guardar(); this.emitir();
  }

  vista(m) {
    if (!this.G) return null;
    return m.role === "mesa" ? publicView(this.G) : playerView(this.G, m.playerId);
  }

  emitir() {
    const lista = listaPublica(this.miembros, this.conexiones);
    const base = { t: "estado", codigo: this.codigo, lista, puedeEmpezar: this.puedeEmpezar(), maxJugadores: this.maxJugadores() };
    for (const m of this.miembros) {
      const conn = this.conexiones.get(m.token);
      if (conn?.open) conn.send({ ...base, vista: this.vista(m), yo: m.playerId ?? null, rol: m.role });
    }
    this.alCambiar({ ...base, vista: this.vista(this.miembros[0]), yo: this.miembros[0].playerId ?? null, rol: "jugador", anfitrion: true });
  }
}

export class Invitado {
  /** @param {{codigo:string, nombre:string, avatar:number, rol:"jugador"|"mesa", token?:string, alCambiar, alEstado}} o */
  constructor(o) {
    Object.assign(this, { codigo: o.codigo, nombre: o.nombre, avatar: o.avatar, rol: o.rol, token: o.token ?? nuevoToken() });
    this.alCambiar = o.alCambiar;
    this.alEstado = o.alEstado;
  }

  abrir() {
    this.peer = new Peer(opcionesPeer());
    this.peer.on("open", () => this.conectar());
    this.peer.on("error", (e) => {
      if (e.type === "peer-unavailable") this.alEstado("sin-sala");
      else this.alEstado("sin-conexion");
      this.reintentar();
    });
    this.peer.on("disconnected", () => { if (!this.cerrado) setTimeout(() => !this.cerrado && this.peer.reconnect(), 2000); });
  }

  conectar() {
    if (this.cerrado) return;
    this.conn?.close();
    this.conn = this.peer.connect(PREFIJO + this.codigo, { reliable: true });
    this.conn.on("open", () => {
      this.alEstado("conectado");
      this.conn.send({ t: "unirse", token: this.token, name: this.nombre, avatar: this.avatar, role: this.rol });
    });
    this.conn.on("data", (msg) => {
      if (msg?.t === "estado") escribir(CLAVE_INVITADO, { codigo: this.codigo, token: this.token, nombre: this.nombre, avatar: this.avatar, rol: this.rol });
      if (msg?.t === "rechazo") { this.cerrar(); }
      this.alCambiar(msg);
    });
    this.conn.on("close", () => { if (!this.cerrado) { this.alEstado("reconectando"); this.reintentar(); } });
  }

  reintentar() {
    if (this.cerrado || this.espera) return;
    this.espera = setTimeout(() => { this.espera = null; if (this.peer.open) this.conectar(); }, 2500);
  }

  jugar(accion) {
    if (this.conn?.open) this.conn.send({ t: "jugada", accion });
    else this.alEstado("reconectando");
  }

  cerrar() { this.cerrado = true; clearTimeout(this.espera); this.peer?.destroy(); borrar(CLAVE_INVITADO); }
}
