// @vitest-environment happy-dom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Game } from "@/components/Game";

function rowText(row: number) {
  return within(screen.getByTestId(`row-${row}`))
    .getAllByLabelText(/.*/)
    .map((t) => t.textContent)
    .join("");
}

describe("<Game /> in the browser", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  it("typing on a physical keyboard fills the current row", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.keyboard("cra");
    expect(rowText(0)).toBe("CRA");
    await user.keyboard("{Backspace}");
    expect(rowText(0)).toBe("CR");
  });

  it("tapping the on-screen keyboard works too", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.click(screen.getByRole("button", { name: "C" }));
    await user.click(screen.getByRole("button", { name: "R" }));
    expect(rowText(0)).toBe("CR");
  });

  it("shows 'Not in word list' and keeps the row for an invalid word", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.keyboard("xyzzy{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Not in word list");
    expect(rowText(0)).toBe("XYZZY");
    expect(screen.getByTestId("row-0").className).toContain("row-shake");
  });

  it("shows 'Not enough letters' for a short guess", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.keyboard("blo{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Not enough letters");
  });

  it("colors tiles and keyboard keys after a guess is revealed", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.keyboard("clock{Enter}");
    const tiles = within(screen.getByTestId("row-0")).getAllByLabelText(/.*/);
    expect(tiles.map((t) => t.dataset.state)).toEqual([
      "absent",
      "correct",
      "correct",
      "correct",
      "correct",
    ]);
    // Keyboard updates only after the flip animation finishes.
    expect(screen.getByRole("button", { name: "C" }).dataset.state).toBe("unused");
    await act(() => vi.advanceTimersByTime(2000));
    // CLOCK vs BLOCK: the first C is gray but the second C is green, so the C key is green.
    expect(screen.getByRole("button", { name: /^C,/ }).dataset.state).toBe("correct");
    expect(screen.getByRole("button", { name: /^L,/ }).dataset.state).toBe("correct");
    expect(screen.getByRole("button", { name: "B" }).dataset.state).toBe("unused");
  });

  it("ignores typing while a row is flipping", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.keyboard("crane{Enter}x");
    expect(rowText(1)).toBe("");
  });

  it("winning shows the win message and then the result popup", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK"]} />);
    await user.keyboard("block{Enter}");
    await act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByRole("status")).toHaveTextContent("Genius");
    await act(() => vi.advanceTimersByTime(1500));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("You got it");
    expect(dialog).toHaveTextContent("1/6");
  });

  it("losing reveals the answer, and Practice again starts a new word", async () => {
    const user = setup();
    render(<Game practiceWords={["BLOCK", "CHAIN"]} />);
    for (const w of ["crane", "slate", "pious", "fuzzy", "might", "dwarf"]) {
      await user.keyboard(`${w}{Enter}`);
      await act(() => vi.advanceTimersByTime(1800));
    }
    await act(() => vi.advanceTimersByTime(1500));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("BLOCK");
    await user.click(within(dialog).getByRole("button", { name: "Practice again" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(rowText(0)).toBe("");
  });
});
