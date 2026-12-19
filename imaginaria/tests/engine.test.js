import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, applyAction, pendingPlayers, GameError } from "../engine/game.js";
import { scoreRound } from "../engine/scoring.js";
import { publicView, playerView } from "../engine/view.js";
import { save, load } from "../storage/local.js";
import { cards, names, newGame, hand, narr, toVoting, voteAll, narratorCard, ownerOf } from "./helpers.js";

const throwsCode = (fn, code) => assert.throws(fn, (e) => e instanceof GameError && e.code === code);
const allCards = (s) => [...s.deck, ...s.discard, ...s.players.flatMap((p) => p.hand)];

// 1. Reparto
test("reparto: 6 cartas por jugador, sin repetidas, y nada se pierde", () => {
  for (const n of [3, 4, 5, 6]) {
    const s = newGame(n);
    assert.ok(s.players.every((p) => p.hand.length === 6));
    const all = allCards(s);
    assert.equal(all.length, 48);
    assert.equal(new Set(all).size, 48);
  }
});

test("reparto: falla con pocas cartas o número de jugadores inválido", () => {
  throwsCode(() => newGame(6, 1, cards(35)), "not_enough_cards");
  throwsCode(() => newGame(2), "player_count");
  throwsCode(() => createGame({ players: [...names, "Gus"].map((name) => ({ name })), cardIds: cards(), seed: 1 }), "player_count");
  throwsCode(() => createGame({ players: [{ name: "Ana" }, { name: "ana" }, { name: "Bea" }], cardIds: cards(), seed: 1 }), "player_names");
});

test("reparto: tras cada ronda todos vuelven a tener 6 y se recicla el descarte", () => {
  let s = newGame(6, 7, cards(36)); // baraja justa: obliga a reciclar
  for (let r = 0; r < 3; r++) {
    s = applyAction(voteAll(toVoting(s), (_, __, o) => o[0]), { type: "NEXT_ROUND" });
    assert.ok(s.players.every((p) => p.hand.length === 6));
    assert.equal(new Set(allCards(s)).size, 36);
    assert.equal(allCards(s).length, 36);
  }
});

// 2. Rotación del narrador
test("narrador: sorteado al inicio y rota por asiento; cada uno narra 2 veces", () => {
  for (const n of [3, 4, 5, 6]) {
    let s = newGame(n, 1000 + n);
    const seq = [];
    while (s.phase !== "completed") {
      seq.push(narr(s));
      s = applyAction(voteAll(toVoting(s), (_, __, o) => o[0]), { type: "NEXT_ROUND" });
    }
    assert.equal(seq.length, 2 * n);
    const ids = s.players.map((p) => p.id);
    seq.forEach((id, r) => assert.equal(id, ids[(s.firstNarrator + r) % n]));
    for (const id of ids) assert.equal(seq.filter((x) => x === id).length, 2);
  }
});

test("narrador: el primero depende de la semilla", () => {
  const firsts = new Set(Array.from({ length: 40 }, (_, i) => newGame(4, i).firstNarrator));
  assert.ok(firsts.size > 1);
});

// 3. Selección de cartas
test("selección: el narrador solo usa cartas de su mano y una pista válida", () => {
  const s = newGame(4);
  const other = s.players.find((p) => p.id !== narr(s));
  throwsCode(() => applyAction(s, { type: "NARRATOR_SUBMIT", playerId: other.id, cardId: other.hand[0], clue: "x" }), "not_narrator");
  throwsCode(() => applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: other.hand[0], clue: "x" }), "card_not_in_hand");
  throwsCode(() => applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "   " }), "empty_clue");
  throwsCode(() => applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "x".repeat(121) }), "clue_too_long");
});

test("selección: los demás presentan una carta propia, una sola vez", () => {
  let s = newGame(4);
  s = applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "  mar  " });
  assert.equal(s.current.clue, "mar");
  const [a, b] = pendingPlayers(s);
  throwsCode(() => applyAction(s, { type: "SUBMIT_CARDS", playerId: narr(s), cardIds: [hand(s, narr(s))[1]] }), "narrator_cannot_submit");
  throwsCode(() => applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: [hand(s, b)[0]] }), "card_not_in_hand");
  throwsCode(() => applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: hand(s, a).slice(0, 2) }), "wrong_card_count");
  s = applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: [hand(s, a)[0]] });
  throwsCode(() => applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: [hand(s, a)[1]] }), "already_submitted");
});

test("selección: las acciones fuera de su fase se rechazan", () => {
  const s = newGame(4);
  throwsCode(() => applyAction(s, { type: "CAST_VOTE", playerId: "p1", cardId: "c001" }), "wrong_phase");
  throwsCode(() => applyAction(s, { type: "NEXT_ROUND" }), "wrong_phase");
  throwsCode(() => applyAction(s, { type: "HACER_TRAMPA" }), "unknown_action");
});

