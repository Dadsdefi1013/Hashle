import { describe, expect, it } from "vitest";
import { getAnswerForDay } from "@/lib/answer";
import { parseLaunchDate } from "@/lib/day";
import { createTicket, readTicket } from "@/lib/game-ticket";
import { handleGuess, type GuessResponse } from "@/lib/guess-service";
import { isAllowedWord } from "@/lib/words";

const SALT = "test-salt-0123456789abcdef";
const LAUNCH = parseLaunchDate("2026-12-01");
const NOW = Date.parse("2026-12-10T15:00:00Z"); // puzzle #10
const DAY = 10;
const ANSWER = getAnswerForDay(DAY, SALT);

// Six valid words that are guaranteed not to be today's answer.
const WRONG = [
  "CRANE",
  "SLATE",
  "PIOUS",
  "FUZZY",
  "MIGHT",
  "DWARF",
  "GLYPH",
  "JUMBO",
].filter((w) => w !== ANSWER);

function guess(
  word: string,
  ticket?: string | null,
  day = DAY,
  now = NOW,
): GuessResponse {
  return handleGuess({ guess: word, day, ticket }, now, SALT, LAUNCH);
}

function ok(res: GuessResponse) {
  if (!res.ok) throw new Error(`Expected ok, got ${res.error}`);
  return res;
}

describe("game tickets", () => {
  it("round-trips a valid ticket", () => {
    const t = createTicket({ d: 3, g: ["CRANE"] }, SALT);
    expect(readTicket(t, SALT)).toEqual({ d: 3, g: ["CRANE"] });
  });

  it("rejects a tampered ticket", () => {
    const t = createTicket({ d: 3, g: ["CRANE"] }, SALT);
    const [, sig] = t.split(".");
    const forged = `${Buffer.from(JSON.stringify({ d: 3, g: ["A", "B"] })).toString("base64url")}.${sig}`;
    expect(readTicket(forged, SALT)).toBeNull();
  });

  it("rejects a ticket signed with a different secret", () => {
    const t = createTicket({ d: 3, g: [] }, "some-other-secret-value");
    expect(readTicket(t, SALT)).toBeNull();
  });

  it("rejects junk", () => {
    expect(readTicket("not-a-ticket", SALT)).toBeNull();
    expect(readTicket(123, SALT)).toBeNull();
  });
});

describe("handleGuess", () => {
  it("scores a valid guess and returns a ticket, without revealing the answer", () => {
    const res = ok(guess(WRONG[0]));
    expect(res.result).toHaveLength(5);
    expect(res.solved).toBe(false);
    expect(res.gameOver).toBe(false);
    expect(res.answer).toBeUndefined();
    expect(readTicket(res.ticket, SALT)).toEqual({ d: DAY, g: [WRONG[0]] });
  });

  it("solves with the right word", () => {
    const res = ok(guess(ANSWER));
    expect(res.solved).toBe(true);
    expect(res.gameOver).toBe(true);
    expect(res.result.every((r) => r === "correct")).toBe(true);
  });

  it("reveals the answer only after the 6th wrong guess", () => {
    let ticket: string | null = null;
    for (let i = 0; i < 6; i++) {
      const res = ok(guess(WRONG[i], ticket));
      ticket = res.ticket;
      if (i < 5) {
        expect(res.gameOver).toBe(false);
        expect(res.answer).toBeUndefined();
      } else {
        expect(res.gameOver).toBe(true);
        expect(res.answer).toBe(ANSWER);
      }
    }
    // No 7th guess.
    expect(guess(WRONG[6], ticket)).toMatchObject({ ok: false, error: "game-over" });
  });

  it("refuses more guesses after a win", () => {
    const won = ok(guess(ANSWER));
    expect(guess(WRONG[0], won.ticket)).toMatchObject({ ok: false, error: "game-over" });
  });

  it("rejects words that aren't in the list (and doesn't use up a guess)", () => {
    expect(isAllowedWord("XYZZY")).toBe(false);
    expect(guess("XYZZY")).toMatchObject({
      ok: false,
      status: 422,
      error: "not-in-word-list",
    });
  });

  it("detects that midnight UTC passed mid-game", () => {
    expect(guess(WRONG[0], null, DAY - 1)).toMatchObject({
      ok: false,
      status: 409,
      error: "new-day",
      day: DAY,
    });
  });

  it("rejects yesterday's ticket", () => {
    const yesterday = createTicket({ d: DAY - 1, g: [] }, SALT);
    expect(guess(WRONG[0], yesterday)).toMatchObject({ ok: false, error: "bad-ticket" });
  });

  it("rejects a forged ticket claiming 5 guesses (can't trick the server into revealing)", () => {
    const fake = createTicket(
      { d: DAY, g: WRONG.slice(0, 5) },
      "attacker-guessed-secret",
    );
    expect(guess(WRONG[5], fake)).toMatchObject({ ok: false, error: "bad-ticket" });
  });

  it("rejects malformed requests", () => {
    expect(handleGuess({}, NOW, SALT, LAUNCH)).toMatchObject({
      ok: false,
      error: "bad-request",
    });
    expect(handleGuess({ guess: 5, day: DAY }, NOW, SALT, LAUNCH)).toMatchObject({
      ok: false,
      error: "bad-request",
    });
  });

  it("is case-insensitive for the guess", () => {
    expect(ok(guess(WRONG[0].toLowerCase())).result).toHaveLength(5);
  });
});
