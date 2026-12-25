import { afterEach, describe, expect, it, vi } from "vitest";
import { watchDay } from "./use-today";

describe("a page left open", () => {
  afterEach(() => vi.useRealTimers());

  it("hears of the new day at midnight, and of the one after", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 25, 23, 58) });
    const days: number[] = [];
    const stop = watchDay(() => days.push(new Date().getDate()), new EventTarget());
    vi.advanceTimersByTime(60_000);
    expect(days).toEqual([]);
    vi.advanceTimersByTime(25 * 3600_000);
    expect(days).toEqual([26, 27]);
    stop();
    vi.advanceTimersByTime(48 * 3600_000);
    expect(days).toEqual([26, 27]);
  });

  it("looks at the calendar when it is shown again: a phone stops the clocks of a page it has put away", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 25, 21) });
    const page = new EventTarget();
    let looked = 0;
    const stop = watchDay(() => looked++, page);
    vi.setSystemTime(new Date(2026, 11, 28, 8));
    page.dispatchEvent(new Event("visibilitychange"));
    expect(looked).toBe(1);
    stop();
    page.dispatchEvent(new Event("visibilitychange"));
    expect(looked).toBe(1);
  });
});
