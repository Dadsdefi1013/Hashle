import type { LetterState } from "./score";

/** Delay between each tile's flip, and how long one flip takes (ms). */
export const FLIP_STAGGER_MS = 300;
export const FLIP_DURATION_MS = 500;
/** Total time to reveal a full row of 5 tiles. */
export const REVEAL_MS = FLIP_STAGGER_MS * 4 + FLIP_DURATION_MS;

export const STATE_COLOR_VAR: Record<LetterState, string> = {
  correct: "var(--tile-correct)",
  present: "var(--tile-present)",
  absent: "var(--tile-absent)",
};

export const STATE_LABEL: Record<LetterState, string> = {
  correct: "correct",
  present: "in the word, wrong spot",
  absent: "not in the word",
};

/** Win message by number of guesses used (1-6). */
export const WIN_MESSAGES = [
  "Genius",
  "Magnificent",
  "Impressive",
  "Splendid",
  "Great",
  "Phew",
];
