import { describe, expect, it } from "vitest";
import { ANSWERS } from "@/lib/words/answers";
import { isAllowedWord } from "@/lib/words";

describe("answer list", () => {
  it("has at least 365 words (one year without repeats)", () => {
    expect(ANSWERS.length).toBeGreaterThanOrEqual(365);
  });

  it("every answer is exactly 5 letters A-Z", () => {
    const bad = ANSWERS.filter((w) => !/^[A-Z]{5}$/.test(w));
    expect(bad).toEqual([]);
  });

  it("has no duplicates", () => {
    const seen = new Set<string>();
    const dupes = ANSWERS.filter((w) => (seen.has(w) ? true : (seen.add(w), false)));
    expect(dupes).toEqual([]);
  });

  it("every answer is also a valid guess", () => {
    const missing = ANSWERS.filter((w) => !isAllowedWord(w));
    expect(missing).toEqual([]);
  });

  it("leaves out words we decided not to use as answers", () => {
    for (const w of ["POKER", "DEGEN", "WAGER", "STEAL"])
      expect(ANSWERS).not.toContain(w);
  });
});
