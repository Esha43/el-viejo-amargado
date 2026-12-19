// Puntuación de una ronda (regla del juego original).
//
// - Si aciertan algunos pero no todos: narrador 3, quien acierta 3, quien falla 0.
// - Si aciertan todos o nadie: narrador 0 y cada uno de los demás 2.
// - Además, cada jugador que no narra gana 1 punto por cada voto que reciba
//   cualquiera de sus cartas.

export const POINTS = Object.freeze({ FOUND: 3, NARRATOR: 3, ALL_OR_NONE: 2, PER_VOTE: 1 });

/**
 * @param {{narratorId:string, playerIds:string[], submissions:{playerId,cardId}[], votes:{playerId,cardId}[]}} r
 * @returns {Record<string,{found:number, bonus:number, narrator:number, total:number}>}
 */
export function scoreRound({ narratorId, playerIds, submissions, votes }) {
  const narratorCard = submissions.find((s) => s.playerId === narratorId)?.cardId;
  const owner = Object.fromEntries(submissions.map((s) => [s.cardId, s.playerId]));
  const voters = playerIds.filter((id) => id !== narratorId);
  const hits = votes.filter((v) => v.cardId === narratorCard).length;
  const allOrNone = hits === 0 || hits === voters.length;

  const score = Object.fromEntries(playerIds.map((id) => [id, { found: 0, bonus: 0, narrator: 0, total: 0 }]));
  score[narratorId].narrator = allOrNone ? 0 : POINTS.NARRATOR;
  for (const id of voters) {
    const vote = votes.find((v) => v.playerId === id);
    score[id].found = allOrNone ? POINTS.ALL_OR_NONE : vote?.cardId === narratorCard ? POINTS.FOUND : 0;
  }
  for (const v of votes) {
    const o = owner[v.cardId];
    if (o !== undefined && o !== narratorId) score[o].bonus += POINTS.PER_VOTE;
  }
  for (const s of Object.values(score)) s.total = s.found + s.bonus + s.narrator;
  return score;
}

/** Ids de quienes tienen la puntuación máxima (empate = victoria compartida). */
export function winners(players) {
  const max = Math.max(...players.map((p) => p.score));
  return players.filter((p) => p.score === max).map((p) => p.id);
}
