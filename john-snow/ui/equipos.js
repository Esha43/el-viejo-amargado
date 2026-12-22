// Los equipos en la tele: sus estadísticas, sus partidas a medias y los archivos para llevarlos a otro aparato.
import { CATEGORIAS, NIVELES, NOMBRE_CATEGORIA, NOMBRE_NIVEL } from "../engine/reglas.js";
import { estadisticas } from "../engine/equipos.js";
import { esc, plural } from "./fichas.js";

const boton = (hacer, texto, extra = "") => `<button type="button" data-hacer="${hacer}" ${extra}>${texto}</button>`;
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)} %` : "–");
const fecha = (t) => new Date(t).toLocaleDateString("es", { day: "numeric", month: "long" });
const FINAL = { victoria: "victoria", muertes: "demasiados fallecimientos", descontrol: "epidemia sin control", tiempo: "se acabó el tiempo" };
const DIFICULTAD = { facil: "fácil", normal: "normal", dificil: "difícil" };
const abrir = (hacer, texto, tipos) => `<label class="archivo">${texto}<input type="file" accept="${tipos}" data-abrir="${hacer}"></label>`;

/** @param o.elegido equipo abierto; o.borrar lo que espera confirmación: "equipo" o el id de una partida; o.aviso resultado de lo último que se hizo */
export function equiposHTML({ equipos, elegido: e, banco, aviso, borrar }) {
  const lista = equipos.map((x) => boton("verEquipo", esc(x.nombre), `data-equipo="${esc(x.id)}"${x === e ? ' aria-current="true"' : ""}`)).join("");
  return `<div class="cabeza"><h2 id="titulo-carta">Equipos</h2>${boton("volverInicio", "Volver", 'class="fuerte"')}</div>${avisoHTML(aviso)}
    ${e ? `<div class="fila chips">${lista}</div>${unEquipo(e, estadisticas(e, banco), borrar)}` : "<p>Todavía no hay ningún equipo. Se crea solo al empezar la primera partida.</p>"}
    <hr><p class="tenue">Los equipos se guardan en este navegador. Con un archivo podéis tener una copia o llevarlos a otro aparato.</p>
    <p class="fila">${equipos.length ? boton("exportarEquipos", "Guardar los equipos en un archivo") : ""}${abrir("importarEquipos", "Abrir un archivo de equipos", ".json,application/json")}${boton("preguntas", "Preguntas")}</p>`;
}
const avisoHTML = (a) => (a ? `<div class="nota-aviso${a.mal ? " mal" : ""}" role="status"><p>${esc(a.texto)}</p>${a.lista?.length ? `<ul>${a.lista.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>` : "");

function unEquipo(e, s, borrar) {
  const cifra = (nombre, valor, pie = "") => `<div><span>${nombre}</span><p>${valor}${pie ? `<small>${pie}</small>` : ""}</p></div>`;
  const barra = (c) => { const x = s.categorias[c]; return `<span>${NOMBRE_CATEGORIA[c]}</span><i><b style="width:${x.veces ? (100 * x.aciertos) / x.veces : 0}%"></b></i><strong>${x.veces ? `${x.aciertos} de ${x.veces}` : "–"}</strong>`; };
  const partidas = e.partidas.map((p) => `<li><span>Día ${p.G.ronda}, ${plural(p.G.muertes, "fallecimiento", "fallecimientos")}, del ${fecha(p.fecha)}</span>${borrar === p.id ? `${boton("borrarPartida", "Borrar", `class="peligro" data-partida="${esc(p.id)}"`)}${boton("noBorrar", "No")}` : `${boton("retomar", "Continuar", `data-partida="${esc(p.id)}"`)}${boton("pedirBorrar", "Borrar", `class="leve" data-que="${esc(p.id)}"`)}`}</li>`).join("");
  return `${s.jugadas ? `<div class="cifras">${cifra("Victorias", s.ganadas, `de ${s.jugadas}`)}${cifra("Victorias seguidas", s.racha)}${cifra("Aciertos", pct(s.acertadas, s.respondidas))}</div>
    <div class="dos"><div><h3>Aciertos por categoría</h3><div class="barras">${CATEGORIAS.map(barra).join("")}</div></div>
      <div><h3>Últimas partidas</h3><ul class="llana">${s.ultimas.map((r) => `<li><span>${fecha(r.fecha)}, ${DIFICULTAD[r.dificultad] ?? ""}: ${FINAL[r.motivo] ?? ""}, día ${r.dia}</span></li>`).join("")}</ul>${s.mejor ? `<p class="tenue">Mejor victoria: ${plural(s.mejor.muertes, "fallecimiento", "fallecimientos")}, en ${plural(s.mejor.dia, "día", "días")}.</p>` : ""}</div></div>` : '<p class="tenue">Las estadísticas salen al terminar la primera partida.</p>'}
    ${partidas ? `<h3>Partidas a medias</h3><ul class="llana">${partidas}</ul>` : ""}
    <form id="renombrar" class="fila"><input name="nombre" maxlength="24" autocomplete="off" aria-label="Nombre del equipo" value="${esc(e.nombre)}"><button>Cambiar el nombre</button>${borrar === "equipo" ? `${boton("borrarEquipo", "Borrar el equipo y todo su historial", 'class="peligro"')}${boton("noBorrar", "No")}` : boton("pedirBorrar", "Borrar el equipo", 'class="leve" data-que="equipo"')}</form>`;
}

export function preguntasHTML({ banco, propias, aviso }) {
  const n = (c, l) => banco.filter((p) => p.categoria === c && p.nivel === l && p.estado === "revisada").length;
  return `<div class="cabeza"><h2 id="titulo-carta">Preguntas</h2>${boton("equipos", "Volver", 'class="fuerte"')}</div>${avisoHTML(aviso)}
    <table><thead><tr><th>Categoría</th>${NIVELES.map((l) => `<th>${NOMBRE_NIVEL[l]}</th>`).join("")}</tr></thead><tbody>${CATEGORIAS.map((c) => `<tr><th>${NOMBRE_CATEGORIA[c]}</th>${NIVELES.map((l) => `<td>${n(c, l)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <p>Podéis añadir preguntas vuestras con un archivo. Lo más fácil es guardar las del juego en CSV, abrirlo con Excel, dejar la fila de títulos, escribir las vuestras debajo y abrir aquí el resultado. Una con el mismo identificador que otra del juego la sustituye.</p>
    <p class="fila">${boton("exportarCSV", "Guardar en CSV, para Excel")}${boton("exportarPreguntas", "Guardar en JSON")}${abrir("importarPreguntas", "Añadir desde un archivo", ".csv,.json,text/csv,application/json")}</p>
    ${propias ? `<p>${boton("quitarPropias", propias === 1 ? "Quitar la añadida" : `Quitar las ${propias} añadidas`, 'class="leve"')}</p>` : ""}`;
}
