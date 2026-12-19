// Motor del modo clásico: crea partidas y aplica acciones.
// Funciones puras: no tocan pantalla ni almacenamiento, y nunca modifican el
// estado recibido; devuelven uno nuevo o lanzan GameError.
import { Phase, ACTION_PHASE } from "./states.js";
import { HAND_SIZE, refill } from "./deck.js";
import { MIN_PLAYERS, MAX_PLAYERS, totalRounds, narratorSeat, cardsPerPlayer, others } from "./players.js";
import { scoreRound, winners } from "./scoring.js";
import { shuffle, int } from "./rng.js";

export const CLUE_MAX = 120;

export class GameError extends Error {
  constructor(code, message) {
    super(message ?? code);
    this.code = code;
  }
}
const fail = (code, msg) => { throw new GameError(code, msg); };

/**
 * Crea una partida, reparte y sortea el primer narrador.
 * @param {{players:{name:string, avatar:number}[], cardIds:string[], seed:number}} opts
 */
export function createGame({ players, cardIds, seed }) {
  const n = players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) fail("player_count", `Se necesitan de ${MIN_PLAYERS} a ${MAX_PLAYERS} jugadores`);
  if (new Set(cardIds).size !== cardIds.length) fail("duplicate_cards");
  if (cardIds.length < n * HAND_SIZE) fail("not_enough_cards", `Hacen falta al menos ${n * HAND_SIZE} cartas`);
  const names = players.map((p) => p.name.trim().toLowerCase());
  if (names.some((x) => !x) || new Set(names).size !== n) fail("player_names");

  let rng = seed >>> 0;
  let deck, first;
  [deck, rng] = shuffle(cardIds, rng);
  [first, rng] = int(n, rng);
  const dealt = refill(
    players.map((p, i) => ({ id: `p${i + 1}`, name: p.name.trim(), avatar: p.avatar ?? i, hand: [], score: 0 })),
    deck, [], rng,
  );
  return {
    version: 1,
    phase: Phase.CLUE,
    players: dealt.players,
    deck: dealt.deck,
    discard: [],
    rng: dealt.rng,
    round: 0,
    totalRounds: totalRounds(n),
    firstNarrator: first,
    current: newRound(dealt.players, first, 0),
    history: [],
    winners: null,
  };
}

function newRound(players, first, round) {
  const narratorId = players[narratorSeat(first, round, players.length)].id;
  return { narratorId, clue: null, submissions: [], table: null, votes: [], scores: null };
}

/** Aplica una acción y devuelve el nuevo estado. */
export function applyAction(state, action) {
  const phase = ACTION_PHASE[action?.type];
  if (!phase) fail("unknown_action");
  if (state.phase !== phase) fail("wrong_phase", `${action.type} no se permite en ${state.phase}`);
  const s = structuredClone(state);
  switch (action.type) {
    case "NARRATOR_SUBMIT": return narratorSubmit(s, action);
    case "SUBMIT_CARDS": return submitCards(s, action);
    case "CAST_VOTE": return castVote(s, action);
    case "NEXT_ROUND": return nextRound(s);
  }
}

const player = (s, id) => s.players.find((p) => p.id === id) ?? fail("unknown_player");

function narratorSubmit(s, { playerId, cardId, clue }) {
  const c = s.current;
  if (playerId !== c.narratorId) fail("not_narrator");
  if (!player(s, playerId).hand.includes(cardId)) fail("card_not_in_hand");
  const text = String(clue ?? "").trim();
  if (!text) fail("empty_clue");
  if (text.length > CLUE_MAX) fail("clue_too_long");
  c.clue = text;
  c.submissions.push({ playerId, cardId });
  s.phase = Phase.CARDS;
  return s;
}

function submitCards(s, { playerId, cardIds }) {
  const c = s.current;
  if (playerId === c.narratorId) fail("narrator_cannot_submit");
  const p = player(s, playerId);
  if (c.submissions.some((x) => x.playerId === playerId)) fail("already_submitted");
  const k = cardsPerPlayer(s.players.length);
  if (!Array.isArray(cardIds) || cardIds.length !== k) fail("wrong_card_count", `Hay que elegir ${k}`);
  if (new Set(cardIds).size !== k) fail("duplicate_cards");
  if (cardIds.some((id) => !p.hand.includes(id))) fail("card_not_in_hand");
  for (const cardId of cardIds) c.submissions.push({ playerId, cardId });

  const expected = 1 + (s.players.length - 1) * k;
  if (c.submissions.length === expected) {
    [c.table, s.rng] = shuffle(c.submissions.map((x) => x.cardId), s.rng);
    s.phase = Phase.VOTING;
  }
  return s;
}

function castVote(s, { playerId, cardId }) {
  const c = s.current;
  if (playerId === c.narratorId) fail("narrator_cannot_vote");
  player(s, playerId);
  if (c.votes.some((v) => v.playerId === playerId)) fail("already_voted");
  const sub = c.submissions.find((x) => x.cardId === cardId) ?? fail("card_not_on_table");
  if (sub.playerId === playerId) fail("own_card");
  c.votes.push({ playerId, cardId });

  if (c.votes.length === s.players.length - 1) {
    c.scores = scoreRound({
      narratorId: c.narratorId,
      playerIds: s.players.map((p) => p.id),
      submissions: c.submissions,
      votes: c.votes,
    });
    for (const p of s.players) p.score += c.scores[p.id].total;
    s.phase = Phase.REVEAL;
  }
  return s;
}

function nextRound(s) {
  const played = new Set(s.current.submissions.map((x) => x.cardId));
  for (const p of s.players) p.hand = p.hand.filter((id) => !played.has(id));
  s.discard.push(...played);
  s.history.push(s.current);
  s.round += 1;
  if (s.round >= s.totalRounds) {
    s.phase = Phase.COMPLETED;
    s.current = null;
    s.winners = winners(s.players);
    return s;
  }
  const r = refill(s.players, s.deck, s.discard, s.rng);
  Object.assign(s, { players: r.players, deck: r.deck, discard: r.discard, rng: r.rng });
  s.current = newRound(s.players, s.firstNarrator, s.round);
  s.phase = Phase.CLUE;
  return s;
}

/** Jugadores que aún deben actuar en la fase actual, en orden de asiento. */
export function pendingPlayers(s) {
  const c = s.current;
  if (!c) return [];
  if (s.phase === Phase.CLUE) return [c.narratorId];
  const rest = others(s.players, c.narratorId);
  if (s.phase === Phase.CARDS) return rest.filter((id) => !c.submissions.some((x) => x.playerId === id));
  if (s.phase === Phase.VOTING) return rest.filter((id) => !c.votes.some((v) => v.playerId === id));
  return [];
}
