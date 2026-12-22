// El móvil: enseña lo que manda la tele y le envía votos. No conoce las reglas ni guarda la partida.
import { RedMovil, normalizarCodigo, nuevoToken } from "../net/red.js";
import { SE_VOTA } from "../net/sala.js";
import { CATEGORIAS, NOMBRE_CATEGORIA, NOMBRE_NIVEL, MARCAS, REGLAS } from "../engine/reglas.js";
import { esc, corto, plural, cartaHTML, fichaHTML } from "./fichas.js";
import { MEDIDAS, inicioHTML, nuevaHTML, ponerEquipo, leerNueva } from "./pantallas.js";
import { COLOR, bombaSVG } from "./bombas.js";
import { icono } from "./estampas.js";
import { textoAccion } from "./sala.js";
import { ponerAlDia } from "./version.js";

const $ = (s) => document.querySelector(s), CLAVE = "john-snow:movil";
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) ?? {}; } catch { return {}; } };
const guardar = (d) => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin guardar: al recargar pedirá el nombre */ } };
const boton = (hacer, texto, extra = "") => `<button type="button" data-hacer="${hacer}" ${extra}>${texto}</button>`;

// `S` es el último estado recibido; `sub`, la lista abierta dentro de las acciones: una calle o una fuente por elegir, o una clausura por confirmar.
let soho = null, red = null, S = null, pestana = "jugar", sub = null, abierta = null, fin = 0, escrito = "", cortado = false, avisando = 0;

// ---- Entrar
const deEnlace = normalizarCodigo(new URLSearchParams(location.search).get("sala"));
function entrada(motivo = "") {
  red?.cerrar(); red = S = null; cortado = false;
  poner(`<h2>Entrar en la sala</h2>${motivo ? `<p class="rojo"><b>${esc(motivo)}</b></p>` : ""}<div class="bloque">
    <label class="campo">Código de la sala, el que sale en la tele<input id="clave" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(deEnlace || leer().codigo || "")}"></label>
    <label class="campo">Tu nombre<input id="nombre" maxlength="14" autocomplete="given-name" value="${esc(leer().nombre ?? "")}"></label>${boton("entrar", "Entrar", 'class="fuerte"')}</div>`);
  marco();
}
function conectar(codigo, nombre) {
  const d = leer(), token = d.token ?? nuevoToken();
  guardar({ codigo, nombre, token, dentro: true });
  poner(`<h2>Sala ${esc(codigo)}</h2><p>Buscando la tele…</p>${boton("salir", "Cancelar")}`);
  red = new RedMovil({ codigo, nombre, token,
    alMensaje: (m) => {
      if (m.t === "estado") recibir(m);
      else if (m.t === "aviso") avisar(m.texto);
      else if (m.t === "rechazo") { guardar({ ...leer(), dentro: false }); entrada(m.motivo); }
    },
    alEstado: (e) => {
      cortado = e !== "conectado"; const c = $("#corte"); c.hidden = !cortado;
      c.textContent = { "sin-sala": `No encuentro la sala ${codigo}. Comprueba el código y que la tele tenga el juego abierto.`, "sin-red": "No hay conexión a internet. Lo sigo intentando…", cortado: "Se ha cortado la conexión con la tele. Volviendo a entrar…" }[e] ?? "";
    } });
  red.abrir();
}
function recibir(m) {
  const otra = !S || S.decision !== m.decision;
  S = m; fin = m.queda === null ? 0 : Date.now() + m.queda;
  if (otra) { sub = null; if (SE_VOTA[m.fase]) navigator.vibrate?.(40); }
  pintar(otra && pestana === "jugar");
}

