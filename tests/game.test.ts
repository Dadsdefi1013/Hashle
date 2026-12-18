import { describe, expect, it } from "vitest";
import { MAX_GUESSES } from "@/lib/constants";
import { createGame, gameReducer, type GameAction, type GameState } from "@/lib/game";
import { getKeyStates } from "@/lib/keyboard";
import { scoreGuess } from "@/lib/score";

function typeWord(state: GameState, word: string, submit = true): GameState {
  const actions: GameAction[] = word.split("").map((letter) => ({ type: "add", letter }));
  if (submit) actions.push({ type: "submit" });
  return actions.reduce(gameReducer, state);
}

/** Types a word, submits it, and plays the server's part (scoring against `answer`). */
function play(state: GameState, word: string, answer: string): GameState {
  const s = typeWord(state, word);
  if (!s.pending) return s;
  const result = scoreGuess(s.current, answer);
  const solved = s.current === answer;
  const gameOver = solved || s.guesses.length + 1 >= MAX_GUESSES;
  return gameReducer(s, {
    type: "accepted",
    guess: {
      result,
      solved,
      gameOver,
      ticket: `ticket-${s.guesses.length + 1}`,
      ...(gameOver && !solved ? { answer } : {}),
    },
  });
}

describe("game rules (browser side)", () => {
  it("rejects an invalid word without sending it or using up a guess", () => {
    const s = typeWord(createGame(1), "XYZZY");
    expect(s.error).toBe("not-in-word-list");
    expect(s.pending).toBe(false);
    expect(s.guesses).toHaveLength(0);
    expect(s.current).toBe("XYZZY"); // stays on the row so the player can fix it
  });

  it("rejects a guess with fewer than 5 letters", () => {
    const s = typeWord(createGame(1), "BLO");
    expect(s.error).toBe("not-enough-letters");
    expect(s.guesses).toHaveLength(0);
  });

  it("bumps errorCount on each rejection (so the shake replays)", () => {
    let s = typeWord(createGame(1), "XYZZY");
    s = gameReducer(s, { type: "submit" });
    expect(s.errorCount).toBe(2);
  });

  it("caps input at 5 letters and ignores non-letters", () => {
    let s = typeWord(createGame(1), "CRANES", false);
    s = gameReducer(s, { type: "add", letter: "1" });
    expect(s.current).toBe("CRANE");
  });

  it("backspace removes the last letter", () => {
    const s = gameReducer(typeWord(createGame(1), "CRA", false), { type: "remove" });
    expect(s.current).toBe("CR");
  });

  it("a valid word waits for the server (pending) and locks input meanwhile", () => {
    const s = typeWord(createGame(1), "CRANE");
    expect(s.pending).toBe(true);
    expect(s.guesses).toHaveLength(0);
    expect(gameReducer(s, { type: "remove" })).toBe(s);
  });

  it("a server/network error unlocks the row so the player can retry", () => {
    const s = gameReducer(typeWord(createGame(1), "CRANE"), {
      type: "rejected",
      error: "network",
    });
    expect(s.pending).toBe(false);
    expect(s.current).toBe("CRANE");
    expect(s.error).toBe("network");
  });

  it("stores the server's ticket after each guess", () => {
    const s = play(createGame(1), "CRANE", "BLOCK");
    expect(s.ticket).toBe("ticket-1");
    expect(s.answer).toBeNull(); // still secret
  });

  it("wins on the correct word", () => {
    const s = play(play(createGame(1), "CRANE", "BLOCK"), "BLOCK", "BLOCK");
    expect(s.status).toBe("won");
    expect(s.guesses).toEqual(["CRANE", "BLOCK"]);
    expect(s.answer).toBe("BLOCK");
  });

  it("loses after 6 wrong guesses, learns the answer from the server, then ignores input", () => {
    let s = createGame(1);
    for (const w of ["CRANE", "SLATE", "PIOUS", "FUZZY", "MIGHT", "DWARF"])
      s = play(s, w, "BLOCK");
    expect(s.status).toBe("lost");
    expect(s.answer).toBe("BLOCK");
    expect(typeWord(s, "BLOCK")).toBe(s);
  });
});

describe("keyboard colors", () => {
  it("keeps the best color a letter has earned", () => {
    // "ROBOT" vs FLOOR: one O is green, the other yellow, so O shows green.
    // R starts yellow, then turns green after guessing "FLOOR".
    let s = play(createGame(1), "ROBOT", "FLOOR");
    expect(getKeyStates(s.guesses, s.results).O).toBe("correct");
    expect(getKeyStates(s.guesses, s.results).R).toBe("present");
    expect(getKeyStates(s.guesses, s.results).B).toBe("absent");
    s = play(s, "FLOOR", "FLOOR");
    expect(getKeyStates(s.guesses, s.results).R).toBe("correct");
  });

  it("never downgrades green to yellow", () => {
    let s = play(createGame(1), "FLOOD", "FLOOR"); // O's in positions 3 and 4 are green
    expect(getKeyStates(s.guesses, s.results).O).toBe("correct");
    s = play(s, "ROBOT", "FLOOR");
    expect(getKeyStates(s.guesses, s.results).O).toBe("correct");
  });
});
