import { describe, expect, it } from "vitest";
import { getAnswerForDay } from "@/lib/answer";
import { ANSWERS } from "@/lib/words/answers";

const SALT = "test-salt-0123456789abcdef";

describe("getAnswerForDay", () => {
  it("the same day always gives the same answer", () => {
    expect(getAnswerForDay(42, SALT)).toBe(getAnswerForDay(42, SALT));
  });

  it("always returns a word from the answer list", () => {
    for (let day = 1; day <= 50; day++)
      expect(ANSWERS).toContain(getAnswerForDay(day, SALT));
  });

  it("never repeats a word until the whole list has been used", () => {
    const year = Array.from({ length: ANSWERS.length }, (_, i) =>
      getAnswerForDay(i + 1, SALT),
    );
    expect(new Set(year).size).toBe(ANSWERS.length);
  });

  it("starts a fresh shuffled cycle after the list runs out", () => {
    const n = ANSWERS.length;
    const cycle2 = Array.from({ length: n }, (_, i) => getAnswerForDay(n + i + 1, SALT));
    expect(new Set(cycle2).size).toBe(n);
    const cycle1 = Array.from({ length: n }, (_, i) => getAnswerForDay(i + 1, SALT));
    expect(cycle2).not.toEqual(cycle1);
  });

  it("a different salt gives a different order (so the public list can't be predicted)", () => {
    const a = Array.from({ length: 10 }, (_, i) => getAnswerForDay(i + 1, SALT));
    const b = Array.from({ length: 10 }, (_, i) =>
      getAnswerForDay(i + 1, "another-secret-salt-xyz"),
    );
    expect(a).not.toEqual(b);
  });

  it("does not just walk the list in alphabetical order", () => {
    const first10 = Array.from({ length: 10 }, (_, i) => getAnswerForDay(i + 1, SALT));
    expect(first10).not.toEqual(ANSWERS.slice(0, 10));
  });

  it("rejects invalid day numbers", () => {
    expect(() => getAnswerForDay(0, SALT)).toThrow();
    expect(() => getAnswerForDay(1.5, SALT)).toThrow();
  });
});
