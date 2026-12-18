import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDayNumber, msUntilNextUtcMidnight } from "@/lib/day";

// Tells the browser which puzzle is live right now. The server's clock decides,
// never the player's. Contains no answer information.
export async function GET() {
  await connection(); // always run at request time (never cached at build)
  const now = Date.now();
  return NextResponse.json(
    { day: getDayNumber(now), msUntilNext: msUntilNextUtcMidnight(now) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
