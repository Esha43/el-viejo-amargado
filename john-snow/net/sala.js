// La sala: quién juega, quién es portavoz y qué se vota. Es solo lógica: no sabe de pantallas ni de cómo viajan los mensajes.
// La tele tiene la única sala. Los móviles piden cosas; aquí se comprueba quién las pide y si las reglas las permiten.
import { Prohibido } from "../engine/partida.js";

export const MAX_JUGADORES = 10;
const CAMPOS = { elegirCategoria: ["categoria"], elegirNivel: ["nivel"], responder: ["opcion"], caso: [], abasto: ["calle"], medida: ["cual"], clausurar: ["fuente"], terminarDia: [] };
/** Lo que se vota en cada fase. En las demás, el portavoz pasa a la pantalla siguiente. */
export const SE_VOTA = { categoria: ["elegirCategoria"], nivel: ["elegirNivel"], pregunta: ["responder"], acciones: ["caso", "abasto", "medida", "clausurar", "terminarDia"] };
const SE_PASA = ["respuesta", "parte", "escena"], SIN_PARTIDA = ["inicio", "fin"];
/** Segundos para arrepentirse cuando ya han votado todos. */
const GRACIA = 1.5;

/** Deja solo los campos que tocan: lo que llega de un móvil no se usa tal cual. */
export function limpiar(accion, fase) {
  if (!SE_VOTA[fase]?.includes(accion?.tipo)) return null;
  const a = { tipo: accion.tipo };
  for (const c of CAMPOS[a.tipo]) { if (!["string", "number"].includes(typeof accion[c])) return null; a[c] = accion[c]; }
  return a;
}
/** El portavoz cambia cada día y siempre es alguien conectado. */
export function portavoz(miembros, dia = 1) {
  const n = miembros.length;
  for (let i = 0; i < n; i++) { const m = miembros[(dia - 1 + i) % n]; if (m.conectado) return m.token; }
  return null;
}
/** Junta los votos iguales, en el orden en que apareció cada propuesta. */
export function recuento(votos) {
  const r = new Map();
  for (const [token, accion] of votos) { const k = JSON.stringify(accion); r.has(k) ? r.get(k).tokens.push(token) : r.set(k, { accion, tokens: [token] }); }
  return [...r.values()];
}
/** Gana la más votada. Si hay empate, la del portavoz; si no votó ninguna de ellas, la que se propuso antes. */
export function ganadora(votos, jefe) {
  const r = recuento(votos), max = Math.max(0, ...r.map((x) => x.tokens.length)), top = r.filter((x) => x.tokens.length === max);
  return (top.find((x) => x.tokens.includes(jefe)) ?? top[0])?.accion ?? null;
}

export class Sala {
  /**
   * @param {object} o
   * @param {{token:string, nombre:string}[]} [o.miembros] los de una sala guardada
   * @param {object} o.juego lo que la sala puede pedir a la partida: `situacion()` → {fase, dia, ...lo que ven los móviles}, `probar(accion)`, `jugar(accion)`, `seguir()`, `nueva(datos)`, `retomar(id)`, `marcar(fuente, marca)`, `corcho()`
   * @param {(token:string, mensaje:object)=>void} o.enviar
   * @param {()=>void} o.alCambiar para que la tele se repinte y guarde la sala
   */
  constructor({ miembros = [], juego, enviar, alCambiar, gracia = GRACIA }) {
    Object.assign(this, { juego, enviar, alCambiar, gracia, decision: 1, votos: new Map(), espera: null });
    this.miembros = miembros.map((m) => ({ token: m.token, nombre: m.nombre, conectado: false }));
  }
  get conectados() { return this.miembros.filter((m) => m.conectado); }
  portavoz() { return portavoz(this.miembros, this.juego.situacion().dia); }
  nombre(token) { return this.miembros.find((m) => m.token === token)?.nombre ?? ""; }

  /** Devuelve el motivo si no puede entrar. */
  entrar(token, nombre) {
    nombre = String(nombre ?? "").trim().slice(0, 14);
    let m = this.miembros.find((x) => x.token === token);
    if (!m) {
      if (!nombre) return "Escribe tu nombre.";
      m = this.miembros.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
      if (m?.conectado) return "Ese nombre ya está en la sala.";
      if (m) m.token = token; // la misma persona, con otro móvil o con los datos borrados
      else if (this.miembros.length >= MAX_JUGADORES) return "La sala está completa.";
      else this.miembros.push(m = { token, nombre });
    }
    m.conectado = true;
    this.cambio();
    return null;
  }
  salir(token) {
    const m = this.miembros.find((x) => x.token === token);
    if (!m?.conectado) return;
    m.conectado = false; this.votos.delete(token);
    this.cambio();
  }
  quitar(token) {
    this.miembros = this.miembros.filter((m) => m.token !== token); this.votos.delete(token);
    this.enviar(token, { t: "rechazo", motivo: "Te han quitado de la sala." });
    this.cambio();
  }

