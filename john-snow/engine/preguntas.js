// Elección de preguntas: salen más las que el grupo ha visto menos.
import { pesado } from "./azar.js";
export const OLVIDO = 0.8;
/** Peso de una pregunta según lo vista que esté. */
export const peso = (exposicion = 0) => 1 / (1 + exposicion) ** 2;
/** Actualiza la exposición al acabar una partida: lo antiguo se olvida poco a poco y lo usado suma. */
export function recordar(exposicion, usadas) {
  const r = Object.fromEntries(Object.entries(exposicion).map(([id, e]) => [id, e * OLVIDO]).filter(([, e]) => e > 0.01));
  for (const id of usadas) r[id] = (r[id] ?? 0) + 1;
  return r;
}
/** Elige sin repetir dentro de la partida. Las pruebas usan las difíciles; el resto, primero las normales. */
export function elegirPregunta(banco, { categoria, nivel, prueba, usadas, exposicion = {} }, R) {
  const todas = banco.filter((p) => p.categoria === categoria && p.nivel === nivel && p.estado === "revisada");
  if (!todas.length) throw new Error(`No hay preguntas de ${categoria} (${nivel})`);
  const libres = todas.filter((p) => !usadas.includes(p.id)), dif = prueba ? 2 : 1;
  const preferidas = libres.filter((p) => p.dificultad === dif);
  // Si el banco se agota, vuelve a salir la que hace más tiempo que no se ve.
  const lista = preferidas.length ? preferidas : libres.length ? libres : [todas.reduce((a, b) => (usadas.lastIndexOf(a.id) <= usadas.lastIndexOf(b.id) ? a : b))];
  return lista[pesado(lista.map((p) => peso(exposicion[p.id])), R)];
}
