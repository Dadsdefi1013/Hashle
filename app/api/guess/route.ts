import { NextResponse } from "next/server";
import { handleGuess, type GuessRequest } from "@/lib/guess-service";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const limit = rateLimit(`guess:${clientIp(request.headers)}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "rate-limited" },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(limit.retryAfterSec) },
      },
    );
  }

  let body: GuessRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "bad-request" },
      { status: 400, headers: NO_STORE },
    );
  }

  const response = handleGuess(body ?? {});
  const status = response.ok ? 200 : response.status;
  return NextResponse.json(response, { status, headers: NO_STORE });
}