test("selección: el motor no modifica el estado recibido", () => {
  const s = newGame(4);
  const copy = structuredClone(s);
  applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "x" });
  assert.deepEqual(s, copy);
});

// 4 y 5. Votación
test("votación: votan todos menos el narrador, una vez, cartas de la mesa", () => {
  let s = toVoting(newGame(4));
  assert.equal(s.phase, "voting");
  assert.equal(s.current.table.length, 4);
  const [a] = pendingPlayers(s);
  const ok = s.current.table.find((c) => ownerOf(s, c) !== a);
  throwsCode(() => applyAction(s, { type: "CAST_VOTE", playerId: narr(s), cardId: ok }), "narrator_cannot_vote");
  throwsCode(() => applyAction(s, { type: "CAST_VOTE", playerId: a, cardId: "c999" }), "card_not_on_table");
  s = applyAction(s, { type: "CAST_VOTE", playerId: a, cardId: ok });
  throwsCode(() => applyAction(s, { type: "CAST_VOTE", playerId: a, cardId: ok }), "already_voted");
  assert.equal(s.phase, "voting");
});

test("votación: prohibido votar la propia carta", () => {
  const s = toVoting(newGame(4));
  const [a] = pendingPlayers(s);
  const mine = s.current.submissions.find((x) => x.playerId === a).cardId;
  throwsCode(() => applyAction(s, { type: "CAST_VOTE", playerId: a, cardId: mine }), "own_card");
});

// 6. Puntos
test("puntos: aciertan algunos pero no todos", () => {
  const r = scoreRound({
    narratorId: "A", playerIds: ["A", "B", "C", "D"],
    submissions: [{ playerId: "A", cardId: "a" }, { playerId: "B", cardId: "b" }, { playerId: "C", cardId: "c" }, { playerId: "D", cardId: "d" }],
    votes: [{ playerId: "B", cardId: "a" }, { playerId: "C", cardId: "a" }, { playerId: "D", cardId: "b" }],
  });
  assert.deepEqual([r.A.total, r.B.total, r.C.total, r.D.total], [3, 4, 3, 0]);
});

test("puntos: aciertan todos → narrador 0, demás 2", () => {
  const r = scoreRound({
    narratorId: "A", playerIds: ["A", "B", "C", "D"],
    submissions: [{ playerId: "A", cardId: "a" }, { playerId: "B", cardId: "b" }, { playerId: "C", cardId: "c" }, { playerId: "D", cardId: "d" }],
    votes: [{ playerId: "B", cardId: "a" }, { playerId: "C", cardId: "a" }, { playerId: "D", cardId: "a" }],
  });
  assert.deepEqual([r.A.total, r.B.total, r.C.total, r.D.total], [0, 2, 2, 2]);
});

test("puntos: no acierta nadie → narrador 0, demás 2 más sus votos", () => {
  const r = scoreRound({
    narratorId: "A", playerIds: ["A", "B", "C", "D"],
    submissions: [{ playerId: "A", cardId: "a" }, { playerId: "B", cardId: "b" }, { playerId: "C", cardId: "c" }, { playerId: "D", cardId: "d" }],
    votes: [{ playerId: "B", cardId: "c" }, { playerId: "C", cardId: "b" }, { playerId: "D", cardId: "b" }],
  });
  assert.deepEqual([r.A.total, r.B.total, r.C.total, r.D.total], [0, 4, 3, 2]);
  assert.deepEqual(r.B, { found: 2, bonus: 2, narrator: 0, total: 4 });
});

test("puntos: se suman al marcador al terminar la votación", () => {
  let s = toVoting(newGame(5, 3));
  s = voteAll(s, (st) => narratorCard(st)); // todos aciertan
  assert.equal(s.phase, "reveal");
  for (const p of s.players) assert.equal(p.score, p.id === narr(s) ? 0 : 2);
});

// 7. Tres jugadores
test("tres jugadores: dos cartas cada uno, mesa de 5, sin votar ninguna propia", () => {
  let s = newGame(3, 9);
  s = applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "x" });
  const [a, b] = pendingPlayers(s);
  throwsCode(() => applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: [hand(s, a)[0]] }), "wrong_card_count");
  throwsCode(() => applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: [hand(s, a)[0], hand(s, a)[0]] }), "duplicate_cards");
  s = applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: hand(s, a).slice(0, 2) });
  s = applyAction(s, { type: "SUBMIT_CARDS", playerId: b, cardIds: hand(s, b).slice(0, 2) });
  assert.equal(s.current.table.length, 5);
  const [, aSecond] = s.current.submissions.filter((x) => x.playerId === a).map((x) => x.cardId);
  throwsCode(() => applyAction(s, { type: "CAST_VOTE", playerId: a, cardId: aSecond }), "own_card");
});

