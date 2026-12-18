import { describe, expect, it } from "vitest";
import { allowedWordCount, isAllowedWord } from "@/lib/words";

describe("allowed word list", () => {
  it("accepts real five-letter words in any case", () => {
    expect(isAllowedWord("CRANE")).toBe(true);
    expect(isAllowedWord("crane")).toBe(true);
  });

  it("rejects made-up words", () => {
    expect(isAllowedWord("XYZZY")).toBe(false);
    expect(isAllowedWord("ABCDE")).toBe(false);
  });

  it("rejects wrong lengths and non-letters", () => {
    expect(isAllowedWord("BLOC")).toBe(false);
    expect(isAllowedWord("BLOCKS")).toBe(false);
    expect(isAllowedWord("BL0CK")).toBe(false);
  });

  it("includes crypto extras", () => {
    expect(isAllowedWord("DEGEN")).toBe(true);
  });

  it("is a large list", () => {
    expect(allowedWordCount()).toBeGreaterThan(10_000);
  });
});
