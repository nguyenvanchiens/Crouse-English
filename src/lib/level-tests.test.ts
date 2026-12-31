import { describe, expect, it } from "vitest";
import type { Level } from "@/content/types";
import { retestDue, sinceText, testDay, wayText } from "./level-tests";
import { applyPlacement, emptyState, parseState, savedState, type ProgressState } from "./progress-core";

const at = (day: string) => new Date(`${day}T09:00:00`);
const take = (s: ProgressState, startLevel: Level, day: string) => applyPlacement(s, startLevel, startLevel, 40, at(day));
const three = take(take(take(emptyState(), "A1", "2027-01-03"), "A1", "2027-02-10"), "B1", "2027-09-01");

describe("the level tests one after the other", () => {
  it("are all kept, and the last is the one the path goes by", () => {
    expect(three.levelTests.map((t) => t.startLevel)).toEqual(["A1", "A1", "B1"]);
    expect(three.placement).toEqual(three.levelTests[2]);
    const back = parseState(JSON.stringify(savedState(three)));
    expect(back.levelTests).toEqual(three.levelTests);
  });
  it("begin with the one that was kept before they all were", () => {
    const saved = { ...savedState(three), levelTests: undefined };
    expect(parseState(JSON.stringify(saved)).levelTests).toEqual([three.placement]);
    expect(parseState(JSON.stringify({ ...savedState(emptyState()), levelTests: [{ level: "Z9" }, null, 3] })).levelTests).toEqual([]);
  });
  it("say whether the learner has moved up", () => {
    const [first, second, last] = three.levelTests;
    expect(sinceText(second, last)).toBe("Lần kiểm tra ngày 10/2/2027 bạn ở cấp A1, nay là B1: bạn đã lên 2 cấp.");
    expect(sinceText(first, second)).toContain("vẫn vậy");
    expect(sinceText(last, first)).toContain("lệch một cấp");
    expect(testDay(first)).toBe("3/1/2027");
    expect(wayText(three.levelTests)).toBe("Từ A1 lên B1 sau 241 ngày");
    expect(wayText(three.levelTests.slice(0, 1))).toBeNull();
    expect(wayText(three.levelTests.slice(0, 2))).toBe("Đang ở cấp A1");
  });
  it("ask for a new one after a month, never sooner", () => {
    expect(retestDue(emptyState(), "2027-10-01")).toBeNull();
    expect(retestDue(three, "2027-09-30")).toBeNull();
    expect(retestDue(three, "2027-10-01")).toBe(30);
  });
});
