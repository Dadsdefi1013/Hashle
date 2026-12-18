// @vitest-environment happy-dom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Game } from "@/components/Game";
import { getAnswerForDay } from "@/lib/answer";
import { DAY_MS, parseLaunchDate } from "@/lib/day";
import { handleGuess, type GuessResponse } from "@/lib/guess-service";
import { ANSWERS } from "@/lib/words/answers";

// ---- A fake server that runs the REAL server rules (lib/guess-service) in-process ----

const SALT = "ui-test-salt-0123456789";
const LAUNCH = parseLaunchDate("2026-12-01");
// Pick the puzzle day whose answer is BLOCK, so the tests can reason about colors.
const DAY = Array.from({ length: ANSWERS.length }, (_, i) => i + 1).find(
  (d) => getAnswerForDay(d, SALT) === "BLOCK",
)!;
const NOW = LAUNCH + (DAY - 1) * DAY_MS + 12 * 3600_000; // noon UTC on that day

let guessOverride: ((body: unknown) => GuessResponse | "network-down") | null = null;
const guessCalls: unknown[] = [];

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
  if (String(url) === "/api/today") return json({ day: DAY, msUntilNext: 5 * 3600_000 });
  if (String(url) === "/api/guess") {
    const body = JSON.parse(String(init?.body));
    guessCalls.push(body);
    const res = guessOverride
      ? guessOverride(body)
      : handleGuess(body, NOW, SALT, LAUNCH);
    if (res === "network-down") throw new TypeError("Failed to fetch");
    return json(res, res.ok ? 200 : res.status);
  }
  return json({}, 404);
});

// ---- helpers ----

function rowText(row: number) {
  return within(screen.getByTestId(`row-${row}`))
    .getAllByLabelText(/.*/)
    .map((t) => t.textContent)
    .join("");
}

function rowStates(row: number) {
  return within(screen.getByTestId(`row-${row}`))
    .getAllByLabelText(/.*/)
    .map((t) => t.dataset.state);
}

async function renderGame() {
  render(<Game />);
  await screen.findByText(`#${DAY}`);
  // Let React finish its after-render work (like attaching the keyboard listener)
  // before the test starts typing.
  await act(async () => {});
}

describe("<Game /> with the daily puzzle", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.stubGlobal("fetch", fetchMock);
    localStorage.clear();
    guessOverride = null;
    guessCalls.length = 0;
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  it("shows today's puzzle number from the server", async () => {
    await renderGame();
    expect(screen.getByTestId("puzzle-number")).toHaveTextContent(`#${DAY}`);
  });

  it("typing on a physical keyboard fills the current row", async () => {
    const user = setup();
    await renderGame();
    await user.keyboard("cra");
    expect(rowText(0)).toBe("CRA");
    await user.keyboard("{Backspace}");
    expect(rowText(0)).toBe("CR");
  });

  it("tapping the on-screen keyboard works too", async () => {
    const user = setup();
    await renderGame();
    await user.click(screen.getByRole("button", { name: "C" }));
    await user.click(screen.getByRole("button", { name: "R" }));
    expect(rowText(0)).toBe("CR");
  });

  it("rejects an invalid word in the browser without calling the server", async () => {
    const user = setup();
    await renderGame();
    await user.keyboard("xyzzy{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Not in word list");
    expect(rowText(0)).toBe("XYZZY");
    expect(screen.getByTestId("row-0").className).toContain("row-shake");
    expect(guessCalls).toHaveLength(0);
  });

  it("sends only the guess, day and ticket to the server (never an answer)", async () => {
    const user = setup();
    await renderGame();
    await user.keyboard("crane{Enter}");
    await screen.findByLabelText(/^C, /);
    expect(guessCalls[0]).toEqual({ guess: "CRANE", day: DAY, ticket: null });
    await act(() => vi.advanceTimersByTime(2000));
    await user.keyboard("slate{Enter}");
    await act(() => vi.advanceTimersByTime(100));
    expect((guessCalls[1] as { ticket: string }).ticket).toMatch(/\./); // signed ticket sent back
  });

  it("colors tiles from the server's scoring, then the keyboard after the flip", async () => {
    const user = setup();
    await renderGame();
    await user.keyboard("clock{Enter}");
    await screen.findByLabelText(/^K, /);
    expect(rowStates(0)).toEqual(["absent", "correct", "correct", "correct", "correct"]);
    expect(screen.getByRole("button", { name: "C" }).dataset.state).toBe("unused");
    await act(() => vi.advanceTimersByTime(2000));
    // CLOCK vs BLOCK: the second C is green, so the C key is green.
    expect(screen.getByRole("button", { name: /^C,/ }).dataset.state).toBe("correct");
    expect(screen.getByRole("button", { name: "B" }).dataset.state).toBe("unused");
  });

  it("winning shows the win message, then the popup with the countdown", async () => {
    const user = setup();
    await renderGame();
    await user.keyboard("block{Enter}");
    await screen.findByLabelText(/^B, correct/);
    await act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByRole("status")).toHaveTextContent("Genius");
    await act(() => vi.advanceTimersByTime(1500));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("You got it");
    expect(dialog).toHaveTextContent(`Hashle #${DAY}`);
    expect(dialog).toHaveTextContent("Next Hashle in");
    expect(dialog).toHaveTextContent(/0[45]:\d\d:\d\d/);
  });

  it("losing shows the answer the server reveals after guess 6", async () => {
    const user = setup();
    await renderGame();
    const words = ["crane", "slate", "pious", "fuzzy", "might", "dwarf"];
    for (const [row, w] of words.entries()) {
      await user.keyboard(`${w}{Enter}`);
      // Wait for the server's reply to color the row, then for the flip to finish.
      await waitFor(() => expect(rowStates(row)).not.toContain("tbd"));
      await act(() => vi.advanceTimersByTime(1900));
    }
    await act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole("dialog")).toHaveTextContent("BLOCK");
  });

  it("restores today's progress after a refresh", async () => {
    const user = setup();
    await renderGame();
    await user.keyboard("crane{Enter}");
    await screen.findByLabelText(/^C, /);
    await act(() => vi.advanceTimersByTime(2000));
    cleanup(); // "refresh"
    await renderGame();
    expect(rowText(0)).toBe("CRANE");
    expect(rowStates(0)).not.toContain("tbd");
  });

  it("keeps the row and shows an error when the network fails", async () => {
    guessOverride = () => "network-down";
    const user = setup();
    await renderGame();
    await user.keyboard("crane{Enter}");
    expect(await screen.findByText("Network error. Try again.")).toBeInTheDocument();
    expect(rowText(0)).toBe("CRANE");
    expect(rowStates(0)).toEqual(["tbd", "tbd", "tbd", "tbd", "tbd"]);
  });

  it("announces a new puzzle if midnight UTC passed mid-game", async () => {
    guessOverride = () => ({ ok: false, status: 409, error: "new-day", day: DAY + 1 });
    const user = setup();
    await renderGame();
    await user.keyboard("crane{Enter}");
    expect(await screen.findByText(/A new Hashle is ready/)).toBeInTheDocument();
  });
});
