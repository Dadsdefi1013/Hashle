import { WORD_LENGTH } from "./constants";
import type { LetterState } from "./score";
import { isAllowedWord } from "./words";

export type GameStatus = "playing" | "won" | "lost";
export type GameError =
  "not-enough-letters" | "not-in-word-list" | "network" | "rate-limited";

/**
 * Browser-side game state. The browser never knows the answer while playing:
 * the server scores each guess. `answer` is filled in only when the server reveals it
 * after a loss (on a win, the last guess is the answer).
 */
export interface GameState {
  day: number;
  guesses: string[];
  results: LetterState[][];
  current: string;
  status: GameStatus;
  /** Signed ticket from the server; sent back with the next guess. */
  ticket: string | null;
  answer: string | null;
  /** True while a guess is on its way to the server. */
  pending: boolean;
  error: GameError | null;
  /** Bumps on every rejected guess so the UI can re-trigger the shake animation. */
  errorCount: number;
}

export interface AcceptedGuess {
  result: LetterState[];
  solved: boolean;
  gameOver: boolean;
  ticket: string;
  answer?: string;
}

export type GameAction =
  | { type: "add"; letter: string }
  | { type: "remove" }
  /** Local checks before sending; sets `pending` if the guess can go to the server. */
  | { type: "submit" }
  | { type: "accepted"; guess: AcceptedGuess }
  | { type: "rejected"; error: GameError };

export function createGame(day: number): GameState {
  return {
    day,
    guesses: [],
    results: [],
    current: "",
    status: "playing",
    ticket: null,
    answer: null,
    pending: false,
    error: null,
    errorCount: 0,
  };
}

function reject(state: GameState, error: GameError): GameState {
  return { ...state, pending: false, error, errorCount: state.errorCount + 1 };
}

/** Pure game state machine: same input always gives the same output (easy to test). */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "accepted": {
      if (!state.pending) return state;
      const { result, solved, gameOver, ticket, answer } = action.guess;
      return {
        ...state,
        guesses: [...state.guesses, state.current],
        results: [...state.results, result],
        current: "",
        status: solved ? "won" : gameOver ? "lost" : "playing",
        ticket,
        answer: solved ? state.current : (answer ?? null),
        pending: false,
        error: null,
      };
    }
    case "rejected":
      return reject(state, action.error);
  }

  if (state.status !== "playing" || state.pending) return state;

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
      return { ...state, pending: true, error: null };
    }
  }
}

// ---------- Saving progress in the browser ----------

const STORAGE_KEY = "hashle:game";

type SavedGame = Pick<
  GameState,
  "day" | "guesses" | "results" | "status" | "ticket" | "answer"
>;

export function saveGame(state: GameState): void {
  const saved: SavedGame = {
    day: state.day,
    guesses: state.guesses,
    results: state.results,
    status: state.status,
    ticket: state.ticket,
    answer: state.answer,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Private browsing or storage full: the game still works, it just won't resume.
  }
}

/** Loads today's saved game, or a fresh one if there's nothing saved for this day. */
export function loadGame(day: number): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as SavedGame;
      if (
        saved.day === day &&
        Array.isArray(saved.guesses) &&
        Array.isArray(saved.results)
      ) {
        return { ...createGame(day), ...saved };
      }
    }
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return createGame(day);
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
