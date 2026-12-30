// Pantallas de la partida. Cada función recibe la vista pública y devuelve HTML; no guardan nada.
// Los botones llevan `data-hacer` con el nombre de lo que piden. Lo interpreta ui/app.js.
import { esc, corto, plural, cartaHTML, repartoHTML } from "./fichas.js";
import * as E from "./estampas.js";
import { COLOR, bombaSVG } from "./bombas.js";
import { CATEGORIAS, NOMBRE_CATEGORIA, NOMBRE_NIVEL, REGLAS, EPIDEMIA, DIFICULTADES } from "../engine/reglas.js";

const PUNTOS = { 1: [[0, 0]], 2: [[-9, -9], [9, 9]], 3: [[-9, -9], [0, 0], [9, 9]], 4: [[-9, -9], [9, -9], [-9, 9], [9, 9]], 5: [[-9, -9], [9, -9], [0, 0], [-9, 9], [9, 9]], 6: [[-9, -9], [9, -9], [-9, 0], [9, 0], [-9, 9], [9, 9]] };
export const dadosHTML = (d) => `<span class="dados" role="img" aria-label="Dados: ${d[0]} y ${d[1]}">${d.map((n) => `<svg viewBox="-20 -20 40 40"><rect x="-18" y="-18" width="36" height="36" rx="6"/>${PUNTOS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6"/>`).join("")}</svg>`).join("")}</span>`;
const boton = (hacer, texto, extra = "") => `<button type="button" data-hacer="${hacer}" ${extra}>${texto}</button>`;
const titulo = (t) => `<h2 id="titulo-carta">${t}</h2>`;

function curvaSVG(h, dias) {
  const max = Math.max(20, ...h.map((x) => Math.max(x.muertes, x.enfermos))), X = (i) => 6 + (i * 388) / dias, Y = (m) => 50 - (m / max) * 44;
  const linea = (que) => `<g class="${que}"><path d="M${h.map((x, i) => `${X(i).toFixed(1)} ${Y(x[que]).toFixed(1)}`).join("L")}"/>${h.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x[que]).toFixed(1)}" r="3.4"/>`).join("")}</g>`;
  return `<svg class="curva" viewBox="0 0 400 54" role="img" aria-label="Fallecimientos acumulados: de ${h[0].muertes} a ${h.at(-1).muertes}. Personas enfermas: de ${h[0].enfermos} a ${h.at(-1).enfermos}"><path class="suelo" d="M0 52H400"/>${linea("enfermos")}${linea("muertes")}</svg><p class="leyenda"><span class="enfermos">Personas enfermas</span><span class="muertes">Fallecimientos</span></p>`;
}

/** Reloj de bolsillo. La aguja y el sector rojo los mueve ui/app.js con `ponerReloj`. */
const relojHTML = `<div id="reloj" role="timer" aria-label="Tiempo para responder"><svg viewBox="-60 -78 120 140" aria-hidden="true"><path class="caja" d="M-7-62h14v-7h-14Z"/><circle class="aro" cy="-70" r="7"/><circle class="caja" r="58"/><circle class="esfera" r="50"/><path class="queda"/>${Array.from({ length: 12 }, (_, i) => `<path class="marca" d="M0-47V${i % 3 ? -42 : -37}" transform="rotate(${i * 30})"/>`).join("")}<path class="aguja" d="M-2.5 9L0-41L2.5 9Z"/><circle r="4.5"/></svg><b></b></div>`;
export function ponerReloj(el, segundos, total) {
  const a = (segundos / total) * 2 * Math.PI, x = (44 * Math.sin(a)).toFixed(2), y = (-44 * Math.cos(a)).toFixed(2);
  el.querySelector(".aguja").setAttribute("transform", `rotate(${((a * 180) / Math.PI).toFixed(2)})`);
  el.querySelector(".queda").setAttribute("d", segundos >= total ? "M0-44A44 44 0 1 1-.01-44Z" : `M0 0V-44A44 44 0 ${a > Math.PI ? 1 : 0} 1 ${x} ${y}Z`);
  el.querySelector("b").textContent = `${Math.ceil(segundos)} s`;
  el.classList.toggle("prisa", segundos <= 10);
}

export function estadoHTML(v) {
  const [a, b] = v.historial.slice(-2).map((x) => x.enfermos), rumbo = b === undefined ? "" : b > a ? ", más que ayer" : b < a ? ", menos que ayer" : ", como ayer";
  return `<div class="cifras"><div><span>Fallecimientos</span><p class="rojo">${v.muertes}<small>de ${v.limiteMuertes}</small></p></div><div><span>Día</span><p>${v.dia}<small>de ${v.dias}</small></p></div><div><span>Tesorería</span><p>${v.dinero}<small>£</small></p></div></div>
    <div>${curvaSVG(v.historial, v.dias)}<p>Hay <b>${plural(v.enfermos, "persona enferma", "personas enfermas")}</b>${rumbo}.${v.fin ? "" : ` Con ${v.limiteEnfermos} se pierde.`} ${v.fin ? "El plano enseña todos los fallecimientos." : v.porDescubrir ? `${v.porDescubrir === 1 ? "Queda" : "Quedan"} ${plural(v.porDescubrir, "fallecimiento", "fallecimientos")} sin descubrir.` : "Todos los fallecimientos están en el plano."}</p></div>`;
}

export const MEDIDAS = { higiene: "Mejorar la higiene", asistencia: "Mejorar la asistencia", agua: "Repartir agua limpia" };
/** @param elegido {calle, fuente}: nombres de lo elegido en el plano, si sirve para una acción. */
export function accionesHTML(v, { calle, fuente }) {
  const sinTurno = v.acciones < 1, fila = (hacer, que, texto, coste, impide, extra = "") => {
    const no = impide || (sinTurno ? "sin acciones" : v.dinero < coste ? `${coste - v.dinero === 1 ? "falta" : "faltan"} ${coste - v.dinero} £` : "");
    return boton(hacer, `${E.icono(que)}<span>${texto}</span><span>${no || `${coste} £`}</span>`, `${extra}${no ? " disabled" : ""}`);
  };
  return `<p><b>${v.acciones ? `Podéis hacer ${plural(v.acciones, "acción", "acciones")} más hoy.` : "No quedan acciones hoy."}</b></p>
    ${fila("caso", "caso", "Descubrir fallecimientos", v.costes.caso, v.porDescubrir ? "" : "no quedan")}
    ${fila("abasto", "abasto", calle ? `Investigar ${esc(calle.nombre)}` : "Investigar una calle", v.costes.abasto, !calle ? "elige una calle" : calle.vista ? "ya investigada" : "")}
    ${Object.entries(MEDIDAS).map(([m, t]) => fila("medida", m, `${t} <i class="nivel" aria-label="nivel ${v.niveles[m]} de ${REGLAS.nivelesMax}">${"●".repeat(v.niveles[m])}${"○".repeat(REGLAS.nivelesMax - v.niveles[m])}</i>`, v.costes[m], v.niveles[m] >= REGLAS.nivelesMax ? "al máximo" : "", `data-cual="${m}"`)).join("")}
    ${fila("pedirClausura", "clausura", fuente ? `Clausurar ${esc(corto(fuente.nombre))}` : "Clausurar una fuente", v.costes.clausura, v.bombas < REGLAS.bombasJunta ? `pide ${REGLAS.bombasJunta} bombas` : !fuente ? "elige una fuente" : fuente.cerrada ? "ya clausurada" : "")}
    ${boton("terminarDia", "Terminar el día", 'class="fuerte"')}`;
}

const EFECTO = {
  higiene: (pct) => `Las calles se barren y se retiran los desechos. Desde hoy hay un <b>${pct} % menos de contagios dentro de las casas</b>. No frena los que vienen de la fuente, pero ayuda mucho cuando ya está cerrada.`,
  asistencia: (pct) => `Más médicos visitan a los enfermos. De quienes enfermen desde hoy, morirá un <b>${pct} % menos</b> que sin esta mejora. No evita contagios.`,
  agua: (pct) => `Un carro reparte agua traída de fuera del barrio. Desde hoy hay un <b>${pct} % menos de contagios por beber de la fuente contaminada</b>. Es lo que más frena la epidemia mientras siga abierta.`,
};
/** Escena que se enseña después de cada acción. Al descubrir varios fallecimientos hay una por casa: `paso` dice cuál. */
export function escenaHTML(v, soho, paso = 0) {
  const u = v.ultimo, nombreCalle = (id) => soho.calles.find((c) => c.id === id).nombre;
  const seguir = (texto = "Continuar") => boton("seguirEscena", texto, 'class="fuerte"');
  if (u.tipo === "caso") {
    const c = v.casos.slice(-u.casas.length)[paso], d = soho.domicilios.find((x) => x.id === c.domicilio), casa = { calle: nombreCalle(d.calle), num: d.num }, n = u.casas.length;
    return `${E.interrogatorio(casa)}<div class="cabeza">${titulo(`${esc(casa.calle)}, ${casa.num}`)}${dadosHTML(u.dados)}</div>
      <p>Habla ${E.quienResponde(casa)}: «Aquí vivía <b>${esc(c.nombre)}</b>. Tenía ${plural(c.edad, "año", "años")}${c.oficio ? ` y trabajaba en ${esc(c.oficio)}` : ""}. Murió el día&nbsp;${c.dia}».</p>
      ${n > 1 ? `<p class="tenue">Fallecimiento ${paso + 1} de ${n}</p>` : ""}${seguir(paso + 1 < n ? "Ir a la siguiente casa" : undefined)}`;
  }
  if (u.tipo === "abasto") return `${E.colaDeAgua({ calle: nombreCalle(u.calle) })}${titulo(`De dónde bebía ${esc(nombreCalle(u.calle))}`)}${repartoHTML(v.abasto[u.calle], soho)}${seguir()}`;
  if (u.tipo === "medida") return `${E.medida[u.cual]()}${titulo(`${MEDIDAS[u.cual]}, nivel ${u.nivel} de ${REGLAS.nivelesMax}`)}<p>${EFECTO[u.cual](Math.round(100 * (1 - EPIDEMIA[u.cual] ** u.nivel)))}</p>${seguir()}`;
  const f = soho.fuentes.find((x) => x.id === u.fuente);
  return `${E.clausura({ fuente: f.nombre, cerrada: true })}${titulo(`Fuente de ${esc(f.nombre)}, clausurada`)}<p>Un obrero quita la manivela y ya nadie puede sacar agua. Los próximos partes dirán si era la buena.</p>${seguir()}`;
}

const opcion = (nombre, valor, texto, marcado) => `<label><input type="radio" name="${nombre}" value="${valor}"${marcado ? " checked" : ""}><span>${texto}</span></label>`;
/** Cuántas partidas a medias caben en la portada. El resto está en la pantalla de equipos. */
const EN_PORTADA = 4;
/**
 * La portada. También la enseña el móvil del portavoz.
 * @param equipos [{id, nombre, nivel, dificultad, reloj}], primero el último que jugó
 * @param guardadas [{id, equipo, dia}], partidas a medias
 * @param [tele] textos de los botones que solo tiene la tele: {movil}, vacío si no puede conectar móviles
 */
export function inicioHTML({ equipos = [], guardadas = [] } = {}, tele = null) {
  return `${titulo("Encontrad la fuente contaminada")}<p>El cólera ha llegado al Soho. Responded preguntas para ganar dinero, investigad las muertes y clausurad la fuente correcta antes de que sea tarde.</p>
    ${guardadas.length ? `<h3>Seguir una partida</h3><p class="fila">${guardadas.slice(0, EN_PORTADA).map((g, i) => boton("retomar", `${esc(g.equipo)}, día ${g.dia}`, `data-partida="${esc(g.id)}"${i ? "" : ' class="fuerte"'}`)).join("")}</p><hr>` : ""}
    ${nuevaHTML(equipos, { tele, segunda: guardadas.length > 0 })}`;
}
/** El formulario de una partida nueva. Al elegir un equipo se marcan las opciones de su última partida, con `ponerEquipo`. */
export function nuevaHTML(equipos, { tele = null, segunda = false } = {}) {
  const u = equipos[0] ?? {}, n = u.nivel ?? "adulto", d = u.dificultad ?? "normal", datos = (e) => esc(JSON.stringify([e.nivel, e.dificultad, e.reloj]));
  return `<form id="nueva">${equipos.length ? `<fieldset class="chips"><legend>Equipo</legend>${equipos.slice(0, 6).map((e, i) => `<label><input type="radio" name="idEquipo" value="${esc(e.id)}" data-config="${datos(e)}"${i ? "" : " checked"}><span>${esc(e.nombre)}</span></label>`).join("")}${opcion("idEquipo", "", "Otro equipo", false)}<input class="otro" name="equipo" maxlength="24" autocomplete="off" aria-label="Nombre del equipo nuevo" placeholder="Nombre"></fieldset>` : '<label class="campo">Nombre del equipo<input name="equipo" maxlength="24" autocomplete="off"></label>'}
      <fieldset><legend>Preguntas</legend>${opcion("nivel", "nino", "Niño, de 12 a 16 años", n === "nino")}${opcion("nivel", "adulto", "Adulto", n === "adulto")}${opcion("nivel", "familiar", "Familiar, se elige en cada pregunta", n === "familiar")}</fieldset>
      <fieldset><legend>Dificultad: fallecimientos con los que se pierde</legend>${Object.entries(DIFICULTADES).map(([k, x]) => opcion("dificultad", k, `${x.nombre}: ${x.muertes} en ${x.dias} días`, d === k)).join("")}</fieldset>
      <fieldset><legend>Tiempo para responder</legend>${opcion("reloj", "si", "60 segundos", u.reloj !== false)}${opcion("reloj", "no", "Sin reloj", u.reloj === false)}</fieldset>
      <p class="fila">${tele ? (tele.movil ? boton("sala", tele.movil) : "") + boton("equipos", "Equipos y preguntas") : ""}${boton("nueva", segunda ? "Empezar otra partida" : "Empezar", segunda ? "" : 'class="fuerte"')}</p></form>`;
}
/** Marca en el formulario lo que ese equipo eligió la última vez. */
export function ponerEquipo(radio) {
  if (!radio.dataset.config) return radio.form.elements.equipo.focus();
  const [nivel, dificultad, reloj] = JSON.parse(radio.dataset.config), f = radio.form.elements;
  if (nivel) { f.nivel.value = nivel; f.dificultad.value = dificultad; f.reloj.value = reloj === false ? "no" : "si"; }
}
/** Lo que pide el formulario, tal como lo espera la tele. */
export const leerNueva = (form) => { const d = Object.fromEntries(new FormData(form)); return { ...d, reloj: d.reloj === "si" }; };

export function categoriaHTML(v) {
  return `<p class="tenue">Día ${v.dia}. Pregunta ${v.turno} de ${v.turnos}</p>${titulo("¿De qué queréis la pregunta?")}<div class="lista">${CATEGORIAS.map((c) => {
    const p = v.progreso[c];
    return boton("elegirCategoria", `<i class="color" style="background:${COLOR[c]}"></i><span>${NOMBRE_CATEGORIA[c]}</span><span>${p.bomba ? "Bomba conseguida, 3 £" : p.prueba ? "<b>Prueba: vale una bomba</b>" : `${p.aciertos} de ${REGLAS.aciertosHito} aciertos, 3 £`}</span>`, `data-categoria="${c}"`);
  }).join("")}</div><p class="tenue">Dos aciertos en una categoría abren su prueba, más difícil. Al superarla ganáis una bomba de colección. Con tres, la Junta deja clausurar. Para ganar hacen falta las cinco.</p>`;
}

/** Modo familiar: para quién es la pregunta que va a salir. */
export function nivelHTML(v) {
  const c = v.pendiente;
  return `<p><i class="color" style="background:${COLOR[c]}"></i>${NOMBRE_CATEGORIA[c]}${v.progreso[c].prueba ? ". Prueba por la bomba de colección" : ""}</p>${titulo("¿Para quién es la pregunta?")}
    <div class="niveles">${boton("elegirNivel", "<b>Niño</b><span>De 12 a 16 años</span>", 'data-nivel="nino"')}${boton("elegirNivel", "<b>Adulto</b><span>Más difícil</span>", 'data-nivel="adulto"')}</div>`;
}

export function preguntaHTML(v) {
  const q = v.pregunta, hecha = v.fase === "respuesta";
  const cabeza = `<div class="cabeza"><div><p><i class="color" style="background:${COLOR[q.categoria]}"></i>${NOMBRE_CATEGORIA[q.categoria]}${v.nivel === "familiar" ? `, ${NOMBRE_NIVEL[q.nivel]}` : ""}${q.prueba ? ". Prueba por la bomba de colección" : ""}</p>${titulo(esc(q.enunciado))}</div>${!hecha && v.reloj ? relojHTML : ""}</div>`;
  const lista = `<div class="lista opciones${hecha ? " hechas" : ""}">${q.opciones.map((o, i) => {
    const clase = !hecha ? "" : i === q.correcta ? "bien" : i === q.elegida ? "mal" : "apagada";
    return boton("responder", `<b>${"ABCD"[i]}</b><span>${esc(o)}</span>${clase === "bien" ? "<span>Correcta</span>" : clase === "mal" ? "<span>Vuestra respuesta</span>" : ""}`, `data-opcion="${i}" class="${clase}"${hecha ? " disabled" : ""}`);
  }).join("")}</div>`;
  if (!hecha) return `${cabeza}${lista}`;
  const fallo = `${q.elegida === null ? "Se acabó el tiempo." : "No era esa."}${q.prueba ? " Podéis repetir la prueba otro día." : ""}`;
  const bien = q.prueba ? `¡Conseguís la bomba de ${NOMBRE_CATEGORIA[q.categoria]}!` : `Acierto: ${q.premio} £ más.`;
  return `${cabeza}${lista}<div class="trofeo">${q.acierto && q.prueba ? bombaSVG(q.categoria, true) : ""}<div><p class="resultado">${q.acierto ? bien : fallo}</p><p>${esc(q.explicacion)} ${q.fuente ? `<a href="${esc(q.fuente)}" target="_blank" rel="noopener">Fuente</a>` : ""}</p></div></div>
    ${q.carta ? `<div class="excepcion"><b>Carta de excepción, para el corcho</b><p></p></div>` : ""}${boton("continuar", "Continuar", 'class="fuerte"')}`;
}
/** La carta necesita los nombres de las fuentes, así que se añade aparte. */
export const conCarta = (html, v, soho) => (v.pregunta?.carta ? html.replace("<p></p>", () => `<p>${cartaHTML(v.pregunta.carta, soho)}</p>`) : html);

export function parteHTML(v) {
  const p = v.parte;
  return `<p class="tenue">Parte del día ${p.dia}</p><div class="cabeza">${titulo(esc(p.suceso))}${dadosHTML(p.dados)}</div>
    <p class="grande">${p.muertes ? `${p.muertes === 1 ? "Ha muerto" : "Han muerto"} <b class="rojo">${plural(p.muertes, "persona", "personas")}</b>.` : "Hoy no ha muerto nadie."} Hay ${plural(v.enfermos, "persona enferma", "personas enfermas")}, ${p.baja ? "menos que ayer" : "más que ayer"}.</p>
    ${boton("continuar", `Empezar el día ${p.dia + 1}`, 'class="fuerte"')}`;
}

export function clausuraHTML(v, fuente) {
  return `${E.clausura({ fuente: fuente.nombre })}${titulo(`¿Clausurar la fuente de ${esc(fuente.nombre)}?`)}<p>Cuesta ${v.costes.clausura} £ y no se puede deshacer. Si os equivocáis, sus vecinos beberán de otras fuentes y la siguiente clausura costará ${REGLAS.coste.recargoClausura} £ más.</p>
    <p class="fila">${boton("cerrarCarta", "Seguir investigando")}${boton("clausurar", "Clausurar", 'class="peligro"')}</p>`;
}

/** @param [balance] {ganadas, jugadas} del equipo, con esta partida ya contada */
export function finHTML(v, soho, balance) {
  const f = soho.fuentes.find((x) => x.id === v.fin.fuente), dia = v.clausuradas[f.id];
  const que = { victoria: "Habéis parado el cólera", muertes: "Han muerto demasiadas personas", descontrol: "La epidemia está fuera de control", tiempo: "Se ha acabado el tiempo" }[v.fin.motivo];
  return `<p class="tenue">Final de la partida, día ${v.dia}</p>${titulo(que)}<p class="grande">La fuente contaminada era la de <b>${esc(f.nombre)}</b>. ${dia ? `La clausurasteis el día ${dia}.` : "No llegasteis a clausurarla."}</p>
    <p>${plural(v.muertes, "fallecimiento", "fallecimientos")}. ${v.acertadas} de ${plural(v.respondidas, "pregunta acertada", "preguntas acertadas")}. ${plural(v.bombas, "bomba", "bombas")} de cinco.${balance ? ` El equipo ${esc(v.equipo)} lleva ${plural(balance.ganadas, "victoria", "victorias")} en ${plural(balance.jugadas, "partida", "partidas")}.` : ""}</p>
    <p class="fila">${boton("verPlano", "Ver el plano resuelto")}${boton("historia", "Lo que ocurrió de verdad")}${boton("salir", "Jugar otra partida", 'class="fuerte"')}</p>`;
}

// Datos comprobados en la Wikipedia en inglés, «1854 Broad Street cholera outbreak». Consultada en diciembre de 2026.
export const historiaHTML = () => `<p class="tenue">Esto no es parte del juego</p>${titulo("Lo que ocurrió de verdad en 1854")}
  <p>El gran brote del Soho empezó el 31 de agosto de 1854. Casi todo el mundo creía que el cólera se contagiaba por el mal olor del aire. El médico John Snow sospechaba del agua.</p>
  <p>Snow estudió dónde vivían los fallecidos y vio que se agrupaban alrededor de la fuente de Broad Street. El 7 de septiembre habló con la junta de la parroquia, y al día siguiente se quitó la manivela de la fuente. El propio Snow reconoció que los casos ya habían bajado antes.</p>
  <p>Henry Whitehead, un clérigo del barrio, no le creía, pero acabó ayudándole. Descubrieron que un pozo negro muy cercano a la fuente tenía fugas, y que allí se había tirado el agua de lavar los pañales de un bebé enfermo.</p>
  <p>En la partida son inventados los nombres y las edades de los fallecidos, los porcentajes de agua, las cartas y la fuente culpable, que cambia cada vez. <a href="https://en.wikipedia.org/wiki/1854_Broad_Street_cholera_outbreak" target="_blank" rel="noopener">Fuente, en inglés</a></p>
  ${boton("volverFin", "Volver", 'class="fuerte"')}`;