test("tres jugadores: los votos a cualquiera de tus dos cartas puntúan", () => {
  const r = scoreRound({
    narratorId: "A", playerIds: ["A", "B", "C"],
    submissions: [{ playerId: "A", cardId: "a" }, { playerId: "B", cardId: "b1" }, { playerId: "B", cardId: "b2" }, { playerId: "C", cardId: "c1" }, { playerId: "C", cardId: "c2" }],
    votes: [{ playerId: "B", cardId: "a" }, { playerId: "C", cardId: "b2" }],
  });
  assert.deepEqual([r.A.total, r.B.total, r.C.total], [3, 4, 0]);
});

// 8. Final
test("final: 6, 8, 10 y 12 rondas, y empate compartido", () => {
  for (const n of [3, 4, 5, 6]) {
    let s = newGame(n, n);
    assert.equal(s.totalRounds, 2 * n);
    while (s.phase !== "completed") s = applyAction(voteAll(toVoting(s), (st) => narratorCard(st)), { type: "NEXT_ROUND" });
    // Siempre aciertan todos: cada uno suma 2 por ronda sin narrar → todos empatan.
    assert.equal(s.round, 2 * n);
    assert.equal(s.winners.length, n);
    throwsCode(() => applyAction(s, { type: "NEXT_ROUND" }), "wrong_phase");
  }
});

// 9. Recuperación
test("recuperación: guardar y reanudar en cualquier fase da el mismo resultado", () => {
  const mem = new Map();
  const store = { setItem: (k, v) => mem.set(k, v), getItem: (k) => mem.get(k) ?? null, removeItem: (k) => mem.delete(k) };
  const play = (s, resumeEach) => {
    const steps = [toVoting, (st) => voteAll(st, (x, id, o) => o[(id.charCodeAt(1) + x.round) % o.length]), (st) => applyAction(st, { type: "NEXT_ROUND" })];
    while (s.phase !== "completed") for (const f of steps) {
      s = f(s);
      if (resumeEach) { save(s, store); s = load(store); }
    }
    return s;
  };
  assert.deepEqual(play(newGame(5, 77), true), play(newGame(5, 77), false));
  store.setItem("imaginaria.partida", "{roto");
  assert.equal(load(store), null);
});

// 10. Privacidad
test("privacidad: un jugador no ve manos ajenas, ni autores ni votos antes de la revelación", () => {
  let s = newGame(4, 5);
  s = applyAction(s, { type: "NARRATOR_SUBMIT", playerId: narr(s), cardId: hand(s, narr(s))[0], clue: "x" });
  const [a, b] = pendingPlayers(s);
  s = applyAction(s, { type: "SUBMIT_CARDS", playerId: a, cardIds: [hand(s, a)[0]] });
  const forB = JSON.stringify(playerView(s, b));
  for (const p of s.players.filter((p) => p.id !== b)) for (const c of p.hand) assert.ok(!forB.includes(`"${c}"`), `B ve ${c}`);
  for (const x of s.current.submissions) assert.ok(!forB.includes(`"${x.cardId}"`));

  s = toVotingRest(s);
  const [v] = pendingPlayers(s);
  s = applyAction(s, { type: "CAST_VOTE", playerId: v, cardId: s.current.table.find((c) => ownerOf(s, c) !== v) });
  for (const id of s.players.map((p) => p.id)) {
    const view = playerView(s, id);
    assert.equal(view.reveal, null);
    assert.ok(!("submissions" in view) && !("votes" in view));
    if (id !== v) assert.equal(view.myVote, null);
  }
  assert.equal(publicView(s).reveal, null);
  const tv = JSON.stringify(publicView(s));
  for (const p of s.players) for (const c of p.hand.filter((x) => !s.current.table.includes(x))) assert.ok(!tv.includes(`"${c}"`));

  assert.deepEqual(publicView(s).waitingFor, pendingPlayers(s));
  s = voteAll(s, (_, __, o) => o[0]);
  assert.ok(publicView(s).reveal.votes.length === 3);
  assert.deepEqual(publicView(s).waitingFor, []);
});
function toVotingRest(s) {
  for (const id of pendingPlayers(s)) s = applyAction(s, { type: "SUBMIT_CARDS", playerId: id, cardIds: [hand(s, id)[0]] });
  return s;
}

// 11. Partidas simuladas
test("simulación: 200 partidas aleatorias de 3 a 6 jugadores sin errores y con puntos coherentes", () => {
  for (let g = 0; g < 200; g++) {
    const n = 3 + (g % 4);
    let s = newGame(n, g * 7919);
    let sum = 0;
    while (s.phase !== "completed") {
      s = toVoting(s);
      s = voteAll(s, (st, id, o) => o[(g + id.charCodeAt(1) * 31 + st.round) % o.length]);
      const sc = Object.values(s.current.scores);
      assert.ok(sc.every((x) => x.total >= 0));
      sum += sc.reduce((a, x) => a + x.total, 0);
      assert.equal(new Set(s.current.table).size, s.current.table.length);
      s = applyAction(s, { type: "NEXT_ROUND" });
    }
    assert.equal(s.players.reduce((a, p) => a + p.score, 0), sum);
    assert.equal(s.history.length, 2 * n);
    assert.ok(s.winners.length >= 1);
  }
});
