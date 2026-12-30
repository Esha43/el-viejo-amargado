// La pantalla de la tele. Une el motor, el tablero, las pantallas y la sala de móviles.
// Se puede jugar entera desde aquí; los móviles son otra manera de pedir las mismas jugadas.
import { Tablero } from "./tablero.js";
import { fichaHTML, plural } from "./fichas.js";
import * as P from "./pantallas.js";
import { corchoHTML, tenderHilos, pistas } from "./corcho.js";
import { vitrinaHTML } from "./bombas.js";
import { sonar, empezarMusica, pararMusica, alternarSonido, hayaSonido } from "./sonido.js";
import { decir, callar, hayVoz, vozPuesta, alternarVoz, alCargarVoces } from "./voz.js";
import { guion } from "./guion.js";
import { salaHTML, votosHTML } from "./sala.js";
import { equiposHTML, preguntasHTML } from "./equipos.js";
import { guardarCopia } from "./version.js";
import { ponerMando, esVolver } from "./mando.js";
import { Sala } from "../net/sala.js";
import { RedTele, nuevoCodigo, puedeConectar } from "../net/red.js";
import { crearMotor, Prohibido, VERSION } from "../engine/partida.js";
import * as Q from "../engine/equipos.js";
import { exportarEquipos, importarEquipos, exportarCSV, leerPreguntas, falloDe, juntar } from "../engine/archivos.js";

const $ = (s) => document.querySelector(s);
const CLAVE = "john-snow:equipos", CLAVE_PREGUNTAS = "john-snow:preguntas", CLAVE_VIEJA = "john-snow:partida", SEGUNDOS = 60, CLAVE_SALA = "john-snow:sala", HORAS_SALA = 12;
const traer = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };
const nuevoId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
/** Guarda en el navegador y dice si ha podido. Sin sitio o en modo privado se juega igual, sin guardar. */
const guardar = (clave, dato) => { try { localStorage.setItem(clave, JSON.stringify(dato)); return true; } catch { return false; } };
const leer = (clave) => { try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; } };
/** Excel en Windows guarda los CSV sin UTF-8: si no lo es, se lee con su codificación. */
const leerTexto = (b) => { try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); } };
function descargar(nombre, texto, tipo) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10e3);
}

