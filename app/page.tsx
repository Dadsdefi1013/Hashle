import { GAME_NAME, MAX_GUESSES, WORD_LENGTH } from "@/lib/constants";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12 text-center">
      <h1 className="text-5xl font-bold tracking-widest">{GAME_NAME.toUpperCase()}</h1>
      <p className="max-w-xs text-neutral-400">
        A daily {WORD_LENGTH}-letter crypto word game. {MAX_GUESSES} guesses. One word a
        day.
      </p>
      <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
        {"HASHL".split("").map((letter, i) => (
          <div
            key={i}
            className={`flex h-14 w-14 items-center justify-center rounded text-2xl font-bold text-white ${
              i === 0 ? "bg-green-600" : i === 2 ? "bg-yellow-500" : "bg-neutral-700"
            }`}
          >
            {letter}
          </div>
        ))}
      </div>
      <p className="text-sm text-neutral-500">Game board coming in Phase 1.</p>
    </main>
  );
}
