import { MAX_GUESSES, WORD_LENGTH } from "./constants";
import { scoreGuess, type LetterState } from "./score";
import { isAllowedWord } from "./words";

export type GameStatus = "playing" | "won" | "lost";
export type GameError = "not-enough-letters" | "not-in-word-list";

export interface GameState {
  answer: string;
  guesses: string[];
  results: LetterState[][];
  current: string;
  status: GameStatus;
  error: GameError | null;
  /** Bumps on every rejected guess so the UI can re-trigger the shake animation. */
  errorCount: number;
}

export type GameAction =
  | { type: "add"; letter: string }
  | { type: "remove" }
  | { type: "submit" }
  | { type: "reset"; answer: string };

export function createGame(answer: string): GameState {
  return {
    answer: answer.toUpperCase(),
    guesses: [],
    results: [],
    current: "",
    status: "playing",
    error: null,
    errorCount: 0,
  };
}

function reject(state: GameState, error: GameError): GameState {
  return { ...state, error, errorCount: state.errorCount + 1 };
}

/** Pure game state machine: same input always gives the same output (easy to test). */
export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "reset") return createGame(action.answer);
  if (state.status !== "playing") return state;

  switch (action.type) {
    case "add": {
      const letter = action.letter.toUpperCase();
      if (!/^[A-Z]$/.test(letter) || state.current.length >= WORD_LENGTH) return state;
      return { ...state, current: state.current + letter, error: null };
    }
    case "remove":
      return { ...state, current: state.current.slice(0, -1), error: null };
    case "submit": {
      if (state.current.length < WORD_LENGTH) return reject(state, "not-enough-letters");
      if (!isAllowedWord(state.current)) return reject(state, "not-in-word-list");

      const result = scoreGuess(state.current, state.answer);
      const guesses = [...state.guesses, state.current];
      const won = result.every((r) => r === "correct");
      const status: GameStatus = won
        ? "won"
        : guesses.length >= MAX_GUESSES
          ? "lost"
          : "playing";

      return {
        ...state,
        guesses,
        results: [...state.results, result],
        current: "",
        status,
        error: null,
      };
    }
  }
}
