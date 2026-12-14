import type { LetterState } from "./score";

export type KeyStates = Record<string, LetterState>;

const RANK: Record<LetterState, number> = { absent: 0, present: 1, correct: 2 };

/** Returns each letter's best color across all guesses (green beats yellow beats gray). */
export function getKeyStates(guesses: string[], results: LetterState[][]): KeyStates {
  const states: KeyStates = {};
  guesses.forEach((guess, row) => {
    guess
      .toUpperCase()
      .split("")
      .forEach((letter, i) => {
        const next = results[row]?.[i];
        if (!next) return;
        const prev = states[letter];
        if (!prev || RANK[next] > RANK[prev]) states[letter] = next;
      });
  });
  return states;
}
