import { WORD_LENGTH } from "../constants";
import { ALLOWED_WORDS_PACKED } from "./allowed";

let allowed: Set<string> | null = null;

function getAllowed(): Set<string> {
  if (!allowed) {
    allowed = new Set();
    for (let i = 0; i < ALLOWED_WORDS_PACKED.length; i += WORD_LENGTH) {
      allowed.add(ALLOWED_WORDS_PACKED.slice(i, i + WORD_LENGTH).toUpperCase());
    }
  }
  return allowed;
}

/** True if the word is a real five-letter word players are allowed to guess. */
export function isAllowedWord(word: string): boolean {
  const w = word.toUpperCase();
  return /^[A-Z]{5}$/.test(w) && getAllowed().has(w);
}

export function allowedWordCount(): number {
  return getAllowed().size;
}
