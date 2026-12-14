import type { MouseEvent } from "react";
import type { KeyStates } from "@/lib/keyboard";

const ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACKSPACE"],
];

const STATE_CLASS = {
  correct: "bg-tile-correct",
  present: "bg-tile-present",
  absent: "bg-tile-absent",
} as const;

interface KeyboardProps {
  keyStates: KeyStates;
  onKey: (key: string) => void;
}

export function Keyboard({ keyStates, onKey }: KeyboardProps) {
  function handleClick(e: MouseEvent<HTMLButtonElement>, key: string) {
    // Drop focus so a later physical Enter press doesn't "click" this button again.
    e.currentTarget.blur();
    onKey(key);
  }

  return (
    <div
      className="mx-auto flex w-full max-w-[500px] flex-col gap-2 px-1.5"
      aria-label="Keyboard"
    >
      {ROWS.map((row, i) => (
        <div key={i} className="flex gap-1.5">
          {i === 1 && <div className="flex-[0.5]" />}
          {row.map((key) => {
            const wide = key === "ENTER" || key === "BACKSPACE";
            const state = keyStates[key];
            return (
              <button
                key={key}
                type="button"
                onClick={(e) => handleClick(e, key)}
                className={`flex h-14 items-center justify-center rounded font-bold text-white uppercase transition-colors active:opacity-70 ${
                  wide ? "flex-[1.5] text-xs" : "flex-1 text-sm"
                } ${state ? STATE_CLASS[state] : "bg-key"}`}
                aria-label={
                  key === "BACKSPACE"
                    ? "Backspace"
                    : key === "ENTER"
                      ? "Enter"
                      : state
                        ? `${key}, ${state}`
                        : key
                }
                data-state={state ?? "unused"}
              >
                {key === "BACKSPACE" ? <BackspaceIcon /> : key}
              </button>
            );
          })}
          {i === 1 && <div className="flex-[0.5]" />}
        </div>
      ))}
    </div>
  );
}

function BackspaceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="currentColor"
    >
      <path d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z" />
    </svg>
  );
}
