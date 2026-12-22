// Lo que la tele enseña de la sala: el código para entrar, quién está y cómo va la votación.
import qrcode from "../net/qrcode.js";
import { NOMBRE_CATEGORIA, NOMBRE_NIVEL } from "../engine/reglas.js";
import { MAX_JUGADORES } from "../net/sala.js";
import { esc, corto, plural } from "./fichas.js";
import { MEDIDAS } from "./pantallas.js";

export function qrSVG(texto) {
  const q = qrcode(0, "M"); q.addData(texto); q.make();
  const n = q.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1Z`;
  return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="Código QR para entrar en la sala"><path fill="#fff" d="M-4-4H${n + 4}V${n + 4}H-4Z"/><path fill="#000" d="${d}"/></svg>`;
}

/** Una propuesta, dicha en pocas palabras. */
export function textoAccion(a, soho) {
  return { elegirCategoria: () => NOMBRE_CATEGORIA[a.categoria], elegirNivel: () => NOMBRE_NIVEL[a.nivel], caso: () => "Descubrir fallecimientos", medida: () => MEDIDAS[a.cual], terminarDia: () => "Terminar el día",
    abasto: () => `Investigar ${soho.calles.find((c) => c.id === a.calle).nombre}`, clausurar: () => `Clausurar ${corto(soho.fuentes.find((f) => f.id === a.fuente).nombre)}` }[a.tipo]();
}

export function salaHTML({ codigo, url, red, jugadores, jugando }) {
  const estado = red === "abriendo" ? "Abriendo la sala…" : red === "ocupado" ? "El código está en uso, quizá en otra ventana con el juego abierto." : red === "red" ? "No se puede abrir la sala. Comprueba que hay internet. Mientras tanto se puede jugar desde esta pantalla." : "";
  return `<h2 id="titulo-carta">Jugar con móviles</h2>${estado ? `<p>${estado}</p>` : `<div class="entrada">${qrSVG(url)}<div><p>Escanead el código con la cámara, o abrid esta dirección en el móvil:</p><p class="direccion">${esc(url.replace(/^https?:\/\//, "").replace(/\?.*/, ""))}</p><p>Código de la sala</p><p class="codigo">${esc(codigo)}</p></div></div>`}
    <ul class="gente">${jugadores.map((m) => `<li class="${m.conectado ? "" : "fuera"}"><b>${esc(m.nombre)}</b> ${m.conectado ? (m.portavoz ? "portavoz" : "") : "sin conexión"} <button type="button" class="leve" data-hacer="quitar" data-token="${esc(m.token)}">Quitar</button></li>`).join("") || `<li>Todavía no ha entrado nadie. Caben ${MAX_JUGADORES} móviles.</li>`}</ul>
    <p class="fila">${["red", "ocupado"].includes(red) ? '<button type="button" data-hacer="reabrirSala" class="fuerte">Intentarlo otra vez</button>' : ""}<button type="button" data-hacer="cerrarCorcho" class="${red === "abierta" ? "fuerte" : ""}">${jugando ? "Seguir jugando" : "Preparar la partida"}</button><button type="button" data-hacer="cerrarSala" class="leve">Cerrar la sala</button></p>`;
}

/** Quién ha votado y qué se propone. `jugadores` solo trae a los conectados. */
export function votosHTML(votacion, jugadores, soho) {
  if (!votacion || !jugadores.length) return "";
  const p = [...votacion.propuestas].sort((a, b) => b.nombres.length - a.nombres.length);
  return `<p class="quien">${jugadores.map((m) => `<span class="${votacion.han.includes(m.nombre) ? "ya" : ""}">${esc(m.nombre)}${m.portavoz ? " <i>portavoz</i>" : ""}</span>`).join("")}</p>
    ${p.slice(0, 3).map((x) => `<p><b>${esc(textoAccion(x.accion, soho))}</b>: ${x.nombres.map(esc).join(", ")}</p>`).join("")}${p.length > 3 ? `<p>Y ${plural(p.length - 3, "propuesta", "propuestas")} más.</p>` : ""}`;
}
