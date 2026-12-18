import "server-only";
import { createHmac } from "node:crypto";
import { ANSWERS } from "./words/answers";

const DEV_SALT = "hashle-dev-salt-do-not-use-in-production";
let warned = false;

/** Reads the secret salt. Required in production; a fixed dev salt is used locally. */
export function getAnswerSalt(): string {
  const salt = process.env.ANSWER_SALT;
  if (salt && salt.length >= 16) return salt;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "ANSWER_SALT is missing or shorter than 16 characters. Set it in your env.",
    );
  }
  if (!warned) {
    console.warn(
      "[hashle] ANSWER_SALT not set; using the dev salt. Fine locally, never in production.",
    );
    warned = true;
  }
  return DEV_SALT;
}

/** A random-looking but repeatable integer in [0, max), derived from the salt. */
function seededInt(salt: string, label: string, max: number): number {
  const digest = createHmac("sha256", salt).update(label).digest();
  return digest.readUIntBE(0, 6) % max;
}

const cache = new Map<string, string[]>();

/**
 * The answer list shuffled into a secret order (Fisher-Yates driven by the salt).
 * Each "cycle" is one full pass through the list with a different order, so no word
 * repeats until every word has been used.
 */
function shuffledForCycle(salt: string, cycle: number): string[] {
  const key = `${salt}:${cycle}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const list = [...ANSWERS];
  for (let i = list.length - 1; i > 0; i--) {
    const j = seededInt(salt, `cycle:${cycle}:swap:${i}`, i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  cache.set(key, list);
  return list;
}

/** The secret answer for a puzzle number (day 1 = launch day). */
export function getAnswerForDay(day: number, salt: string = getAnswerSalt()): string {
  if (!Number.isInteger(day) || day < 1) throw new Error(`Invalid day: ${day}`);
  const index = day - 1;
  const cycle = Math.floor(index / ANSWERS.length);
  return shuffledForCycle(salt, cycle)[index % ANSWERS.length];
}
