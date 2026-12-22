// Los equipos guardados: su nombre, sus partidas a medias, sus resultados y las preguntas que ya han visto.
// No sabe dónde se guarda. Cada función recibe el archivo de equipos y devuelve otro; el recibido no cambia.
import { CATEGORIAS } from "./reglas.js";
import { recordar } from "./preguntas.js";

export const VERSION_EQUIPOS = 1, MAX_PARTIDAS = 5;
/** Lo que no se puede hacer con los equipos. Su mensaje se puede enseñar. */
export class NoSePuede extends Error {}
export const vacio = () => ({ version: VERSION_EQUIPOS, equipos: [] });
export const limpiarNombre = (n) => String(n ?? "").replace(/\s+/g, " ").trim().slice(0, 24) || "Sin nombre";
const clave = (n) => limpiarNombre(n).toLocaleLowerCase("es");
export const porNombre = (D, nombre) => D.equipos.find((e) => clave(e.nombre) === clave(nombre));
export const equipoDe = (D, id) => D.equipos.find((e) => e.id === id);
/** Los equipos, primero el que jugó hace menos. */
export const recientes = (D) => [...D.equipos].sort((a, b) => b.cambio - a.cambio);
/** Las partidas a medias de todos los equipos, primero la última que se tocó. */
export const aMedias = (D) => D.equipos.flatMap((e) => e.partidas.map((p) => ({ ...p, equipo: e }))).sort((a, b) => b.fecha - a.fecha);

const cambiar = (D, id, hacer) => {
  const N = structuredClone(D), e = equipoDe(N, id);
  if (!e) throw new NoSePuede("Ese equipo ya no existe.");
  hacer(e); return N;
};
export function crearEquipo(D, { id, nombre, ahora }) {
  if (porNombre(D, nombre)) throw new NoSePuede("Ya hay un equipo con ese nombre.");
  return { ...D, equipos: [...D.equipos, { id, nombre: limpiarNombre(nombre), creado: ahora, cambio: ahora, config: {}, preguntas: {}, partidas: [], resultados: [] }] };
}
export function renombrar(D, id, nombre, ahora) {
  const otro = porNombre(D, nombre);
  if (otro && otro.id !== id) throw new NoSePuede("Ya hay un equipo con ese nombre.");
  return cambiar(D, id, (e) => { e.nombre = limpiarNombre(nombre); e.cambio = ahora; for (const p of e.partidas) p.G.equipo = e.nombre; });
}
export const borrarEquipo = (D, id) => ({ ...D, equipos: D.equipos.filter((e) => e.id !== id) });

/** Cuánto ha visto el equipo cada pregunta. Cuenta también las partidas a medias, que aún no están en el historial. */
export function exposicionDe(equipo) {
  const r = Object.fromEntries(Object.entries(equipo.preguntas).filter(([, p]) => p.e).map(([id, p]) => [id, p.e]));
  for (const p of equipo.partidas) for (const id of p.G.usadas) r[id] = (r[id] ?? 0) + 1;
  return r;
}
/** Pasa al historial las preguntas de una partida que se cierra. */
function apuntar(e, G, ahora, grupoDe) {
  const nueva = recordar(Object.fromEntries(Object.entries(e.preguntas).map(([id, p]) => [id, p.e])), G.usadas, grupoDe);
  for (const id of G.usadas) { const p = (e.preguntas[id] ??= { e: 0, veces: 0, aciertos: 0, ultima: 0 }); p.veces++; p.ultima = ahora; }
  for (const { id, acierto } of G.respuestas ?? []) if (acierto) e.preguntas[id].aciertos++;
  for (const [id, p] of Object.entries(e.preguntas)) p.e = nueva[id] ?? 0;
}
/** Guarda una partida. Si ha terminado, deja de estar a medias y pasa a los resultados. */
export function guardarPartida(D, idEquipo, { id, G, ahora, grupoDe }) {
  return cambiar(D, idEquipo, (e) => {
    if (e.resultados.some((r) => r.id === id)) return; // ya terminó: el cuaderno se puede tocar después, pero no cuenta otra vez
    const i = e.partidas.findIndex((p) => p.id === id);
    if (i < 0 && e.partidas.length >= MAX_PARTIDAS && G.fase !== "fin") throw new NoSePuede(`${e.nombre} ya tiene ${MAX_PARTIDAS} partidas a medias. Borra una para empezar otra.`);
    e.cambio = ahora; e.config = { nivel: G.nivel, dificultad: G.dificultad, reloj: G.reloj };
    if (G.fase !== "fin") { const p = { id, fecha: ahora, G }; if (i < 0) e.partidas.push(p); else e.partidas[i] = p; return; }
    if (i >= 0) e.partidas.splice(i, 1);
    apuntar(e, G, ahora, grupoDe);
    e.resultados.push({ id, fecha: ahora, gana: G.fin.gana, motivo: G.fin.motivo, dia: G.ronda, muertes: G.muertes, bombas: CATEGORIAS.filter((c) => G.progreso[c].bomba).length, respondidas: G.respondidas, acertadas: G.acertadas, nivel: G.nivel, dificultad: G.dificultad });
  });
}
/** Borra una partida a medias. No cuenta como resultado, pero sus preguntas ya están vistas. */
export const borrarPartida = (D, idEquipo, id, ahora, grupoDe) => cambiar(D, idEquipo, (e) => {
  const i = e.partidas.findIndex((p) => p.id === id); if (i < 0) return;
  apuntar(e, e.partidas.splice(i, 1)[0].G, ahora, grupoDe); e.cambio = ahora;
});

/** Resumen de las partidas terminadas. `preguntas` es el banco: hace falta para saber la categoría de cada una. */
export function estadisticas(equipo, preguntas) {
  const r = equipo.resultados, ganadas = r.filter((x) => x.gana), suma = (que) => r.reduce((a, x) => a + x[que], 0);
  let racha = 0; for (let i = r.length - 1; i >= 0 && r[i].gana; i--) racha++;
  const categorias = Object.fromEntries(CATEGORIAS.map((c) => [c, { veces: 0, aciertos: 0, vistas: 0 }])), cat = new Map(preguntas.map((p) => [p.id, p.categoria]));
  for (const [id, p] of Object.entries(equipo.preguntas)) { const c = categorias[cat.get(id)]; if (c) { c.veces += p.veces; c.aciertos += p.aciertos; c.vistas++; } }
  return {
    jugadas: r.length, ganadas: ganadas.length, racha, respondidas: suma("respondidas"), acertadas: suma("acertadas"),
    mejor: ganadas.length ? ganadas.reduce((a, b) => (b.muertes < a.muertes ? b : a)) : null, ultimas: r.slice(-5).reverse(), categorias,
  };
}
