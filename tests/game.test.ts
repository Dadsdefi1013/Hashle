import { describe, expect, it } from "vitest";
import { createGame, gameReducer, type GameAction, type GameState } from "@/lib/game";
import { getKeyStates } from "@/lib/keyboard";

function type(state: GameState, word: string, submit = true): GameState {
  const actions: GameAction[] = word.split("").map((letter) => ({ type: "add", letter }));
  if (submit) actions.push({ type: "submit" });
  return actions.reduce(gameReducer, state);
}

describe("game rules", () => {
  it("rejects an invalid word without using up a guess", () => {
    const s = type(createGame("BLOCK"), "XYZZY");
    expect(s.error).toBe("not-in-word-list");
    expect(s.guesses).toHaveLength(0);
    expect(s.current).toBe("XYZZY"); // stays on the row so the player can fix it
  });

  it("rejects a guess with fewer than 5 letters", () => {
    const s = type(createGame("BLOCK"), "BLO");
    expect(s.error).toBe("not-enough-letters");
    expect(s.guesses).toHaveLength(0);
  });

  it("bumps errorCount on each rejection (so the shake replays)", () => {
    let s = type(createGame("BLOCK"), "XYZZY");
    s = gameReducer(s, { type: "submit" });
    expect(s.errorCount).toBe(2);
  });

  it("caps input at 5 letters and ignores non-letters", () => {
    let s = type(createGame("BLOCK"), "CRANES", false);
    s = gameReducer(s, { type: "add", letter: "1" });
    expect(s.current).toBe("CRANE");
  });

  it("backspace removes the last letter", () => {
    const s = gameReducer(type(createGame("BLOCK"), "CRA", false), { type: "remove" });
    expect(s.current).toBe("CR");
  });

  it("wins on the correct word", () => {
    const s = type(type(createGame("BLOCK"), "CRANE"), "BLOCK");
    expect(s.status).toBe("won");
    expect(s.guesses).toEqual(["CRANE", "BLOCK"]);
  });

  it("loses after 6 wrong guesses and then ignores input", () => {
    let s = createGame("BLOCK");
    for (const w of ["CRANE", "SLATE", "PIOUS", "FUZZY", "MIGHT", "DWARF"])
      s = type(s, w);
    expect(s.status).toBe("lost");
    const after = type(s, "BLOCK");
    expect(after).toBe(s);
  });
});

describe("keyboard colors", () => {
  it("keeps the best color a letter has earned", () => {
    // "ROBOT" vs FLOOR: one O is green, the other yellow, so O shows green.
    // R starts yellow, then turns green after guessing "FLOOR".
    let s = type(createGame("FLOOR"), "ROBOT");
    expect(getKeyStates(s.guesses, s.results).O).toBe("correct");
    expect(getKeyStates(s.guesses, s.results).R).toBe("present");
    expect(getKeyStates(s.guesses, s.results).B).toBe("absent");
    s = type(s, "FLOOR");
    expect(getKeyStates(s.guesses, s.results).R).toBe("correct");
  });

  it("never downgrades green to yellow", () => {
    let s = type(createGame("FLOOR"), "FLOOD"); // O's in positions 3 and 4 are green
    expect(getKeyStates(s.guesses, s.results).O).toBe("correct");
    s = type(s, "ROBOT");
    expect(getKeyStates(s.guesses, s.results).O).toBe("correct");
  });
});
