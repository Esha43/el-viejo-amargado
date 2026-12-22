// Lo que entra y sale en archivos: equipos en JSON y preguntas en JSON o CSV. Todo lo que entra se comprueba antes de usarlo.
import { CATEGORIAS, NIVELES } from "./reglas.js";
import { VERSION } from "./partida.js";
import { VERSION_EQUIPOS, NoSePuede, limpiarNombre, porNombre, equipoDe } from "./equipos.js";

const TIPO = "john-snow/equipos", ESTADOS = ["borrador", "revisada", "retirada"];
const leerJSON = (texto) => { try { return JSON.parse(texto.replace(/^\uFEFF/, "")); } catch { throw new NoSePuede("El archivo está dañado o no es del juego."); } };
const objeto = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const numero = (x) => (Number.isFinite(x) && x >= 0 ? x : 0);

// ---- Equipos
export const exportarEquipos = (equipos) => JSON.stringify({ tipo: TIPO, version: VERSION_EQUIPOS, equipos }, null, 1);

/** Las partidas se pintan sin escapar cada número, así que no se admite ningún texto con marcas de HTML. */
const limpio = (x) => (typeof x === "string" ? !/[<>"]/.test(x) : x === null || typeof x !== "object" || Object.entries(x).every(([k, y]) => limpio(k) && limpio(y)));
/** El nombre del equipo lo escribe la gente y siempre se escapa: puede llevar cualquier signo. */
const sinNombre = (p) => (objeto(p) && objeto(p.G) ? { ...p, G: { ...p.G, equipo: "" } } : p);
/** Un equipo de fuera, solo con los campos conocidos y del tipo que toca. */
function revisarEquipo(e, sePuedeAbrir) {
  if (!objeto(e) || typeof e.id !== "string" || typeof e.nombre !== "string" || !limpio(e.id) || !Array.isArray(e.partidas) || !Array.isArray(e.resultados) || !objeto(e.preguntas) || ![e.partidas.map(sinNombre), e.resultados, e.preguntas, e.config ?? {}].every(limpio)) throw new NoSePuede("El archivo no tiene la forma esperada.");
  const partidas = e.partidas.filter((p) => objeto(p) && typeof p.id === "string" && p.G?.version === VERSION && p.G.fase !== "fin" && sePuedeAbrir(p.G)), c = objeto(e.config) ? e.config : {};
  return {
    perdidas: e.partidas.length - partidas.length,
    equipo: {
      id: e.id, nombre: limpiarNombre(e.nombre), creado: numero(e.creado), cambio: numero(e.cambio), config: c.nivel ? { nivel: String(c.nivel), dificultad: String(c.dificultad), reloj: c.reloj !== false } : {},
      preguntas: Object.fromEntries(Object.entries(e.preguntas).filter(([, p]) => objeto(p)).map(([id, p]) => [id, { e: numero(p.e), veces: numero(p.veces), aciertos: numero(p.aciertos), ultima: numero(p.ultima) }])),
      partidas: partidas.map((p) => ({ id: p.id, fecha: numero(p.fecha), G: p.G })),
      resultados: e.resultados.filter((r) => objeto(r) && typeof r.id === "string").map((r) => ({ id: r.id, fecha: numero(r.fecha), gana: r.gana === true, motivo: String(r.motivo), dia: numero(r.dia), muertes: numero(r.muertes), bombas: numero(r.bombas), respondidas: numero(r.respondidas), acertadas: numero(r.acertadas), nivel: String(r.nivel), dificultad: String(r.dificultad) })),
    },
  };
}
/**
 * Suma al archivo D los equipos de un texto exportado. Si un equipo está en los dos sitios, queda el que jugó hace menos.
 * @param sePuedeAbrir dice si el motor entiende una partida a medias
 */
export function importarEquipos(D, texto, sePuedeAbrir) {
  const x = leerJSON(texto);
  if (x?.tipo !== TIPO || !Array.isArray(x.equipos)) throw new NoSePuede("Ese archivo no es de equipos de John Snow.");
  if (x.version > VERSION_EQUIPOS) throw new NoSePuede("El archivo es de una versión más nueva del juego.");
  let N = { ...D, equipos: [...D.equipos] }; const r = { nuevos: 0, actualizados: 0, iguales: 0, perdidas: 0 };
  for (const { equipo, perdidas } of x.equipos.map((e) => revisarEquipo(e, sePuedeAbrir))) {
    const aqui = equipoDe(N, equipo.id);
    if (aqui && aqui.cambio >= equipo.cambio) { r.iguales++; continue; }
    if (aqui) { N.equipos = N.equipos.filter((e) => e !== aqui); r.actualizados++; } else r.nuevos++;
    for (let i = 2, base = equipo.nombre; porNombre(N, equipo.nombre); i++) equipo.nombre = `${base.slice(0, 19)} (${i})`;
    for (const p of equipo.partidas) p.G.equipo = equipo.nombre;
    r.perdidas += perdidas; N.equipos.push(equipo);
  }
  return { D: N, resumen: r };
}

// ---- Preguntas
/** Dice qué le falla a una pregunta, o "" si está bien. */
export function falloDe(p) {
  if (!objeto(p) || !/^[\w-]{1,40}$/.test(p.id ?? "")) return "el identificador falta o tiene signos raros";
  if (!CATEGORIAS.includes(p.categoria)) return `la categoría tiene que ser ${CATEGORIAS.join(", ")}`;
  if (!NIVELES.includes(p.nivel)) return "el nivel tiene que ser nino o adulto";
  if (![1, 2].includes(p.dificultad)) return "la dificultad tiene que ser 1 o 2";
  if (typeof p.enunciado !== "string" || !p.enunciado.trim()) return "falta el enunciado";
  if (!Array.isArray(p.respuestas) || p.respuestas.length !== 4 || p.respuestas.some((r) => typeof r !== "string" || !r.trim())) return "tiene que haber cuatro respuestas";
  if (new Set(p.respuestas.map((r) => r.trim().toLocaleLowerCase("es"))).size !== 4) return "hay respuestas repetidas";
  if (![0, 1, 2, 3].includes(p.correcta)) return "no se sabe cuál es la correcta";
  if (typeof p.explicacion !== "string") return "falta la explicación";
  if (typeof p.fuente !== "string" || (p.fuente && !/^https?:\/\//.test(p.fuente))) return "la fuente tiene que ser una dirección web";
  if (!Array.isArray(p.etiquetas) || p.etiquetas.some((e) => typeof e !== "string")) return "las etiquetas no se entienden";
  return ESTADOS.includes(p.estado) ? "" : `el estado tiene que ser ${ESTADOS.join(", ")}`;
}

const COLUMNAS = ["id", "categoria", "nivel", "dificultad", "enunciado", "respuesta_correcta", "respuesta_2", "respuesta_3", "respuesta_4", "explicacion", "fuente", "etiquetas", "estado"];
/** CSV con punto y coma, que es como lo abre Excel en español. */
export function exportarCSV(preguntas) {
  // Una celda que empieza por estos signos, Excel la ejecuta como fórmula: se le pone un apóstrofo delante, que al importar se quita.
  const celda = (x) => { const t = String(x).replace(/^(?='*[=+\-@])/, "'"); return /[;"\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
  const fila = (p) => [p.id, p.categoria, p.nivel, p.dificultad, p.enunciado, p.respuestas[p.correcta], ...p.respuestas.filter((_, i) => i !== p.correcta), p.explicacion, p.fuente, p.etiquetas.join(", "), p.estado];
  return `\uFEFF${[COLUMNAS, ...preguntas.map(fila)].map((f) => f.map(celda).join(";")).join("\r\n")}\r\n`;
}
/** Filas de un CSV, con comillas dobles y saltos de línea dentro de las celdas. */
function filasCSV(texto, sep) {
  const filas = [[]]; let t = "", dentro = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentro) { if (c !== '"') t += c; else if (texto[i + 1] === '"') { t += '"'; i++; } else dentro = false; }
    else if (c === '"' && !t) dentro = true;
    else if (c === sep) { filas.at(-1).push(t); t = ""; }
    else if (c === "\n") { filas.at(-1).push(t); t = ""; filas.push([]); }
    else if (c !== "\r") t += c;
  }
  filas.at(-1).push(t);
  return filas.filter((f) => f.some((x) => x.trim()));
}
const llano = (t) => t.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function deCSV(texto) {
  const cabeza = texto.split(/\r?\n/, 1)[0], sep = [";", ",", "\t"].reduce((a, b) => (cabeza.split(b).length > cabeza.split(a).length ? b : a));
  const [columnas = [], ...filas] = filasCSV(texto, sep), n = columnas.map((c) => llano(c).replace(/ /g, "_")), faltan = COLUMNAS.slice(1, 9).filter((c) => !n.includes(c));
  if (faltan.length) throw new NoSePuede(`Al archivo le ${faltan.length === 1 ? "falta la columna" : "faltan las columnas"} ${faltan.join(", ")}.`);
  return filas.map((f) => {
    const de = (c) => (f[n.indexOf(c)] ?? "").trim().replace(/^'(?='*[=+\-@])/, "");
    return { id: de("id"), categoria: llano(de("categoria")), nivel: llano(de("nivel")), dificultad: Number(de("dificultad")), enunciado: de("enunciado"), respuestas: [de("respuesta_correcta"), de("respuesta_2"), de("respuesta_3"), de("respuesta_4")], correcta: 0, explicacion: de("explicacion"), fuente: de("fuente"), etiquetas: de("etiquetas").split(",").map((e) => e.trim()).filter(Boolean), estado: llano(de("estado")) };
  });
}
/**
 * Lee preguntas de un texto JSON o CSV. Devuelve las buenas y la lista de lo que falla en las demás.
 * Lo que puede faltar se rellena: sin identificador se le da uno que depende del enunciado, y sin estado se da por revisada.
 */
export function leerPreguntas(texto) {
  const limpio = texto.replace(/^\uFEFF/, "").trim(); let lista = /^[[{]/.test(limpio) ? leerJSON(limpio) : deCSV(limpio);
  if (!Array.isArray(lista)) lista = lista.preguntas;
  if (!Array.isArray(lista) || !lista.length) throw new NoSePuede("En ese archivo no hay preguntas.");
  const buenas = [], fallos = [], ids = new Set();
  lista.forEach((x, i) => {
    const p = objeto(x) ? { id: x.id || `propia-${huella(`${x.categoria}${x.nivel}${x.enunciado}`)}`, categoria: x.categoria, nivel: x.nivel, dificultad: x.dificultad, enunciado: x.enunciado, respuestas: x.respuestas, correcta: x.correcta, explicacion: x.explicacion ?? "", fuente: x.fuente ?? "", etiquetas: x.etiquetas ?? [], estado: x.estado || "revisada" } : x;
    const mal = falloDe(p) || (ids.has(p.id) ? "el identificador está repetido" : "");
    if (mal) fallos.push(`Pregunta ${i + 1}: ${mal}.`); else { ids.add(p.id); buenas.push(p); }
  });
  return { buenas, fallos };
}
const huella = (t) => { let h = 5381; for (const c of t) h = (h * 33 + c.codePointAt(0)) >>> 0; return h.toString(36); };
/** El banco del juego con las preguntas propias encima: a igual identificador, manda la propia. */
export function juntar(base, propias) { const m = new Map(base.map((p) => [p.id, p])); for (const p of propias) m.set(p.id, p); return [...m.values()]; }