  /** La partida ha cambiado: lo votado hasta ahora ya no vale. */
  nuevaDecision() { this.decision++; this.votos.clear(); this.cambio(); }

  recibir(token, msg) {
    if (!this.miembros.some((m) => m.token === token && m.conectado)) return;
    // Lo que llega tarde, para una decisión ya cerrada, no cuenta. Se le reenvía cómo está todo.
    if (msg?.decision !== this.decision) return this.enviar(token, this.estado(token));
    const { fase } = this.juego.situacion(), manda = token === this.portavoz();
    try {
      if (msg.t === "voto") {
        const accion = limpiar(msg.accion, fase);
        if (!accion) return;
        this.juego.probar(accion);
        this.votos.set(token, accion);
      } else if (msg.t === "retirar") this.votos.delete(token);
      else if (msg.t === "marcar") return this.juego.marcar(msg.fuente, msg.marca);
      else if (!manda) return;
      else if (msg.t === "cerrar") return this.votos.size ? this.resolver() : undefined;
      else if (msg.t === "seguir") return SE_PASA.includes(fase) ? this.juego.seguir() : undefined;
      else if (msg.t === "nueva") return SIN_PARTIDA.includes(fase) ? this.juego.nueva(msg.datos ?? {}) : undefined;
      else if (msg.t === "retomar") return fase === "inicio" ? this.juego.retomar(msg.id) : undefined;
      else if (msg.t === "corcho") return this.juego.corcho();
      else return;
    } catch (e) {
      if (!(e instanceof Prohibido)) throw e;
      return this.enviar(token, { t: "aviso", texto: e.message });
    }
    this.cambio();
  }

  cambio() {
    clearTimeout(this.espera); this.espera = null;
    const c = this.conectados;
    if (this.votos.size && c.every((m) => this.votos.has(m.token))) {
      if (c.length === 1) return this.resolver(); // un solo móvil hace de mando: no hay a quién esperar
      this.espera = setTimeout(() => this.resolver(), this.gracia * 1000);
    }
    this.emitir();
  }
  resolver() {
    clearTimeout(this.espera); this.espera = null;
    const accion = this.ganadora();
    if (accion) this.juego.jugar(accion);
  }
  cerrar() { clearTimeout(this.espera); }
  ganadora() { return ganadora(this.votos, this.portavoz()); }
  /** Nombres de quienes han votado algo que cumple `es`. */
  quienes(es) { return [...this.votos].filter(([, a]) => es(a)).map(([t]) => this.nombre(t)); }
  jugadores() { const jefe = this.portavoz(); return this.miembros.map((m) => ({ ...m, portavoz: m.token === jefe })); }

  /** Lo que se puede contar de los votos. En las preguntas no se dice qué ha votado cada persona hasta cerrar, para que nadie copie. */
  votacion() {
    const { fase } = this.juego.situacion();
    if (!SE_VOTA[fase]) return null;
    const c = this.conectados, faltan = c.filter((m) => !this.votos.has(m.token)).map((m) => m.nombre);
    return { faltan, cerrando: Boolean(this.espera), han: c.filter((m) => this.votos.has(m.token)).map((m) => m.nombre),
      propuestas: fase === "pregunta" ? [] : recuento(this.votos).map((x) => ({ accion: x.accion, nombres: x.tokens.map((t) => this.nombre(t)) })) };
  }
  estado(token) {
    const jefe = this.portavoz();
    return { t: "estado", decision: this.decision, jugadores: this.miembros.map((m) => ({ nombre: m.nombre, conectado: m.conectado, portavoz: m.token === jefe })),
      yo: this.nombre(token), portavoz: token === jefe, voto: this.votos.get(token) ?? null, votacion: this.votacion(), ...this.juego.situacion() };
  }
  emitir() { for (const m of this.conectados) this.enviar(m.token, this.estado(m.token)); this.alCambiar(); }
}
