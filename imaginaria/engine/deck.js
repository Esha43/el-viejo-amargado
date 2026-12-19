// Baraja: reparto inicial y robo hasta completar la mano.
import { shuffle } from "./rng.js";

export const HAND_SIZE = 6;

/**
 * Roba para cada jugador hasta tener HAND_SIZE cartas. Si el mazo se agota,
 * baraja el descarte y lo convierte en mazo. Devuelve { players, deck, discard, rng }.
 */
export function refill(players, deck, discard, rng) {
  deck = [...deck];
  discard = [...discard];
  players = players.map((p) => ({ ...p, hand: [...p.hand] }));
  for (const p of players) {
    while (p.hand.length < HAND_SIZE) {
      if (deck.length === 0) {
        if (discard.length === 0) throw new Error("La baraja no tiene cartas suficientes");
        [deck, rng] = shuffle(discard, rng);
        discard = [];
      }
      p.hand.push(deck.pop());
    }
  }
  return { players, deck, discard, rng };
}
