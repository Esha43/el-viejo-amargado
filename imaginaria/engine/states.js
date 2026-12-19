// Fases de una partida y transiciones permitidas.
export const Phase = Object.freeze({
  WAITING: "waiting",
  DEALING: "dealing",
  CLUE: "clue_submission",
  CARDS: "card_submission",
  VOTING: "voting",
  REVEAL: "reveal",
  COMPLETED: "completed",
});

export const TRANSITIONS = Object.freeze({
  [Phase.WAITING]: [Phase.DEALING],
  [Phase.DEALING]: [Phase.CLUE],
  [Phase.CLUE]: [Phase.CARDS],
  [Phase.CARDS]: [Phase.VOTING],
  [Phase.VOTING]: [Phase.REVEAL],
  [Phase.REVEAL]: [Phase.CLUE, Phase.COMPLETED],
  [Phase.COMPLETED]: [],
});

/** Acción que acepta cada fase. */
export const ACTION_PHASE = Object.freeze({
  NARRATOR_SUBMIT: Phase.CLUE,
  SUBMIT_CARDS: Phase.CARDS,
  CAST_VOTE: Phase.VOTING,
  NEXT_ROUND: Phase.REVEAL,
});
