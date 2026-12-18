import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  formatCountdown,
  getDayNumber,
  msUntilNextUtcMidnight,
  parseLaunchDate,
} from "@/lib/day";

const LAUNCH = parseLaunchDate("2026-12-01");
const at = (iso: string) => Date.parse(iso);

describe("getDayNumber (UTC)", () => {
  it("launch day is puzzle #1", () => {
    expect(getDayNumber(at("2026-12-01T00:00:00Z"), LAUNCH)).toBe(1);
  });

  it("is correct right before and right after UTC midnight", () => {
    expect(getDayNumber(at("2026-12-01T23:59:59.999Z"), LAUNCH)).toBe(1);
    expect(getDayNumber(at("2026-12-02T00:00:00.000Z"), LAUNCH)).toBe(2);
  });

  it("uses UTC, not local time (7pm Dec 1 in New York is already Dec 2 in UTC)", () => {
    expect(process.env.TZ).toBe("America/New_York");
    expect(getDayNumber(at("2026-12-01T19:30:00-05:00"), LAUNCH)).toBe(2);
    expect(getDayNumber(at("2026-12-01T18:59:59-05:00"), LAUNCH)).toBe(1);
  });

  it("counts many days ahead correctly", () => {
    expect(getDayNumber(at("2027-12-01T12:00:00Z"), LAUNCH)).toBe(366);
  });

  it("stays at #1 before launch", () => {
    expect(getDayNumber(at("2026-11-15T12:00:00Z"), LAUNCH)).toBe(1);
  });
});

describe("msUntilNextUtcMidnight", () => {
  it("is 1 second at 23:59:59 UTC", () => {
    expect(msUntilNextUtcMidnight(at("2026-12-01T23:59:59Z"))).toBe(1000);
  });

  it("is a full day exactly at midnight", () => {
    expect(msUntilNextUtcMidnight(at("2026-12-02T00:00:00Z"))).toBe(DAY_MS);
  });
});

describe("parseLaunchDate", () => {
  it("rejects bad formats and impossible dates", () => {
    expect(() => parseLaunchDate("12/01/2026")).toThrow();
    expect(() => parseLaunchDate("2026-02-31")).toThrow();
  });
});

describe("formatCountdown", () => {
  it("formats as HH:MM:SS", () => {
    expect(formatCountdown(5 * 3600_000 + 7 * 60_000 + 9_000)).toBe("05:07:09");
    expect(formatCountdown(0)).toBe("00:00:00");
    expect(formatCountdown(-500)).toBe("00:00:00");
  });
});
