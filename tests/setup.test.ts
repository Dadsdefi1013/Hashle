import { describe, expect, it } from "vitest";
import { GAME_NAME, MAX_GUESSES, WORD_LENGTH } from "@/lib/constants";

describe("Phase 0 setup", () => {
  it("resolves the @/ import alias", () => {
    expect(GAME_NAME).toBe("Hashle");
  });

  it("uses Wordle rules: 5 letters, 6 guesses", () => {
    expect(WORD_LENGTH).toBe(5);
    expect(MAX_GUESSES).toBe(6);
  });
});
