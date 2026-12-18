import "server-only";

/**
 * Simple in-memory rate limiter: at most `limit` requests per `windowMs` per key (IP).
 * Good enough to stop casual spamming. On Vercel each server instance keeps its own
 * memory, so a shared store (Supabase/Upstash) replaces this in a later phase.
 */
const hits = new Map<string, number[]>();

export function rateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
  nowMs = Date.now(),
): { allowed: boolean; retryAfterSec: number } {
  const recent = (hits.get(key) ?? []).filter((t) => nowMs - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return {
      allowed: false,
      retryAfterSec: Math.ceil((recent[0] + windowMs - nowMs) / 1000),
    };
  }
  recent.push(nowMs);
  hits.set(key, recent);
  // Keep memory bounded.
  if (hits.size > 10_000) hits.clear();
  return { allowed: true, retryAfterSec: 0 };
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}
