// Vistas filtradas del estado. Lo que se muestra en una pantalla sale siempre de
// aquí, nunca del estado completo, para no filtrar información privada.
import { Phase } from "./states.js";
import { pendingPlayers } from "./game.js";

const publicPlayers = (s) => s.players.map(({ id, name, avatar, score }) => ({ id, name, avatar, score }));

/** Lo que puede ver todo el mundo (por ejemplo, la tele). */
export function publicView(s) {
  const c = s.current;
  const revealed = s.phase === Phase.REVEAL;
  return {
    phase: s.phase,
    round: s.round,
    totalRounds: s.totalRounds,
    players: publicPlayers(s),
    winners: s.winners,
    narratorId: c?.narratorId ?? null,
    clue: s.phase === Phase.CLUE ? null : c?.clue ?? null,
    waitingFor: pendingPlayers(s),
    submittedCount: c ? c.submissions.length : 0,
    votedCount: c ? c.votes.length : 0,
    table: s.phase === Phase.VOTING || revealed ? c.table : null,
    // Solo en la revelación: autores, votos, carta original y puntos.
    reveal: revealed ? {
      narratorCard: c.submissions.find((x) => x.playerId === c.narratorId).cardId,
      submissions: c.submissions,
      votes: c.votes,
      scores: c.scores,
    } : null,
  };
}

/** Lo que ve un jugador concreto: lo público más su mano y sus elecciones. */
export function playerView(s, playerId) {
  const c = s.current;
  const me = s.players.find((p) => p.id === playerId);
  return {
    ...publicView(s),
    me: playerId,
    hand: me ? [...me.hand] : [],
    mySubmissions: c ? c.submissions.filter((x) => x.playerId === playerId).map((x) => x.cardId) : [],
    myVote: c?.votes.find((v) => v.playerId === playerId)?.cardId ?? null,
  };
}