// ---- Pintar
/** Solo toca la página si algo cambia, para no borrar lo que se está escribiendo. */
function poner(html, arriba = true) { if (html !== escrito) $("#hoja-movil").innerHTML = escrito = html; if (arriba) $("#hoja-movil").scrollTop = 0; }
function marco() {
  const v = S?.vista, r = $("#resumen"), p = $("#pestanas"); r.hidden = !S; p.hidden = !v; if (!S) $("#corte").hidden = !cortado;
  if (S) r.innerHTML = `<p><span><b>${esc(S.yo)}</b>${S.portavoz ? ", portavoz" : ""}</span><span>${v ? `Día ${v.dia} de ${v.dias}` : "John Snow"}</span></p>${v ? `<p class="cuentas"><span><b>${v.muertes}</b> de ${v.limiteMuertes} fallecidos</span><span><b>${v.enfermos}</b> enfermos</span><span><b>${v.dinero} £</b></span></p>` : ""}`;
  p.innerHTML = ["jugar", "pistas", "cuaderno"].map((x) => boton("pestana", x === "jugar" && pestana !== x && SE_VOTA[S?.fase] && !S.voto ? "Votar" : x[0].toUpperCase() + x.slice(1), `data-cual="${x}"${x === pestana ? ' aria-current="page"' : ""}`)).join("");
}
function pintar(arriba = false) {
  if (!S) return;
  if (!S.vista) pestana = "jugar";
  marco(); poner({ jugar, pistas, cuaderno }[pestana](), arriba); reloj();
}
function reloj() {
  const q = $("#queda"); if (!q) return;
  const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); q.textContent = fin ? `${s} s` : ""; q.classList.toggle("prisa", Boolean(fin) && s <= 10);
}
setInterval(reloj, 250);

const jefe = () => S.jugadores.find((j) => j.portavoz)?.nombre ?? "";
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const apoyos = (accion) => S.votacion?.propuestas.find((p) => igual(p.accion, accion))?.nombres ?? [];
/** Botón que vota. Si ya es mi voto, lo retira. */
const voto = (accion, dentro, { no = "" } = {}) => {
  const a = apoyos(accion), mia = igual(S.voto, accion);
  return boton("votar", `${dentro}${a.length ? `<small>${a.map(esc).join(", ")}</small>` : ""}`, `data-accion="${esc(JSON.stringify(accion))}" class="${mia ? "mia" : ""}" aria-pressed="${mia}"${no ? " disabled" : ""}`);
};
function pie() {
  const { faltan, han, cerrando } = S.votacion;
  const como = cerrando ? "Habéis votado todos. Se cierra la votación…" : !han.length ? "Nadie ha votado todavía." : `Falta por votar: ${faltan.map(esc).join(", ")}.`;
  return S.jugadores.filter((j) => j.conectado).length < 2 ? "" : `<div class="pie"><p>${como}</p>${S.portavoz ? boton("cerrar", "Cerrar la votación ya", han.length ? "" : "disabled") : `<p class="tenue">Si hay empate, decide ${esc(jefe())}.</p>`}</div>`;
}
const seguir = (texto) => (S.portavoz ? boton("seguir", texto, 'class="fuerte"') : `<p class="tenue">${esc(jefe())} pasa a lo siguiente.</p>`);

