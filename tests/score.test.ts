import { describe, expect, it } from "vitest";
import { scoreGuess } from "@/lib/score";

const C = "correct";
const P = "present";
const A = "absent";

describe("scoreGuess", () => {
  it("handles repeated S correctly: SASSY vs ASSET", () => {
    // ASSET has two S's. The middle S is green, one more S can be yellow, the third is gray.
    expect(scoreGuess("SASSY", "ASSET")).toEqual([P, P, C, A, A]);
  });

  it("colors only as many L's as the answer has: LLAMA vs HELLO", () => {
    // HELLO has exactly two L's, so both L's in LLAMA are yellow, and no more.
    expect(scoreGuess("LLAMA", "HELLO")).toEqual([P, P, A, A, A]);
  });

  it("returns all green for an exact match", () => {
    expect(scoreGuess("BLOCK", "BLOCK")).toEqual([C, C, C, C, C]);
  });

  it("never over-counts: EERIE vs THREE (answer has two E's, guess has three)", () => {
    expect(scoreGuess("EERIE", "THREE")).toEqual([P, A, C, A, C]);
  });

  it("assigns greens before yellows: ROBOT vs FLOOR", () => {
    // The O in position 4 is green, which leaves one O for the yellow in position 2.
    expect(scoreGuess("ROBOT", "FLOOR")).toEqual([P, P, A, C, A]);
  });

  it("only one yellow when the answer has one copy: SPEED vs ABIDE", () => {
    expect(scoreGuess("SPEED", "ABIDE")).toEqual([A, A, P, A, P]);
  });

  it("returns all gray when nothing matches", () => {
    expect(scoreGuess("FUZZY", "BLOCK")).toEqual([A, A, A, A, A]);
  });

  it("ignores upper/lower case", () => {
    expect(scoreGuess("block", "BLOCK")).toEqual([C, C, C, C, C]);
  });

  it("throws if lengths differ", () => {
    expect(() => scoreGuess("BLOC", "BLOCK")).toThrow();
  });
});
