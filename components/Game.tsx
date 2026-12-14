"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Board } from "./Board";
import { Keyboard } from "./Keyboard";
import { ResultModal } from "./ResultModal";
import { createGame, gameReducer, type GameAction } from "@/lib/game";
import { getKeyStates } from "@/lib/keyboard";
import { REVEAL_MS, WIN_MESSAGES } from "@/lib/ui";

const ERROR_TEXT = {
  "not-enough-letters": "Not enough letters",
  "not-in-word-list": "Not in word list",
} as const;

/** How long to wait after the last tile flips before opening the result popup. */
const MODAL_DELAY_MS = 1200;

interface GameProps {
  /** PHASE 1 ONLY: the answer lives in the browser. Phase 2 moves it to the server. */
  practiceWords: string[];
}

export function Game({ practiceWords }: GameProps) {
  const [round, setRound] = useState(0);
  const [game, setGame] = useState(() => createGame(practiceWords[0]));
  const [revealedRows, setRevealedRows] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A row is "revealing" from the moment it's submitted until its last tile finishes flipping.
  const revealing = game.results.length > revealedRows;
  const finished = game.status !== "playing" && !revealing;

  const showToast = useCallback((text: string, ms = 1500) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  const handleKey = useCallback(
    (key: string) => {
      if (revealing || game.status !== "playing") return;
      const action: GameAction =
        key === "ENTER"
          ? { type: "submit" }
          : key === "BACKSPACE"
            ? { type: "remove" }
            : { type: "add", letter: key };
      const next = gameReducer(game, action);
      if (next.error && next.errorCount !== game.errorCount) {
        showToast(ERROR_TEXT[next.error]);
      }
      setGame(next);
    },
    [game, revealing, showToast],
  );

  // Physical keyboard. The listener lives on window and is removed on cleanup,
  // so typing works anywhere on the page and never registers twice.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        handleKey("ENTER");
      } else if (e.key === "Backspace") {
        handleKey("BACKSPACE");
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKey(e.key.toUpperCase());
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKey]);

  // After a row finishes flipping: update keyboard colors and announce the result.
  useEffect(() => {
    if (!revealing) return;
    const timer = setTimeout(() => {
      setRevealedRows(game.results.length);
      if (game.status === "won") {
        showToast(WIN_MESSAGES[game.guesses.length - 1] ?? "Nice", 2000);
      } else if (game.status === "lost") {
        showToast(game.answer, 2500);
      }
    }, REVEAL_MS);
    return () => clearTimeout(timer);
  }, [
    revealing,
    game.results.length,
    game.status,
    game.guesses.length,
    game.answer,
    showToast,
  ]);

  // Open the result popup shortly after the game ends.
  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => setShowModal(true), MODAL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [finished]);

  const playAgain = useCallback(() => {
    const nextRound = round + 1;
    setRound(nextRound);
    setGame(createGame(practiceWords[nextRound % practiceWords.length]));
    setRevealedRows(0);
    setShowModal(false);
    setToast(null);
  }, [round, practiceWords]);

  const closeModal = useCallback(() => setShowModal(false), []);

  const keyStates = getKeyStates(
    game.guesses.slice(0, revealedRows),
    game.results.slice(0, revealedRows),
  );

  return (
    <div className="flex h-dvh flex-col">
      <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-white/10">
        <h1 className="text-2xl font-bold tracking-[0.2em]">HASHLE</h1>
        <span className="ml-3 rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-neutral-300 uppercase">
          Practice
        </span>
        {finished && !showModal && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="absolute right-3 rounded bg-tile-correct px-2.5 py-1 text-xs font-bold text-white"
          >
            Result
          </button>
        )}
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden py-3">
        <div
          aria-live="polite"
          role="status"
          className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2"
        >
          {toast && (
            <div className="rounded-md bg-white px-4 py-2.5 text-sm font-bold text-black shadow-lg">
              {toast}
            </div>
          )}
        </div>

        <Board
          guesses={game.guesses}
          results={game.results}
          current={game.current}
          errorCount={game.errorCount}
        />
      </main>

      <div className="shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Keyboard keyStates={keyStates} onKey={handleKey} />
      </div>

      {showModal && game.status !== "playing" && (
        <ResultModal
          status={game.status}
          answer={game.answer}
          guessCount={game.guesses.length}
          onPlayAgain={playAgain}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
