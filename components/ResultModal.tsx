"use client";

import { useEffect, useRef } from "react";
import type { GameStatus } from "@/lib/game";
import { MAX_GUESSES } from "@/lib/constants";

interface ResultModalProps {
  status: Exclude<GameStatus, "playing">;
  answer: string;
  guessCount: number;
  onPlayAgain: () => void;
  onClose: () => void;
}

export function ResultModal({
  status,
  answer,
  guessCount,
  onPlayAgain,
  onClose,
}: ResultModalProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const won = status === "won";

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        className="relative w-full max-w-sm rounded-lg bg-neutral-900 p-6 text-center shadow-xl ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 rounded p-1 text-neutral-400 hover:text-white"
          aria-label="Close"
        >
          ✕
        </button>
        <h2 id="result-title" className="text-2xl font-bold">
          {won ? "You got it! 🎉" : "So close"}
        </h2>
        <p className="mt-3 text-neutral-300">
          {won
            ? `Solved in ${guessCount}/${MAX_GUESSES} guesses.`
            : "Out of guesses. The word was:"}
        </p>
        {!won && <p className="mt-2 text-3xl font-bold tracking-widest">{answer}</p>}
        <p className="mt-4 text-xs text-neutral-500">
          Practice mode: the real daily word arrives in Phase 2.
        </p>
        <button
          ref={buttonRef}
          type="button"
          onClick={onPlayAgain}
          className="mt-5 w-full rounded-full bg-tile-correct px-4 py-3 font-bold text-white hover:brightness-110"
        >
          Practice again
        </button>
      </div>
    </div>
  );
}
