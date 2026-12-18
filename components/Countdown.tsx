"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/day";

interface CountdownProps {
  /** The moment (Date.now() in this browser) when the next puzzle unlocks. */
  nextAt: number;
}

/**
 * Counts down to the next puzzle. `nextAt` comes from the server's clock
 * (server time left + this browser's clock when it asked), so a wrong phone clock
 * doesn't break it.
 */
export function Countdown({ nextAt }: CountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = nextAt - now;

  if (left <= 0) {
    return (
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="font-bold text-tile-correct underline"
      >
        A new Hashle is ready. Play now
      </button>
    );
  }

  return (
    <span className="font-mono text-2xl font-bold tabular-nums" aria-live="off">
      {formatCountdown(left)}
    </span>
  );
}
