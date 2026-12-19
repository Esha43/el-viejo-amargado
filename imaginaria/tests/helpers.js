import { createGame, applyAction, pendingPlayers } from "../engine/game.js";
import { cardsPerPlayer } from "../engine/players.js";

export const cards = (n = 48) => Array.from({ length: n }, (_, i) => `c${String(i + 1).padStart(3, "0")}`);
export const names = ["Ana", "Bea", "Carlos", "Dani", "Elena", "Fran"];
export const newGame = (n = 4, seed = 42, deck = cards()) =>
  createGame({ players: names.slice(0, n).map((name, i) => ({ name, avatar: i })), cardIds: deck, seed });

export const hand = (s, id) => s.players.find((p) => p.id === id).hand;
export const narr = (s) => s.current.narratorId;

/** Narrador da pista y los demás presentan sus primeras cartas. */
export function toVoting(s) {
  s = applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "pista" });
  const k = cardsPerPlayer(s.players.length);
  for (const id of pendingPlayers(s)) s = applyAction(s, { type: "SUBMIT_CARDS", playerId: id, cardIds: hand(s, id).slice(0, k) });
  return s;
}

/** Cada votante elige con choose(state, playerId, cartasVotables). */
export function voteAll(s, choose) {
  for (const id of pendingPlayers(s)) {
    const own = s.current.submissions.filter((x) => x.playerId === id).map((x) => x.cardId);
    const options = s.current.table.filter((c) => !own.includes(c));
    s = applyAction(s, { type: "CAST_VOTE", playerId: id, cardId: choose(s, id, options) });
  }
  return s;
}

export const narratorCard = (s) => s.current.submissions.find((x) => x.playerId === s.current.narratorId).cardId;
export const ownerOf = (s, card) => s.current.submissions.find((x) => x.cardId === card).playerId;
