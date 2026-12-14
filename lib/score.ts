export type LetterState = "correct" | "present" | "absent";

/**
 * Scores a guess against the answer using standard Wordle rules.
 *
 * Pass 1 marks exact matches (green) and counts the answer letters left over.
 * Pass 2 marks a letter yellow only while unmatched copies of it remain,
 * so repeated letters are never over-counted.
 */
export function scoreGuess(guess: string, answer: string): LetterState[] {
  const g = guess.toUpperCase();
  const a = answer.toUpperCase();
  if (g.length !== a.length) {
    throw new Error(
      `Guess and answer must be the same length (${g.length} vs ${a.length})`,
    );
  }

  const result: LetterState[] = new Array(g.length).fill("absent");
  const remaining = new Map<string, number>();

  // Pass 1: greens.
  for (let i = 0; i < g.length; i++) {
    if (g[i] === a[i]) {
      result[i] = "correct";
    } else {
      remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1);
    }
  }

  // Pass 2: yellows, limited by how many unmatched copies are left.
  for (let i = 0; i < g.length; i++) {
    if (result[i] === "correct") continue;
    const left = remaining.get(g[i]) ?? 0;
    if (left > 0) {
      result[i] = "present";
      remaining.set(g[i], left - 1);
    }
  }

  return result;
}
