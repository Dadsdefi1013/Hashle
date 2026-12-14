import type { CSSProperties } from "react";
import { MAX_GUESSES, WORD_LENGTH } from "@/lib/constants";
import type { LetterState } from "@/lib/score";
import { FLIP_STAGGER_MS, STATE_COLOR_VAR, STATE_LABEL } from "@/lib/ui";

interface BoardProps {
  guesses: string[];
  results: LetterState[][];
  current: string;
  /** Bumps on each rejected guess; used to replay the shake. */
  errorCount: number;
}

export function Board({ guesses, results, current, errorCount }: BoardProps) {
  const rows = Array.from({ length: MAX_GUESSES }, (_, row) => row);
  const currentRow = guesses.length;

  return (
    <div
      className="grid grid-rows-6 gap-1.5"
      style={{ width: "min(330px, 88vw, calc((100dvh - 300px) * 0.82))" }}
      aria-label="Game board"
      role="group"
    >
      {rows.map((row) => {
        const isSubmitted = row < guesses.length;
        const isCurrent = row === currentRow;
        const word = isSubmitted ? guesses[row] : isCurrent ? current : "";
        const shake = isCurrent && errorCount > 0;

        return (
          <div
            // Changing the key re-mounts the row, which restarts the shake animation.
            key={shake ? `row-${row}-shake-${errorCount}` : `row-${row}`}
            className={`grid grid-cols-5 gap-1.5 ${shake ? "row-shake" : ""}`}
            data-testid={`row-${row}`}
          >
            {Array.from({ length: WORD_LENGTH }, (_, col) => (
              <Tile
                key={col}
                letter={word[col] ?? ""}
                state={isSubmitted ? results[row][col] : undefined}
                index={col}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function Tile({
  letter,
  state,
  index,
}: {
  letter: string;
  state?: LetterState;
  index: number;
}) {
  const base =
    "flex aspect-square w-full select-none items-center justify-center border-2 text-[clamp(1.25rem,7vw,2rem)] font-bold uppercase";

  if (state) {
    const style = {
      "--tile-final": STATE_COLOR_VAR[state],
      animationDelay: `${index * FLIP_STAGGER_MS}ms`,
    } as CSSProperties;
    return (
      <div
        className={`${base} tile-flip text-white`}
        style={style}
        aria-label={`${letter}, ${STATE_LABEL[state]}`}
        data-state={state}
      >
        {letter}
      </div>
    );
  }

  return (
    <div
      className={`${base} ${letter ? "tile-pop border-tile-border-filled" : "border-tile-border"}`}
      aria-label={letter || "empty"}
      data-state={letter ? "tbd" : "empty"}
    >
      {letter}
    </div>
  );
}