function jugar() {
  const v = S.vista, q = v?.pregunta;
  switch (S.fase) {
    case "inicio": return S.portavoz ? inicioHTML(S) : `<h2>Ya estás en la sala</h2><p>${esc(jefe())} prepara la partida en su móvil. También se puede empezar desde la tele.</p>`;
    case "categoria": return `<p class="tenue">Pregunta ${v.turno} de ${v.turnos}</p><h2>¿De qué queréis la pregunta?</h2><div class="lista">${CATEGORIAS.map((c) => {
      const p = v.progreso[c];
      return voto({ tipo: "elegirCategoria", categoria: c }, `<i class="color" style="background:${COLOR[c]}"></i><span>${NOMBRE_CATEGORIA[c]}</span><span>${p.bomba ? "Conseguida, 3 £" : p.prueba ? "<b>Prueba: una bomba</b>" : `${p.aciertos} de ${REGLAS.aciertosHito}, 3 £`}</span>`);
    }).join("")}</div>${pie()}`;
    case "nivel": return `<p>${NOMBRE_CATEGORIA[v.pendiente]}</p><h2>¿Para quién es la pregunta?</h2><div class="niveles">${voto({ tipo: "elegirNivel", nivel: "nino" }, "<b>Niño</b><span>De 12 a 16 años</span>")}${voto({ tipo: "elegirNivel", nivel: "adulto" }, "<b>Adulto</b><span>Más difícil</span>")}</div>${pie()}`;
    case "pregunta": return `<div class="tiempo"><p><i class="color" style="background:${COLOR[q.categoria]}"></i>${NOMBRE_CATEGORIA[q.categoria]}${v.nivel === "familiar" ? `, ${NOMBRE_NIVEL[q.nivel]}` : ""}${q.prueba ? ". Prueba por la bomba" : ""}</p><b id="queda"></b></div><h2>${esc(q.enunciado)}</h2><div class="lista">${q.opciones.map((o, i) => voto({ tipo: "responder", opcion: i }, `<b>${"ABCD"[i]}</b><span>${esc(o)}</span>`)).join("")}</div>${pie()}`;
    case "respuesta": return `<h2>${q.acierto ? (q.prueba ? `¡Conseguís la bomba de ${NOMBRE_CATEGORIA[q.categoria]}!` : `Acierto: ${q.premio} £ más`) : q.elegida === null ? "Se acabó el tiempo" : "No era esa"}</h2><p>${esc(q.enunciado)}</p><p class="grande"><b>${esc(q.opciones[q.correcta])}</b></p><p>${esc(q.explicacion)}</p>${q.carta ? `<div class="papel excepcional"><p>${cartaHTML(q.carta, soho)}</p></div>` : ""}${seguir("Continuar")}`;
    case "acciones": return acciones(v);
    case "escena": return `<h2>Mirad la tele</h2><p>${{ caso: "Los vecinos cuentan quién ha muerto.", abasto: "Ya sabéis de dónde bebía la calle.", medida: "Ahí se explica qué cambia desde hoy.", clausura: "Un obrero quita la manivela de la fuente." }[v.ultimo.tipo]}</p>${seguir("Seguir")}`;
    case "parte": return `<p class="tenue">Parte del día ${v.parte.dia}</p><h2>${esc(v.parte.suceso)}</h2><p class="grande">${v.parte.muertes ? `${v.parte.muertes === 1 ? "Ha muerto" : "Han muerto"} <b class="rojo">${plural(v.parte.muertes, "persona", "personas")}</b>.` : "Hoy no ha muerto nadie."} Hay ${plural(v.enfermos, "persona enferma", "personas enfermas")}.</p>${seguir(`Empezar el día ${v.parte.dia + 1}`)}`;
    case "fin": return `<h2>${v.fin.gana ? "Habéis parado el cólera" : "La epidemia ha vencido"}</h2><p>La fuente contaminada era la de <b>${esc(soho.fuentes.find((f) => f.id === v.fin.fuente).nombre)}</b>. El plano resuelto está en la tele.</p>${S.portavoz ? `<hr><h3>Otra partida</h3>${nuevaHTML(S.equipos ?? [])}` : `<p class="tenue">${esc(jefe())} puede empezar otra partida.</p>`}`;
  }
}