async function empezar() {
  const [soho, delJuego, base] = await Promise.all([traer("data/soho.json").then((r) => r.json()), traer("data/preguntas.json").then((r) => r.json()), traer("data/soho-base.svg").then((r) => r.text())]);
  // El motor lee siempre de `banco`, así que al añadir preguntas se cambia por dentro.
  let propias = (leer(CLAVE_PREGUNTAS) ?? []).filter((p) => !falloDe(p));
  const banco = juntar(delJuego, propias), motor = crearMotor({ soho, preguntas: banco }), carta = $("#carta");
  const cambiarBanco = (nuevas) => { propias = nuevas; banco.splice(0, Infinity, ...juntar(delJuego, propias)); return guardar(CLAVE_PREGUNTAS, propias); };
  const grupoDe = (id) => { const p = banco.find((x) => x.id === id); return p ? `${p.categoria} ${p.nivel}` : ""; };
  const sePuedeAbrir = (P) => { try { return P.version === VERSION && Boolean(P.usadas && motor.vista(P)); } catch { return false; } };

  // Los equipos y sus partidas. `donde` dice cuál es la partida abierta; `ficha`, lo que enseña la pantalla de equipos.
  let D = Q.vacio(), donde = null, ficha = { equipo: null, aviso: null, borrar: null }, guardaBien = true;
  const guardarEquipos = (N) => { D = N; guardaBien = guardar(CLAVE, D); };
  function cargarEquipos() {
    const x = leer(CLAVE); D = x?.version === Q.VERSION_EQUIPOS && Array.isArray(x.equipos) ? x : Q.vacio();
    // Una partida de una versión anterior del juego, o con una pregunta que ya no existe, no se puede seguir.
    for (const e of D.equipos) e.partidas = e.partidas.filter((p) => sePuedeAbrir(p.G));
    const vieja = leer(CLAVE_VIEJA); // hasta la Fase 5 se guardaba una sola partida, sin equipo
    if (!vieja) return;
    if (sePuedeAbrir(vieja)) { const x = conEquipo(vieja.equipo); guardarEquipos(Q.guardarPartida(x.D, x.id, { id: nuevoId(), G: vieja, ahora: Date.now(), grupoDe })); }
    try { localStorage.removeItem(CLAVE_VIEJA); } catch { /* se intentará la próxima vez */ }
  }
  // `encima` es una pantalla que no depende de la fase: inicio, escena, corcho, clausura, historia o plano. `paso` es la casa de la escena.
  let G = null, v = null, sel = null, encima = "inicio", cuenta = 0, paso = 0, antes = null, marcador = "";
  // La sala de móviles, si está abierta. `red` es el estado de la conexión; `quien`, lo que votó cada persona en la última pregunta.
  let sala = null, red = null, codigo = "", estadoRed = "", quien = [], finReloj = 0;
  const VACIA = { casos: [], abasto: {}, clausuradas: {}, cartas: [] };
  const tablero = new Tablero({ caja: $("#plano"), soho, base, alElegir: (s, conTeclas) => {
    sel = s; pintarHoja(); $("#ficha").scrollTop = 0;
    // Con el mando, después de elegir en el plano toca decidir: el foco pasa a la acción que sirve para eso.
    if (conTeclas) $(`#acciones [data-hacer=${s.tipo === "fuente" ? "pedirClausura" : "abasto"}]:not(:disabled)`)?.focus();
  } });
  // Lo que ofrece el navegador: instalar el juego y cambiar a una versión nueva. Solo se enseña en la portada.
  let instalacion = null, actualizar = null;

  const calleElegida = () => {
    const id = sel?.tipo === "calle" ? sel.id : sel?.tipo === "casa" ? soho.domicilios.find((d) => d.id === sel.id).calle : null;
    return id && { id, nombre: soho.calles.find((c) => c.id === id).nombre, vista: id in v.abasto };
  };
  const fuenteElegida = () => (sel?.tipo === "fuente" ? { ...soho.fuentes.find((f) => f.id === sel.id), cerrada: sel.id in v.clausuradas } : null);
  // Al terminar, el plano enseña la verdad: todas las muertes, todas las calles y la fuente contaminada.
  const enPlano = () => (!v ? VACIA : v.fin ? { ...v, casos: v.fin.casos, abasto: v.fin.abasto, culpable: v.fin.fuente } : v);

  function pintarHoja() {
    const jugando = v && encima !== "inicio";
    const n = sala?.conectados.length ?? 0;
    // Con el reloj en marcha tampoco se abre la sala, por lo mismo que el corcho.
    $("#abrir-sala").hidden = !sala; $("#abrir-sala").disabled = Boolean(jugando && v.fase === "pregunta"); $("#abrir-sala").textContent = sala ? `Sala ${codigo}, ${n} ${n === 1 ? "móvil" : "móviles"}` : "";
    $("#lugar").textContent = jugando ? `Equipo ${v.equipo}` : "Soho, Londres, 1854";
    $("#salir").hidden = !jugando; $("#instalar").hidden = jugando || !instalacion; $("#novedad").hidden = jugando || !actualizar;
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
  function pintarVoz() {
    const si = vozPuesta(), b = $("#voz");
    b.hidden = !hayVoz() || !hayaSonido(); // sin sonido no hay nada que elegir
    b.setAttribute("aria-pressed", si); b.title = si ? "Quitar la voz" : "Leer en voz alta";
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.500h16v11h-9l-4.500 4v-4H4Z${si ? "M8 8.500h8M8 11.500h5" : "M9.500 7.500l5 5M14.500 7.500l-5 5"}"/></svg>`;
  }
  /** Lee en voz alta lo que cuenta la pantalla. Las preguntas no se leen. */
  const leerEnVoz = (retraso) => { if (hayaSonido() && v && (!encima || encima === "escena") && !document.hidden) decir(guion(encima ?? v.fase, v, soho, paso), retraso); };
  function pintarCompleta() {
    const si = Boolean(document.fullscreenElement), b = $("#completa");
    // Instalado ya se abre sin las barras del navegador.
    b.hidden = !document.fullscreenEnabled || (!si && matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches);
    b.title = si ? "Salir de la pantalla completa" : "Pantalla completa"; b.setAttribute("aria-pressed", si);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${si ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"}"/></svg>`;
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
    clearInterval(cuenta); callar();
    if (!encima && v.fase === "pregunta") empezarMusica(); else pararMusica();
    const html = encima === "inicio" ? inicio() : encima === "corcho" ? corchoHTML(v, soho) : encima === "sala" ? panelSala() : encima === "equipos" ? equiposHTML({ equipos: Q.recientes(D), elegido: Q.equipoDe(D, ficha.equipo), banco, borrar: ficha.borrar, aviso: ficha.aviso ?? (guardaBien ? null : { mal: true, texto: "Este navegador no deja guardar. Al cerrar la página se perderán los equipos: guardadlos en un archivo." }) }) : encima === "preguntas" ? preguntasHTML({ banco, propias: propias.length, aviso: ficha.aviso }) : encima === "escena" ? P.escenaHTML(v, soho, paso) : encima === "clausura" ? P.clausuraHTML(v, fuenteElegida()) : encima === "historia" ? P.historiaHTML() : encima === "plano" ? ""
      : { categoria: () => P.categoriaHTML(v), nivel: () => P.nivelHTML(v), pregunta: () => P.preguntaHTML(v), respuesta: () => P.conCarta(P.preguntaHTML(v), v, soho), acciones: () => "", parte: () => P.parteHTML(v), fin: () => P.finHTML(v, soho, Q.estadisticas(Q.equipoDe(D, donde.equipo), banco)) }[v.fase]();
    carta.classList.toggle("corcho", encima === "corcho"); carta.classList.toggle("con-estampa", ["escena", "clausura"].includes(encima)); carta.hidden = !html; carta.innerHTML = html; carta.scrollTop = 0;
    // En pantallas estrechas la carta tapa el botón de salir de la hoja, así que lleva el suyo.
    if (html && !encima && v.fase !== "fin") carta.insertAdjacentHTML("beforeend", '<p class="solo-estrecha"><button type="button" class="leve" data-hacer="salir">Salir de la partida</button></p>');
    if (html) carta.focus({ preventScroll: true });
    if (encima === "corcho") { tenderHilos(carta); document.fonts?.ready.then(() => encima === "corcho" && tenderHilos(carta)); }
    if (!encima && v.fase === "respuesta") for (const [i, nombres] of quien.entries()) if (nombres.length) { const s = document.createElement("small"); s.textContent = nombres.join(", "); carta.querySelectorAll(".opciones button > span:nth-child(2)")[i].append(s); }
    finReloj = 0; if (!encima && v.fase === "pregunta" && v.reloj) contar();
    pintarVotos();
  }
  /** Lo que necesita la portada, en la tele y en el móvil del portavoz. */
  const portada = () => ({
    equipos: Q.recientes(D).slice(0, 6).map((e) => ({ id: e.id, nombre: e.nombre, ...e.config })),
    guardadas: Q.aMedias(D).slice(0, 4).map((p) => ({ id: p.id, equipo: p.equipo.nombre, dia: p.G.ronda })),
  });
  const inicio = () => P.inicioHTML(portada(), { movil: !puedeConectar() ? "" : sala ? "Ver la sala" : "Jugar con móviles" });
  function contar() {
    const fin = finReloj = Date.now() + SEGUNDOS * 1000, reloj = $("#reloj"); let ultimo = SEGUNDOS;
    const paso = () => {
      const s = Math.max(0, (fin - Date.now()) / 1000);
      P.ponerReloj(reloj, s, SEGUNDOS);
      if (Math.ceil(s) !== ultimo) { ultimo = Math.ceil(s); if (s) { sonar(ultimo % 2 ? "tic" : "tac"); if (s <= 10) sonar(ultimo % 2 ? "tac" : "tic", 0.5); } }
      if (!s) { const voto = sala?.ganadora(); if (voto) sonar("timbre"); jugar(voto ?? { tipo: "responder", opcion: null }); }
    };
    cuenta = setInterval(paso, 100); paso();
  }

  function pintar() { tablero.pintar(encima === "inicio" ? VACIA : enPlano()); pintarHoja(); pintarCarta(); }
  function jugar(accion) {
    if (accion.tipo === "responder") quien = sala ? [0, 1, 2, 3].map((o) => sala.quienes((a) => a.opcion === o)) : [];
    try { G = motor.aplicar(G, { ...accion, id: nuevoId() }); } catch (e) { if (!(e instanceof Prohibido)) throw e; $("#ficha").insertAdjacentHTML("afterbegin", '<div class="aviso"></div>'); $("#ficha .aviso").textContent = e.message; return; }
    v = motor.vista(G); encima = ["caso", "abasto", "medida", "clausurar"].includes(accion.tipo) ? "escena" : null; paso = 0; apuntar(); pintar(); ambientar(accion); leerEnVoz();
    if (accion.tipo === "caso") tablero.elegir({ tipo: "casa", id: v.ultimo.casas[0] }, true);
    if (v.fase === "fin") tablero.elegir({ tipo: "fuente", id: v.fin.fuente });
    sala?.nuevaDecision();
  }
  function entrar(partida) { G = partida; v = motor.vista(G); sel = null; encima = null; apuntar(); tablero.elegir(null); tablero.zoom(0); pintar(); sala?.nuevaDecision(); despierta(); leerEnVoz(); }
  /** Guarda la partida abierta en su equipo. */
  function apuntar() { if (donde && Q.equipoDe(D, donde.equipo)) guardarEquipos(Q.guardarPartida(D, donde.equipo, { id: donde.partida, G, ahora: Date.now(), grupoDe })); }
  /** El equipo con ese nombre, creado si hace falta. */
  function conEquipo(nombre) {
    const e = Q.porNombre(D, nombre); if (e) return { D, id: e.id };
    const id = nuevoId(); return { D: Q.crearEquipo(D, { id, nombre, ahora: Date.now() }), id };
  }
  /** Empieza una partida. Lanza `Prohibido` si no se puede. */
  function empezarPartida({ idEquipo, equipo, nivel, dificultad, reloj }) {
    const x = Q.equipoDe(D, idEquipo) ? { D, id: idEquipo } : conEquipo(equipo), e = Q.equipoDe(x.D, x.id);
    if (e.partidas.length >= Q.MAX_PARTIDAS) throw new Prohibido(`${e.nombre} ya tiene ${Q.MAX_PARTIDAS} partidas a medias. Borrad una en «Equipos y preguntas», en la tele.`);
    const nueva = motor.crear({ equipo: e.nombre, nivel, dificultad, reloj: Boolean(reloj), exposicion: Q.exposicionDe(e) });
    guardarEquipos(x.D); donde = { equipo: x.id, partida: nuevoId() }; entrar(nueva);
  }
  function retomar(id) {
    const p = Q.aMedias(D).find((x) => x.id === id); if (!p) return pintarCarta();
    donde = { equipo: p.equipo.id, partida: id }; entrar(p.G);
  }

  // ---- Sala de móviles
  // Pantallas que solo son de la tele: mientras están abiertas, los móviles siguen donde estaban.
  const CAPAS = ["corcho", "sala", "equipos", "preguntas"];
  const abrirCapa = (cual) => { if (!CAPAS.includes(encima)) antes = encima; encima = cual; pintarCarta(); };
  /** Lo que ven los móviles y en qué punto está la partida. */
  function situacion() {
    const c = CAPAS.includes(encima) ? antes : encima, fase = c === "inicio" || !v ? "inicio" : c === "escena" ? "escena" : v.fase;
    const s = { fase, dia: fase === "inicio" ? 1 : v.dia, vista: fase === "inicio" ? null : v, queda: finReloj ? Math.max(0, finReloj - Date.now()) : null };
    return ["inicio", "fin"].includes(fase) ? { ...s, ...portada() } : s;
  }
  const juego = {
    situacion, jugar, nueva: empezarPartida, probar: (accion) => { motor.aplicar(G, accion); }, retomar,
    seguir: () => { if (situacion().fase !== "escena") return jugar({ tipo: "continuar" }); encima = "escena"; pedir.seguirEscena(); },
    // Sin repintar la pregunta, para que el reloj no vuelva a empezar.
    marcar: (fuente, marca) => { if (!G) return; G = motor.aplicar(G, { tipo: "marcar", fuente, marca }); v = motor.vista(G); apuntar(); if (encima === "corcho") pintarCarta(); sala.emitir(); },
    corcho: () => { if (v && !["inicio", "pregunta"].includes(situacion().fase)) pedir.corcho(); },
  };
  const urlMovil = () => { const u = new URL("movil.html", location.href), p = new URLSearchParams(location.search).get("peer"); u.search = `?sala=${codigo}${p ? `&peer=${encodeURIComponent(p)}` : ""}`; return u.href; };
  const panelSala = () => salaHTML({ codigo, url: urlMovil(), red: estadoRed, jugadores: sala.jugadores(), jugando: Boolean(v && antes !== "inicio") });
  function abrirSala(guardada) {
    codigo = guardada?.codigo ?? nuevoCodigo();
    sala = new Sala({ miembros: guardada?.miembros, juego, enviar: (t, m) => red.enviar(t, m), alCambiar: () => { guardarSala(); pintarSala(); } });
    conectarSala();
  }
  function conectarSala() {
    red?.cerrar(); estadoRed = "abriendo"; for (const m of sala.miembros) m.conectado = false;
    const estado = (e) => { estadoRed = e; pintarSala(); };
    red = new RedTele({ codigo, alAbrir: () => estado("abierta"), alFallar: estado, alEntrar: (t, n) => (sala ? sala.entrar(t, n) : "La sala se ha cerrado."), alSalir: (t) => sala?.salir(t), alMensaje: (t, m) => sala?.recibir(t, m) });
    red.abrir(); pintarSala(); despierta();
  }
  function guardarSala() { try { localStorage.setItem(CLAVE_SALA, JSON.stringify({ codigo, hora: Date.now(), miembros: sala.miembros.map(({ token, nombre }) => ({ token, nombre })) })); } catch { /* sin guardar: al recargar habrá que abrir otra */ } }
  /** Que la tele no se apague mientras se juega. */
  function despierta() { if ((sala || donde) && !document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); }
  function pintarSala() {
    pintarHoja();
    if (encima === "sala") { if (sala) carta.innerHTML = panelSala(); }
    pintarVotos();
  }
  /** En una carta, los votos van al pie; al elegir acciones, sobre el plano. */
  function pintarVotos() {
    const dentro = Boolean(encima === null && !carta.hidden), html = sala && (encima === null || encima === "plano") && v ? votosHTML(sala.votacion(), sala.jugadores().filter((m) => m.conectado), soho) : "";
    carta.querySelector(".votos")?.remove();
    if (dentro && html) carta.insertAdjacentHTML("beforeend", `<div class="votos">${html}</div>`);
    $("#votos").hidden = dentro || !html; $("#votos").innerHTML = dentro ? "" : html;
  }

  const pedir = {
    nueva: () => { try { empezarPartida(P.leerNueva($("#nueva"))); } catch (e) { if (!(e instanceof Prohibido)) throw e; avisarEnEquipos(e.message); } },
    retomar: (b) => retomar(b.dataset.partida),
    elegirCategoria: (b) => jugar({ tipo: "elegirCategoria", categoria: b.dataset.categoria }),
    elegirNivel: (b) => jugar({ tipo: "elegirNivel", nivel: b.dataset.nivel }),
    responder: (b) => jugar({ tipo: "responder", opcion: +b.dataset.opcion }),
    continuar: () => jugar({ tipo: "continuar" }), caso: () => jugar({ tipo: "caso" }), terminarDia: () => jugar({ tipo: "terminarDia" }),
    abasto: () => jugar({ tipo: "abasto", calle: calleElegida().id }), medida: (b) => jugar({ tipo: "medida", cual: b.dataset.cual }),
    seguirEscena: () => {
      if (v.ultimo.tipo === "caso" && ++paso < v.ultimo.casas.length) { tablero.elegir({ tipo: "casa", id: v.ultimo.casas[paso] }, true); pintarCarta(); return leerEnVoz(200); }
      encima = null; pintar(); $("#acciones button:not(:disabled)")?.focus({ preventScroll: true }); sala?.nuevaDecision();
    },
    sonido: () => { alternarSonido(); pintarSonido(); pintarVoz(); if (!hayaSonido()) callar(); if (hayaSonido() && v && !encima && v.fase === "pregunta") empezarMusica(); },
    voz: () => { alternarVoz(); pintarVoz(); leerEnVoz(0); },
    corcho: () => { if (encima === "corcho") return pedir.cerrarCorcho(); abrirCapa("corcho"); },
    sala: () => { if (!sala) abrirSala(); abrirCapa("sala"); },
    reabrirSala: () => { if (estadoRed === "ocupado") codigo = nuevoCodigo(); conectarSala(); },
    quitar: (b) => sala.quitar(b.dataset.token),
    cerrarSala: () => {
      for (const m of sala.miembros) red.enviar(m.token, { t: "rechazo", motivo: "La sala se ha cerrado." });
      const r = red; setTimeout(() => r.cerrar(), 500); // para que llegue el aviso
      sala.cerrar(); sala = red = null; try { localStorage.removeItem(CLAVE_SALA); } catch { /* nada que borrar */ }
      encima = antes; pintar();
    },
    cerrarCorcho: () => { encima = antes; pintar(); },
    verFuente: (b) => { const id = b.dataset.fuente; pedir.cerrarCorcho(); tablero.elegir({ tipo: "fuente", id }, true); },
    pedirClausura: () => { encima = "clausura"; pintarCarta(); }, cerrarCarta: () => { encima = null; pintar(); }, clausurar: () => jugar({ tipo: "clausurar", fuente: sel.id }),
    verPlano: () => { encima = "plano"; pintar(); }, historia: () => { encima = "historia"; pintarCarta(); }, volverFin: () => { encima = null; pintar(); },
    equipos: () => { ficha = { ...ficha, equipo: Q.equipoDe(D, ficha.equipo)?.id ?? Q.recientes(D)[0]?.id, aviso: null, borrar: null }; abrirCapa("equipos"); },
    preguntas: () => { ficha.aviso = null; abrirCapa("preguntas"); }, volverInicio: () => pedir.cerrarCorcho(),
    verEquipo: (b) => mostrar({ equipo: b.dataset.equipo, borrar: null, aviso: null }), pedirBorrar: (b) => mostrar({ borrar: b.dataset.que }), noBorrar: () => mostrar({ borrar: null }),
    borrarPartida: (b) => { guardarEquipos(Q.borrarPartida(D, ficha.equipo, b.dataset.partida, Date.now(), grupoDe)); mostrar({ borrar: null, aviso: { texto: "Partida borrada." } }); },
    borrarEquipo: () => { guardarEquipos(Q.borrarEquipo(D, ficha.equipo)); mostrar({ equipo: Q.recientes(D)[0]?.id, borrar: null, aviso: { texto: "Equipo borrado." } }); },
    exportarEquipos: () => descargar(`john-snow-equipos-${hoy()}.json`, exportarEquipos(D.equipos), "application/json"),
    exportarPreguntas: () => descargar("john-snow-preguntas.json", JSON.stringify(banco, null, 1), "application/json"),
    exportarCSV: () => descargar("john-snow-preguntas.csv", exportarCSV(banco), "text/csv"),
    quitarPropias: () => { cambiarBanco([]); quitarRotas(); mostrar({ aviso: { texto: "Quedan solo las preguntas del juego." } }); },
    completa: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); },
    instalar: async () => { const i = instalacion; instalacion = null; await i.prompt(); pintarHoja(); }, actualizar: () => actualizar(),
    salir: () => { encima = "inicio"; donde = null; sel = null; tablero.elegir(null); pintar(); sala?.nuevaDecision(); },
  };
  const hoy = () => new Date().toLocaleDateString("sv"); // año-mes-día
  const mostrar = (cambios) => { Object.assign(ficha, cambios); pintarCarta(); sala?.emitir(); };
  const avisarEnEquipos = (texto) => { pedir.equipos(); mostrar({ aviso: { mal: true, texto } }); };
  /** Las partidas a medias que se han quedado sin su pregunta no se pueden seguir. */
  const quitarRotas = () => guardarEquipos({ ...D, equipos: D.equipos.map((e) => ({ ...e, partidas: e.partidas.filter((p) => sePuedeAbrir(p.G)) })) });
  const abrirArchivo = {
    importarEquipos(texto) {
      const { D: N, resumen: r } = importarEquipos(D, texto, sePuedeAbrir); guardarEquipos(N);
      const partes = [[r.nuevos, "nuevo", "nuevos"], [r.actualizados, "puesto al día", "puestos al día"], [r.iguales, "sin cambios", "sin cambios"]].filter(([n]) => n).map(([n, a, b]) => plural(n, a, b));
      return { equipo: Q.equipoDe(D, ficha.equipo)?.id ?? Q.recientes(D)[0]?.id, aviso: { texto: `Equipos: ${partes.join(", ") || "ninguno"}.${r.perdidas ? ` No se han podido traer ${plural(r.perdidas, "partida", "partidas")} a medias.` : ""}` } };
    },
    importarPreguntas(texto) {
      const { buenas, fallos } = leerPreguntas(texto), delBanco = new Map(banco.map((p) => [p.id, JSON.stringify(p)]));
      // Quien edita el CSV del juego lo trae entero: solo cuentan las que han cambiado.
      const nuevas = buenas.filter((p) => !(delBanco.has(p.id) && iguales(p, JSON.parse(delBanco.get(p.id))))), bien = cambiarBanco(juntar(propias, nuevas)); quitarRotas();
      return { aviso: { mal: !bien || (!nuevas.length && fallos.length > 0), texto: `${nuevas.length === 1 ? "Una pregunta añadida o cambiada" : `${nuevas.length} preguntas añadidas o cambiadas`}.${bien ? "" : " No caben en este navegador: se perderán al cerrar la página."}${fallos.length ? ` ${fallos.length === 1 ? "Una tiene un fallo y no se ha añadido" : `${fallos.length} tienen fallos y no se han añadido`}:` : ""}`, lista: fallos.slice(0, 8) } };
    },
  };
  const iguales = (a, b) => ["categoria", "nivel", "dificultad", "enunciado", "explicacion", "fuente", "estado"].every((k) => a[k] === b[k]) && a.respuestas[a.correcta] === b.respuestas[b.correcta] && a.respuestas.every((r) => b.respuestas.includes(r)) && a.etiquetas.join() === b.etiquetas.join();
  carta.addEventListener("change", async (e) => {
    if (e.target.name === "idEquipo") return P.ponerEquipo(e.target);
    const que = e.target.dataset.abrir, archivo = e.target.files?.[0]; if (!que || !archivo) return;
    let r; try { r = abrirArchivo[que](leerTexto(await archivo.arrayBuffer())); } catch (x) { if (!(x instanceof Q.NoSePuede)) throw x; r = { aviso: { mal: true, texto: x.message } }; }
    mostrar(r);
  });
  carta.addEventListener("submit", (e) => {
    e.preventDefault(); if (e.target.id !== "renombrar") return;
    try { guardarEquipos(Q.renombrar(D, ficha.equipo, new FormData(e.target).get("nombre"), Date.now())); mostrar({ aviso: { texto: "Nombre cambiado." } }); } catch (x) { if (!(x instanceof Q.NoSePuede)) throw x; mostrar({ aviso: { mal: true, texto: x.message } }); }
  });
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-hacer]"); if (b && !b.disabled) pedir[b.dataset.hacer](b); });
  $("#salir").onclick = pedir.salir;
  carta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.name === "equipo") { e.preventDefault(); return pedir.nueva(); }
    if (e.target.matches("input, select")) return;
    const n = "1234".indexOf(e.key);
    if (n >= 0 && v?.fase === "pregunta" && !encima) carta.querySelector(`[data-opcion="${n}"]`).click();
    // Donde solo cabe seguir, vale con pulsar OK sin buscar el botón. Una tecla mantenida no cuenta.
    if (e.key === "Enter" && e.target === carta && !e.repeat && (encima === "escena" || (!encima && ["respuesta", "parte"].includes(v.fase)))) { e.preventDefault(); carta.querySelector(".fuerte").click(); }
  });
  // La tecla de volver cierra lo que está delante. Si no hay nada, lleva a las acciones.
  document.addEventListener("keydown", (e) => {
    if (!esVolver(e)) return;
    const cerrar = CAPAS.includes(encima) ? pedir.cerrarCorcho : { clausura: pedir.cerrarCarta, historia: pedir.volverFin, plano: pedir.volverFin }[encima];
    if (cerrar) { e.preventDefault(); return cerrar(); }
    if (carta.hidden) { e.preventDefault(); $("#acciones button:not(:disabled)")?.focus(); }
  });
  ponerMando({ plano: $("#plano"), carta, hoja: $("#hoja"), tablero });
  document.addEventListener("fullscreenchange", pintarCompleta); pintarCompleta();
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalacion = e; pintarHoja(); });
  addEventListener("appinstalled", () => { instalacion = null; pintarHoja(); navigator.storage?.persist?.().catch(() => {}); }); // que el navegador no borre los equipos
  guardarCopia((cambiar) => { actualizar = cambiar; pintarHoja(); });
  addEventListener("resize", () => encima === "corcho" && tenderHilos(carta));
  // Al cambiar de pestaña o apagar la pantalla, la música se calla.
  document.addEventListener("visibilitychange", () => { if (document.hidden) { callar(); return pararMusica(); } despierta(); if (v && !encima && v.fase === "pregunta") empezarMusica(); });
  // Si el juego está abierto en otra pestaña, no se pisan los equipos.
  addEventListener("storage", (e) => { const x = e.key === CLAVE && leer(CLAVE); if (x) D = x; });
  pintarSonido(); pintarVoz(); alCargarVoces(pintarVoz); cargarEquipos();
  // Si la tele se recarga, la sala vuelve con el mismo código y los móviles entran solos.
  let anterior = null; try { anterior = JSON.parse(localStorage.getItem(CLAVE_SALA)); } catch { /* como si no hubiera */ }
  if (puedeConectar() && anterior?.codigo && Date.now() - anterior.hora < HORAS_SALA * 3600e3) abrirSala(anterior);
  pintar();
}

empezar().catch((e) => { console.error(e); $("#ficha").innerHTML = "<h2>No se ha podido cargar el juego</h2><p>Comprueba la conexión y vuelve a abrir la página.</p><p class=\"tenue\"></p>"; $("#ficha .tenue").textContent = e.message; });
