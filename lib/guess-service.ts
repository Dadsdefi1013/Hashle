import "server-only";
import { getAnswerForDay, getAnswerSalt } from "./answer";
import { MAX_GUESSES } from "./constants";
import { getDayNumber } from "./day";
import { createTicket, readTicket, type Ticket } from "./game-ticket";
import { scoreGuess, type LetterState } from "./score";
import { isAllowedWord } from "./words";

export interface GuessRequest {
  guess?: unknown;
  day?: unknown;
  ticket?: unknown;
}

export type GuessResponse =
  | {
      ok: true;
      result: LetterState[];
      solved: boolean;
      gameOver: boolean;
      ticket: string;
      /** Only sent when the player has used all 6 guesses without solving it. */
      answer?: string;
    }
  | {
      ok: false;
      status: number;
      error: "bad-request" | "new-day" | "bad-ticket" | "game-over" | "not-in-word-list";
      day?: number;
    };

/**
 * All the rules for checking a guess, kept apart from the HTTP route so it can be tested
 * directly. The server decides the day; the client's day is only used to detect that
 * midnight UTC passed mid-game.
 */
export function handleGuess(
  body: GuessRequest,
  nowMs: number = Date.now(),
  salt: string = getAnswerSalt(),
  launchMs?: number,
): GuessResponse {
  const today = getDayNumber(nowMs, launchMs);

  if (typeof body.guess !== "string" || !Number.isInteger(body.day)) {
    return { ok: false, status: 400, error: "bad-request" };
  }
  if (body.day !== today) {
    return { ok: false, status: 409, error: "new-day", day: today };
  }

  let ticket: Ticket = { d: today, g: [] };
  if (body.ticket !== undefined && body.ticket !== null) {
    const parsed = readTicket(body.ticket, salt);
    if (!parsed || parsed.d !== today || parsed.g.length > MAX_GUESSES) {
      return { ok: false, status: 400, error: "bad-ticket" };
    }
    ticket = parsed;
  }

  const answer = getAnswerForDay(today, salt);
  if (ticket.g.length >= MAX_GUESSES || ticket.g.includes(answer)) {
    return { ok: false, status: 409, error: "game-over" };
  }

  const guess = body.guess.toUpperCase();
  if (!isAllowedWord(guess)) {
    return { ok: false, status: 422, error: "not-in-word-list" };
  }

  const result = scoreGuess(guess, answer);
  const solved = guess === answer;
  const guesses = [...ticket.g, guess];
  const gameOver = solved || guesses.length >= MAX_GUESSES;

  return {
    ok: true,
    result,
    solved,
    gameOver,
    ticket: createTicket({ d: today, g: guesses }, salt),
    ...(gameOver && !solved ? { answer } : {}),
  };
}
