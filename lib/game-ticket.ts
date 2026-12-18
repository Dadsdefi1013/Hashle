import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A "game ticket" is a small signed note the server hands back after every guess:
 * which day it's for and every guess made so far. The browser keeps it and sends it
 * with the next guess. Because it's signed with a server secret, a player can't fake
 * "I've already used 6 guesses" to get the answer revealed early.
 *
 * Phase 4 replaces this with a database record per wallet; the ticket keeps guests honest.
 */
export interface Ticket {
  d: number; // puzzle day
  g: string[]; // guesses so far, uppercase
}

function signingKey(salt: string): Buffer {
  return createHmac("sha256", salt).update("hashle-ticket-v1").digest();
}

function sign(payload: string, salt: string): string {
  return createHmac("sha256", signingKey(salt)).update(payload).digest("base64url");
}

export function createTicket(ticket: Ticket, salt: string): string {
  const payload = Buffer.from(JSON.stringify(ticket)).toString("base64url");
  return `${payload}.${sign(payload, salt)}`;
}

/** Returns the ticket if the signature is valid and the shape is right; otherwise null. */
export function readTicket(token: unknown, salt: string): Ticket | null {
  if (typeof token !== "string" || token.length > 2000) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expected = Buffer.from(sign(payload, salt));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      !Number.isInteger(data?.d) ||
      !Array.isArray(data?.g) ||
      !data.g.every((w: unknown) => typeof w === "string" && /^[A-Z]{5}$/.test(w))
    ) {
      return null;
    }
    return { d: data.d, g: data.g };
  } catch {
    return null;
  }
}
