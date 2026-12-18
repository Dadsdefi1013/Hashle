"use client";

import { useEffect, useRef } from "react";
import { Countdown } from "./Countdown";
import type { GameStatus } from "@/lib/game";
import { MAX_GUESSES } from "@/lib/constants";

interface ResultModalProps {
  status: Exclude<GameStatus, "playing">;
  day: number;
  answer: string | null;
  guessCount: number;
  nextAt: number;
  onClose: () => void;
  /** Only passed in development, to replay today's puzzle while testing. */
  onDevReset?: () => void;
}

export function ResultModal({
  status,
  day,
  answer,
  guessCount,
  nextAt,
  onClose,
  onDevReset,
}: ResultModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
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
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 rounded p-1 text-neutral-400 hover:text-white"
          aria-label="Close"
        >
          ✕
        </button>
        <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">
          Hashle #{day}
        </p>
        <h2 id="result-title" className="mt-1 text-2xl font-bold">
          {won ? "You got it! 🎉" : "So close"}
        </h2>
        <p className="mt-3 text-neutral-300">
          {won
            ? `Solved in ${guessCount}/${MAX_GUESSES} guesses.`
            : "Out of guesses. Today's word was:"}
        </p>
        {!won && answer && (
          <p className="mt-2 text-3xl font-bold tracking-widest">{answer}</p>
        )}

        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="text-xs font-semibold tracking-widest text-neutral-400 uppercase">
            Next Hashle in
          </p>
          <div className="mt-1">
            <Countdown nextAt={nextAt} />
          </div>
        </div>

        {onDevReset && (
          <button
            type="button"
            onClick={onDevReset}
            className="mt-5 text-xs text-neutral-500 underline"
          >
            Dev only: reset today&apos;s game
          </button>
        )}
      </div>
    </div>
  );
}
