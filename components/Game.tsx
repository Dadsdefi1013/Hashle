"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Board } from "./Board";
import { Keyboard } from "./Keyboard";
import { ResultModal } from "./ResultModal";
import {
  clearSavedGame,
  gameReducer,
  loadGame,
  saveGame,
  type AcceptedGuess,
  type GameAction,
  type GameError,
  type GameState,
} from "@/lib/game";
import { getKeyStates } from "@/lib/keyboard";
import { REVEAL_MS, WIN_MESSAGES } from "@/lib/ui";

const ERROR_TEXT: Record<GameError, string> = {
  "not-enough-letters": "Not enough letters",
  "not-in-word-list": "Not in word list",
  network: "Network error. Try again.",
  "rate-limited": "Slow down a little, then try again.",
};

/** How long to wait after the last tile flips before opening the result popup. */
const MODAL_DELAY_MS = 1200;

type Today = { day: number; nextAt: number };

/**
 * Asks the server which puzzle is live, then starts the game. Until the server answers,
 * an empty board is shown (the server's clock decides the day, never the browser's).
 */
export function Game() {
  const [today, setToday] = useState<Today | "error" | null>(null);

  const loadToday = useCallback(() => {
    fetch("/api/today", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { day: number; msUntilNext: number }) =>
        setToday({ day: data.day, nextAt: Date.now() + data.msUntilNext }),
      )
      .catch(() => setToday("error"));
  }, []);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  if (today && today !== "error") {
    return <DailyGame key={today.day} day={today.day} nextAt={today.nextAt} />;
  }

  return (
    <Shell day={null}>
      <main className="relative flex flex-1 items-center justify-center overflow-hidden py-3">
        {today === "error" && (
          <div className="absolute top-3 z-10 flex items-center gap-3 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-black shadow-lg">
            Couldn&apos;t load today&apos;s puzzle.
            <button
              type="button"
              className="underline"
              onClick={() => {
                setToday(null);
                loadToday();
              }}
            >
              Retry
            </button>
          </div>
        )}
        <Board guesses={[]} results={[]} current="" errorCount={0} />
      </main>
      <KeyboardArea>
        <Keyboard keyStates={{}} onKey={() => {}} />
      </KeyboardArea>
    </Shell>
  );
}

function DailyGame({ day, nextAt }: Today) {
  const [initial] = useState(() => loadGame(day));
  const [game, setGame] = useState<GameState>(initial);
  // Rows restored from a saved game count as already revealed.
  const [revealedRows, setRevealedRows] = useState(initial.results.length);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A row is "revealing" from the moment it's scored until its last tile finishes flipping.
  const revealing = game.results.length > revealedRows;
  const finished = game.status !== "playing" && !revealing;

  const showToast = useCallback((text: string, ms = 1500) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  const dispatch = useCallback((action: GameAction) => {
    setGame((g) => gameReducer(g, action));
  }, []);

  const sendGuess = useCallback(
    async (state: GameState) => {
      try {
        const res = await fetch("/api/guess", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guess: state.current,
            day: state.day,
            ticket: state.ticket,
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && data.ok) {
          dispatch({ type: "accepted", guess: data as AcceptedGuess });
          return;
        }
        if (data.error === "new-day") {
          showToast("A new Hashle is ready! Loading…", 3000);
          setTimeout(() => window.location.reload(), 1500);
          return;
        }
        if (data.error === "game-over" || data.error === "bad-ticket") {
          // Saved progress doesn't match the server: start today's game over cleanly.
          clearSavedGame();
          showToast("Something went out of sync. Reloading…", 3000);
          setTimeout(() => window.location.reload(), 1500);
          return;
        }
        const error: GameError =
          res.status === 429
            ? "rate-limited"
            : data.error === "not-in-word-list"
              ? "not-in-word-list"
              : "network";
        dispatch({ type: "rejected", error });
        showToast(ERROR_TEXT[error]);
      } catch {
        dispatch({ type: "rejected", error: "network" });
        showToast(ERROR_TEXT.network);
      }
    },
    [dispatch, showToast],
  );

  const handleKey = useCallback(
    (key: string) => {
      if (revealing || game.pending || game.status !== "playing") return;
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
      if (next.pending) void sendGuess(next);
    },
    [game, revealing, showToast, sendGuess],
  );

  // Save progress so a refresh doesn't lose today's game.
  useEffect(() => {
    saveGame(game);
  }, [game]);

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
      } else if (game.status === "lost" && game.answer) {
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

  const closeModal = useCallback(() => setShowModal(false), []);

  const devReset =
    process.env.NODE_ENV !== "production"
      ? () => {
          clearSavedGame();
          window.location.reload();
        }
      : undefined;

  const keyStates = getKeyStates(
    game.guesses.slice(0, revealedRows),
    game.results.slice(0, revealedRows),
  );

  return (
    <Shell
      day={day}
      action={
        finished && !showModal ? (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="absolute right-3 rounded bg-tile-correct px-2.5 py-1 text-xs font-bold text-white"
          >
            Result
          </button>
        ) : null
      }
    >
      <main className="relative flex flex-1 items-center justify-center overflow-hidden py-3">
        <div
          aria-live="polite"
          role="status"
          className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2"
        >
          {toast && (
            <div className="rounded-md bg-white px-4 py-2.5 text-sm font-bold whitespace-nowrap text-black shadow-lg">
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

      <KeyboardArea>
        <Keyboard keyStates={keyStates} onKey={handleKey} />
      </KeyboardArea>

      {showModal && game.status !== "playing" && (
        <ResultModal
          status={game.status}
          day={day}
          answer={game.answer}
          guessCount={game.guesses.length}
          nextAt={nextAt}
          onClose={closeModal}
          onDevReset={devReset}
        />
      )}
    </Shell>
  );
}

function Shell({
  day,
  action,
  children,
}: {
  day: number | null;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col">
      <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-white/10">
        <h1 className="text-2xl font-bold tracking-[0.2em]">HASHLE</h1>
        <span
          className="ml-3 min-w-10 rounded bg-white/10 px-2 py-0.5 text-center text-[11px] font-semibold tracking-wide text-neutral-300"
          data-testid="puzzle-number"
        >
          {day ? `#${day}` : "…"}
        </span>
        {action}
      </header>
      {children}
    </div>
  );
}

function KeyboardArea({ children }: { children: ReactNode }) {
  return (
    <div className="shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}
