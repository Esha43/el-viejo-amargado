// Une el motor, el tablero y las pantallas. Una sola pantalla compartida; los móviles llegan en la Fase 5.
import { Tablero } from "./tablero.js";
import { fichaHTML } from "./fichas.js";
import * as P from "./pantallas.js";
import { corchoHTML, tenderHilos, pistas } from "./corcho.js";
import { vitrinaHTML } from "./bombas.js";
import { sonar, empezarMusica, pararMusica, alternarSonido, hayaSonido } from "./sonido.js";
import { crearMotor, Prohibido, VERSION } from "../engine/partida.js";

const $ = (s) => document.querySelector(s);
const CLAVE = "john-snow:partida", SEGUNDOS = 60;
const traer = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };
const guardar = (G) => { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch { /* sin sitio o en modo privado: se juega igual, sin guardar */ } };
const leer = () => { try { const G = JSON.parse(localStorage.getItem(CLAVE)); return G?.version === VERSION ? G : null; } catch { return null; } };

async function empezar() {
  const [soho, preguntas, base] = await Promise.all([traer("data/soho.json").then((r) => r.json()), traer("data/preguntas.json").then((r) => r.json()), traer("data/soho-base.svg").then((r) => r.text())]);
  const motor = crearMotor({ soho, preguntas }), carta = $("#carta");
  // `encima` es una pantalla que no depende de la fase: inicio, escena, corcho, clausura, historia o plano. `paso` es la casa de la escena.
  let G = null, v = null, sel = null, encima = "inicio", cuenta = 0, paso = 0, antes = null, marcador = "";
  const VACIA = { casos: [], abasto: {}, clausuradas: {}, cartas: [] };
  const tablero = new Tablero({ caja: $("#plano"), soho, base, alElegir: (s) => { sel = s; pintarHoja(); $("#ficha").scrollTop = 0; } });

  const calleElegida = () => {
    const id = sel?.tipo === "calle" ? sel.id : sel?.tipo === "casa" ? soho.domicilios.find((d) => d.id === sel.id).calle : null;
    return id && { id, nombre: soho.calles.find((c) => c.id === id).nombre, vista: id in v.abasto };
  };
  const fuenteElegida = () => (sel?.tipo === "fuente" ? { ...soho.fuentes.find((f) => f.id === sel.id), cerrada: sel.id in v.clausuradas } : null);
  // Al terminar, el plano enseña la verdad: todas las muertes, todas las calles y la fuente contaminada.
  const enPlano = () => (!v ? VACIA : v.fin ? { ...v, casos: v.fin.casos, abasto: v.fin.abasto, culpable: v.fin.fuente } : v);

  function pintarHoja() {
    const jugando = v && encima !== "inicio";
    $("#lugar").textContent = jugando ? `Equipo ${v.equipo}` : "Soho, Londres, 1854";
    $("#salir").hidden = !jugando;
    // Con el reloj en marcha no se abre: volver a la pregunta lo pondría otra vez a 60.
    $("#abrir-corcho").hidden = !jugando || v.fase === "pregunta"; $("#abrir-corcho").textContent = jugando ? `Corcho (${pistas(v)})` : "";
    $("#hoja").classList.toggle("gastando", Boolean(jugando && (v.fase === "acciones" || encima === "plano")));
    const vitrina = $("#vitrina"), ganada = jugando && v.fase === "respuesta" && v.pregunta.prueba && v.pregunta.acierto ? v.pregunta.categoria : null;
    vitrina.hidden = !jugando; $("#mesa").classList.toggle("con-vitrina", Boolean(jugando));
    const piezas = jugando ? vitrinaHTML(v, ganada) : "";
    if (piezas !== marcador) vitrina.innerHTML = marcador = piezas; // solo si cambia, para no repetir la animación
    $("#estado").innerHTML = jugando ? P.estadoHTML(v) : "";
    $("#ficha").innerHTML = fichaHTML(sel, jugando ? enPlano() : VACIA, soho);
    const caja = $("#acciones"), foco = caja.contains(document.activeElement) ? [...caja.children].indexOf(document.activeElement) : -1;
    caja.hidden = !(jugando && (v.fase === "acciones" || encima === "plano"));
    caja.innerHTML = caja.hidden ? "" : encima === "plano" ? '<button type="button" data-hacer="volverFin" class="fuerte">Volver al final</button>' : P.accionesHTML(v, { calle: calleElegida(), fuente: fuenteElegida() });
    if (foco >= 0) (caja.children[foco]?.disabled ? caja.querySelector("button:not(:disabled)") : caja.children[foco])?.focus();
  }

  function pintarSonido() {
    const si = hayaSonido(), b = $("#sonido");
    b.setAttribute("aria-pressed", si); b.title = si ? "Silenciar" : "Activar el sonido";
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.500v5h4l5 4v-13l-5 4Z${si ? "M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" : "M16 9.500l5 5M21 9.500l-5 5"}"/></svg>`;
  }
  /** Lo que se oye tras una jugada. */
  function ambientar(accion) {
    if (accion.tipo === "responder") v.pregunta.acierto ? sonar(v.pregunta.prueba ? "bomba" : "acierto") : sonar(accion.opcion === null ? "timbre" : "fallo");
    else if (accion.tipo === "caso") { sonar("dados"); sonar("caso", 0.5); }
    else if (accion.tipo === "medida") sonar(accion.cual);
    else if (v.fase === "fin") sonar(v.fin.gana ? "victoria" : "derrota");
    else if (accion.tipo === "terminarDia") { sonar("dados"); sonar("parte", 0.45); }
    else if (["abasto", "clausurar"].includes(accion.tipo)) sonar(accion.tipo);
  }

  function pintarCarta() {
    clearInterval(cuenta);
    if (!encima && v.fase === "pregunta") empezarMusica(); else pararMusica();
    const html = encima === "inicio" ? inicio() : encima === "corcho" ? corchoHTML(v, soho) : encima === "escena" ? P.escenaHTML(v, soho, paso) : encima === "clausura" ? P.clausuraHTML(v, fuenteElegida()) : encima === "historia" ? P.historiaHTML() : encima === "plano" ? ""
      : { categoria: () => P.categoriaHTML(v), nivel: () => P.nivelHTML(v), pregunta: () => P.preguntaHTML(v), respuesta: () => P.conCarta(P.preguntaHTML(v), v, soho), acciones: () => "", parte: () => P.parteHTML(v), fin: () => P.finHTML(v, soho) }[v.fase]();
    carta.classList.toggle("corcho", encima === "corcho"); carta.hidden = !html; carta.innerHTML = html; carta.scrollTop = 0;
    if (html) carta.focus({ preventScroll: true });
    if (encima === "corcho") { tenderHilos(carta); document.fonts?.ready.then(() => encima === "corcho" && tenderHilos(carta)); }
    if (!encima && v.fase === "pregunta" && v.reloj) contar();
  }
  function inicio() { const g = leer(), a = g && motor.vista(g); return P.inicioHTML(a && !a.fin ? a : null, a ?? {}); }
  function contar() {
    const fin = Date.now() + SEGUNDOS * 1000, reloj = $("#reloj"); let ultimo = SEGUNDOS;
    const paso = () => {
      const s = Math.max(0, (fin - Date.now()) / 1000);
      P.ponerReloj(reloj, s, SEGUNDOS);
      if (Math.ceil(s) !== ultimo) { ultimo = Math.ceil(s); if (s) { sonar(ultimo % 2 ? "tic" : "tac"); if (s <= 10) sonar(ultimo % 2 ? "tac" : "tic", 0.5); } }
      if (!s) jugar({ tipo: "responder", opcion: null });
    };
    cuenta = setInterval(paso, 100); paso();
  }

  function pintar() { tablero.pintar(encima === "inicio" ? VACIA : enPlano()); pintarHoja(); pintarCarta(); }
  function jugar(accion) {
    try { G = motor.aplicar(G, { ...accion, id: crypto.randomUUID?.() ?? String(Math.random()) }); } catch (e) { if (!(e instanceof Prohibido)) throw e; $("#ficha").insertAdjacentHTML("afterbegin", '<div class="aviso"></div>'); $("#ficha .aviso").textContent = e.message; return; }
    v = motor.vista(G); encima = ["caso", "abasto", "medida", "clausurar"].includes(accion.tipo) ? "escena" : null; paso = 0; guardar(G); pintar(); ambientar(accion);
    if (accion.tipo === "caso") tablero.elegir({ tipo: "casa", id: v.ultimo.casas[0] }, true);
    if (v.fase === "fin") tablero.elegir({ tipo: "fuente", id: v.fin.fuente });
  }
  function entrar(partida) { G = partida; v = motor.vista(G); sel = null; encima = null; guardar(G); tablero.elegir(null); tablero.zoom(0); pintar(); }

  const pedir = {
    nueva: () => { const d = Object.fromEntries(new FormData($("#nueva"))); entrar(motor.crear({ ...d, reloj: d.reloj === "si" })); },
    retomar: () => { const g = leer(); if (g) entrar(g); },
    elegirCategoria: (b) => jugar({ tipo: "elegirCategoria", categoria: b.dataset.categoria }),
    elegirNivel: (b) => jugar({ tipo: "elegirNivel", nivel: b.dataset.nivel }),
    responder: (b) => jugar({ tipo: "responder", opcion: +b.dataset.opcion }),
    continuar: () => jugar({ tipo: "continuar" }), caso: () => jugar({ tipo: "caso" }), terminarDia: () => jugar({ tipo: "terminarDia" }),
    abasto: () => jugar({ tipo: "abasto", calle: calleElegida().id }), medida: (b) => jugar({ tipo: "medida", cual: b.dataset.cual }),
    seguirEscena: () => {
      if (v.ultimo.tipo === "caso" && ++paso < v.ultimo.casas.length) { tablero.elegir({ tipo: "casa", id: v.ultimo.casas[paso] }, true); return pintarCarta(); }
      encima = null; pintar(); $("#acciones button:not(:disabled)")?.focus({ preventScroll: true });
    },
    sonido: () => { alternarSonido(); pintarSonido(); if (hayaSonido() && v && !encima && v.fase === "pregunta") empezarMusica(); },
    corcho: () => { if (encima === "corcho") return pedir.cerrarCorcho(); antes = encima; encima = "corcho"; pintarCarta(); },
    cerrarCorcho: () => { encima = antes; pintar(); },
    verFuente: (b) => { const id = b.dataset.fuente; pedir.cerrarCorcho(); tablero.elegir({ tipo: "fuente", id }, true); },
    pedirClausura: () => { encima = "clausura"; pintarCarta(); }, cerrarCarta: () => { encima = null; pintar(); }, clausurar: () => jugar({ tipo: "clausurar", fuente: sel.id }),
    verPlano: () => { encima = "plano"; pintar(); }, historia: () => { encima = "historia"; pintarCarta(); }, volverFin: () => { encima = null; pintar(); },
    salir: () => { encima = "inicio"; sel = null; tablero.elegir(null); pintar(); },
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-hacer]"); if (b && !b.disabled) pedir[b.dataset.hacer](b); });
  $("#salir").onclick = pedir.salir;
  carta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.name === "equipo") { e.preventDefault(); return pedir.nueva(); }
    const n = "1234".indexOf(e.key);
    if (n >= 0 && v?.fase === "pregunta" && !encima) carta.querySelector(`[data-opcion="${n}"]`).click();
    if (e.key === "Enter" && e.target === carta && encima === "escena") { e.preventDefault(); pedir.seguirEscena(); }
    if (e.key === "Escape" && encima === "corcho") pedir.cerrarCorcho();
    if (e.key === "Escape" && encima === "clausura") pedir.cerrarCarta();
  });
  addEventListener("resize", () => encima === "corcho" && tenderHilos(carta));
  // Al cambiar de pestaña o apagar la pantalla, la música se calla.
  document.addEventListener("visibilitychange", () => { if (document.hidden) pararMusica(); else if (v && !encima && v.fase === "pregunta") empezarMusica(); });
  pintarSonido(); pintar();
}

empezar().catch((e) => { console.error(e); $("#ficha").innerHTML = "<h2>No se ha podido cargar el juego</h2><p>Comprueba la conexión y vuelve a abrir la página.</p>"; });
