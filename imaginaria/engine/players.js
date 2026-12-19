// Jugadores, orden de asiento y rotación del narrador.
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

/** Rondas totales: cada jugador narra dos veces. */
export const totalRounds = (n) => 2 * n;

/** Asiento del narrador en una ronda (0-based). */
export const narratorSeat = (firstNarrator, round, n) => (firstNarrator + round) % n;

/** Cartas que presenta cada jugador que no narra: dos con 3 jugadores, una si no. */
export const cardsPerPlayer = (n) => (n === 3 ? 2 : 1);

/** Ids de los jugadores que no narran, en orden de asiento tras el narrador. */
export function others(players, narratorId) {
  const n = players.length;
  const seat = players.findIndex((p) => p.id === narratorId);
  return Array.from({ length: n - 1 }, (_, k) => players[(seat + 1 + k) % n].id);
}