function acciones(v) {
  const falta = (coste) => (v.acciones < 1 ? "sin acciones" : v.dinero < coste ? `${coste - v.dinero === 1 ? "falta" : "faltan"} ${coste - v.dinero} £` : ""), c = v.costes;
  const calleDe = new Map(soho.domicilios.map((d) => [d.id, d.calle])), muertes = (id) => v.casos.filter((x) => calleDe.get(x.domicilio) === id).length;
  if (sub?.que === "calle") {
    const l = soho.calles.filter((x) => !(x.id in v.abasto)).map((x) => [x, muertes(x.id)]).sort((a, b) => b[1] - a[1] || a[0].nombre.localeCompare(b[0].nombre, "es"));
    return `<h2>¿Qué calle investigáis?</h2><p>Cuesta ${c.abasto} £ y dice de qué fuentes bebía. Arriba, las que tienen más fallecimientos descubiertos.</p>${boton("volver", "Volver a las acciones")}<div class="lista">${l.map(([x, n]) => voto({ tipo: "abasto", calle: x.id }, `<span>${esc(x.nombre)}</span><span>${n ? plural(n, "fallecimiento", "fallecimientos") : ""}</span>`)).join("")}</div>`;
  }
  if (sub?.que === "fuente") return `<h2>¿Qué fuente clausuráis?</h2>${boton("volver", "Volver a las acciones")}<div class="lista">${soho.fuentes.filter((f) => !(f.id in v.clausuradas)).map((f) => boton("confirmar", `<span>${esc(f.nombre)}</span><span>${v.cuaderno[f.id] ?? ""}</span>`, `data-fuente="${f.id}"`)).join("")}</div>`;
  if (sub?.que === "confirmar") { const f = soho.fuentes.find((x) => x.id === sub.fuente); return `<h2>¿Clausurar la fuente de ${esc(f.nombre)}?</h2><p>Cuesta ${c.clausura} £ y no se puede deshacer. Si os equivocáis, sus vecinos beberán de otras fuentes y la siguiente clausura costará ${REGLAS.coste.recargoClausura} £ más.</p>${boton("votar", "Votar por clausurarla", `class="peligro" data-accion="${esc(JSON.stringify({ tipo: "clausurar", fuente: f.id }))}"`)}${boton("elegirFuente", "Elegir otra")}`; }
  const fila = (accion, que, texto, coste, no = falta(coste)) => voto(accion, `${icono(que)}<span>${texto}</span><span>${no || `${coste} £`}</span>`, { no });
  const lista = (hacer, que, texto, coste, no = falta(coste)) => boton(hacer, `${icono(que)}<span>${texto}</span><span>${no || `${coste} £`}</span>`, no ? "disabled" : "");
  // Las propuestas sobre una calle o una fuente concreta se apoyan desde aquí, sin buscarlas en la lista.
  const concretas = S.votacion.propuestas.filter((p) => ["abasto", "clausurar"].includes(p.accion.tipo));
  return `<h2>${v.acciones ? `Podéis hacer ${plural(v.acciones, "acción", "acciones")} más hoy` : "No quedan acciones hoy"}</h2>${concretas.length ? `<h3>Propuestas</h3><div class="lista">${concretas.map((p) => voto(p.accion, `<span>${esc(textoAccion(p.accion, soho))}</span><span>${igual(S.voto, p.accion) ? "tu voto" : "apoyar"}</span>`)).join("")}</div>` : ""}
    <div class="lista">${fila({ tipo: "caso" }, "caso", "Descubrir fallecimientos", c.caso, v.porDescubrir ? falta(c.caso) : "no quedan")}
    ${lista("elegirCalle", "abasto", "Investigar una calle", c.abasto)}
    ${Object.entries(MEDIDAS).map(([m, t]) => fila({ tipo: "medida", cual: m }, m, `${t}, ${v.niveles[m]} de ${REGLAS.nivelesMax}`, c[m], v.niveles[m] >= REGLAS.nivelesMax ? "al máximo" : falta(c[m]))).join("")}
    ${lista("elegirFuente", "clausura", "Clausurar una fuente", c.clausura, v.bombas < REGLAS.bombasJunta ? `pide ${REGLAS.bombasJunta} bombas` : falta(c.clausura))}
    ${voto({ tipo: "terminarDia" }, "<span>Terminar el día</span>")}</div>${pie()}`;
}

function pistas() {
  const v = S.vista, calleDe = new Map(soho.domicilios.map((d) => [d.id, d.calle])), n = {};
  for (const c of v.casos) n[calleDe.get(c.domicilio)] = (n[calleDe.get(c.domicilio)] ?? 0) + 1;
  const calles = soho.calles.filter((c) => n[c.id] || c.id in v.abasto).sort((a, b) => (n[b.id] ?? 0) - (n[a.id] ?? 0));
  return `<div class="lista bombas-movil"><p class="fila">${CATEGORIAS.map((c) => bombaSVG(c, v.progreso[c].bomba)).join("")}</p></div>${S.portavoz && !["pregunta"].includes(S.fase) ? boton("corcho", "Abrir o cerrar el corcho en la tele") : ""}
    <h2>Cartas de excepción</h2>${v.cartas.map((c) => `<div class="papel excepcional"><p>${cartaHTML(c, soho)}</p></div>`).join("") || '<p class="tenue">Cada bomba de colección os dará una.</p>'}
    <h2>Calles</h2><div class="lista">${calles.map((c) => (c.id === abierta ? `<div class="papel">${fichaHTML({ tipo: "calle", id: c.id }, v, soho)}${boton("abrir", "Cerrar", 'data-calle=""')}</div>` : boton("abrir", `<span>${esc(c.nombre)}</span><span>${n[c.id] ? plural(n[c.id], "fallecimiento", "fallecimientos") : ""}${c.id in v.abasto ? "<br>investigada" : ""}</span>`, `data-calle="${c.id}"`))).join("")}</div>`;
}

