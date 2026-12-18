// Day math for Hashle. Everything is in UTC so every player in the world
// gets the same puzzle number at the same moment. Never use local time here.

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Fallback launch date if NEXT_PUBLIC_LAUNCH_DATE isn't set. Puzzle #1 = this UTC day. */
export const DEFAULT_LAUNCH_DATE = "2026-12-01";

/** Parses "YYYY-MM-DD" as midnight UTC. Throws on anything else. */
export function parseLaunchDate(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Launch date must look like YYYY-MM-DD, got "${value}"`);
  const [, y, m, d] = match.map(Number);
  const ms = Date.UTC(y, m - 1, d);
  // Reject impossible dates like 2026-02-31 (Date.UTC would roll them over).
  const check = new Date(ms);
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    throw new Error(`Launch date "${value}" is not a real calendar date`);
  }
  return ms;
}

export function getLaunchDateMs(): number {
  return parseLaunchDate(process.env.NEXT_PUBLIC_LAUNCH_DATE || DEFAULT_LAUNCH_DATE);
}

/**
 * Puzzle number for a moment in time. The launch day is #1, the next UTC day is #2, etc.
 * Before launch it stays at #1 so the game can be previewed.
 */
export function getDayNumber(
  nowMs: number,
  launchMs: number = getLaunchDateMs(),
): number {
  const day = Math.floor((nowMs - launchMs) / DAY_MS) + 1;
  return Math.max(1, day);
}

/** Milliseconds until the next 00:00 UTC (when the next puzzle unlocks). */
export function msUntilNextUtcMidnight(nowMs: number): number {
  const startOfToday = Math.floor(nowMs / DAY_MS) * DAY_MS;
  return startOfToday + DAY_MS - nowMs;
}

/** Formats milliseconds as HH:MM:SS for the countdown. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