function cuaderno() {
  const v = S.vista;
  return `<h2>Cuaderno</h2><p>Marcad lo que sospecháis de cada fuente. Lo ve todo el equipo, también en el corcho de la tele.</p><ul class="marcas">${soho.fuentes.map((f) => {
    const dia = v.clausuradas[f.id], m = v.cuaderno[f.id];
    return `<li><p><b>${esc(f.nombre)}</b>${dia ? `<span class="rojo">Clausurada, día ${dia}</span>` : ""}</p><div class="trio">${MARCAS.map((x) => boton("marcar", x[0].toUpperCase() + x.slice(1), `data-fuente="${f.id}" data-marca="${x}" aria-pressed="${m === x}"`)).join("")}</div></li>`;
  }).join("")}</ul>`;
}

// ---- Tocar
function avisar(texto) { const a = $("#aviso"); a.textContent = texto; a.hidden = false; clearTimeout(avisando); avisando = setTimeout(() => { a.hidden = true; }, 3500); }
const mandar = (t, m = {}) => { if (!red?.enviar({ t, decision: S.decision, ...m })) avisar("No hay conexión con la tele. Espera un momento."); };
const hacer = {
  entrar: () => {
    const codigo = normalizarCodigo($("#clave").value), nombre = $("#nombre").value.trim();
    if (codigo.length !== 4) return avisar("El código tiene cuatro letras.");
    if (!nombre) return avisar("Escribe tu nombre.");
    conectar(codigo, nombre);
  },
  salir: () => { guardar({ ...leer(), dentro: false }); entrada(); },
  votar: (b) => { const accion = JSON.parse(b.dataset.accion); if (igual(accion, S.voto)) mandar("retirar"); else mandar("voto", { accion }); if (sub) { sub = null; pintar(true); } },
  cerrar: () => mandar("cerrar"), seguir: () => mandar("seguir"), corcho: () => mandar("corcho"), retomar: (b) => mandar("retomar", { id: b.dataset.partida }),
  nueva: () => mandar("nueva", { datos: leerNueva($("#nueva")) }),
  marcar: (b) => { const { fuente, marca } = b.dataset; mandar("marcar", { fuente, marca: S.vista.cuaderno[fuente] === marca ? null : marca }); },
  elegirCalle: () => { sub = { que: "calle" }; pintar(true); }, elegirFuente: () => { sub = { que: "fuente" }; pintar(true); },
  confirmar: (b) => { sub = { que: "confirmar", fuente: b.dataset.fuente }; pintar(true); }, volver: () => { sub = null; pintar(true); },
  abrir: (b) => { abierta = b.dataset.calle || null; pintar(); }, pestana: (b) => { pestana = b.dataset.cual; pintar(true); },
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-hacer]"); if (b && !b.disabled) hacer[b.dataset.hacer](b); });
document.addEventListener("submit", (e) => e.preventDefault());
document.addEventListener("keydown", (e) => { if (e.key !== "Enter" || e.target.tagName !== "INPUT") return; e.preventDefault(); if (["clave", "nombre"].includes(e.target.id)) hacer.entrar(); else e.target.blur(); });
/** Que la pantalla no se apague mientras se juega. Al volver de otra aplicación, comprueba la conexión. */
const despierta = () => { if (document.hidden) return; navigator.wakeLock?.request("screen").catch(() => {}); red?.comprobar(); };
document.addEventListener("visibilitychange", despierta); despierta();

(async () => {
  soho = await (await fetch("data/soho.json")).json();
  const d = leer();
  if (d.dentro && d.nombre && (!deEnlace || deEnlace === d.codigo)) conectar(d.codigo, d.nombre); else entrada();
})().catch((e) => { console.error(e); $("#hoja-movil").innerHTML = "<h2>No se ha podido abrir</h2><p>Comprueba la conexión y vuelve a cargar la página.</p>"; });
ponerAlDia();
