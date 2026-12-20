import { describe, expect, it } from "vitest";
import { OFFICE_KINDS, OFFICE_PAY, OFFICE_PER_DAY, OFFICE_TASKS } from "@/content/office";
import { emptyFarm, parseFarm } from "./farm";
import { answerOffice, makeOfficeDay, officeLeft, repliesOf, withOffice } from "./farm-office";
import { makeQuests } from "./farm-quests";

const DAY = "2026-12-20";

describe("the office's tasks", () => {
  it("are written whole: unique ids, a reply that fits, two that do not with why, a phrase", () => {
    expect(new Set(OFFICE_TASKS.map((x) => x.id)).size).toBe(OFFICE_TASKS.length);
    for (const x of OFFICE_TASKS) {
      expect(x.kind in OFFICE_KINDS).toBe(true);
      for (const line of [x.msg, x.right, x.phrase, ...x.wrong]) {
        expect(line.en.trim().length).toBeGreaterThan(0);
        expect(line.vi.trim().length).toBeGreaterThan(0);
      }
      for (const w of x.wrong) expect(w.why.length).toBeGreaterThan(10);
      expect(new Set([x.right.en, ...x.wrong.map((w) => w.en)]).size).toBe(3);
    }
    // every kind has a good handful
    for (const k of Object.keys(OFFICE_KINDS)) expect(OFFICE_TASKS.filter((x) => x.kind === k).length).toBeGreaterThanOrEqual(5);
  });

  it("gives the same few a day, of different kinds, and another set the next day", () => {
    const f = emptyFarm();
    const a = makeOfficeDay(f, DAY);
    expect(a.picks).toHaveLength(OFFICE_PER_DAY);
    expect(makeOfficeDay(f, DAY)).toEqual(a);
    const kinds = a.picks.map((id) => OFFICE_TASKS.find((x) => x.id === id)!.kind);
    expect(new Set(kinds).size).toBe(OFFICE_PER_DAY);
    expect(makeOfficeDay(f, "2026-12-21").picks).not.toEqual(a.picks);
  });

  it("brings the ones never answered right first", () => {
    const known = OFFICE_TASKS.slice(0, OFFICE_TASKS.length - 6).map((x) => x.id);
    const f = { ...emptyFarm(), officeKnown: known };
    const picks = makeOfficeDay(f, DAY).picks;
    expect(picks.every((id) => !known.includes(id))).toBe(true);
  });

  it("orders the replies the same all day, one of them right", () => {
    const task = OFFICE_TASKS[0];
    const r = repliesOf(task, DAY);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(r.find((x) => x.ok)!.en).toBe(task.right.en);
    expect(repliesOf(task, DAY)).toEqual(r);
  });

  it("pays more for a reply right the first time, once a task, and counts down what is left", () => {
    const f = withOffice(emptyFarm(), DAY);
    const [a, b] = f.office!.picks;
    expect(officeLeft(f, DAY)).toBe(OFFICE_PER_DAY);
    const one = answerOffice(f, DAY, a, true)!;
    expect(one.coins).toBe(OFFICE_PAY.first.coins);
    expect(one.farm.xp).toBe(OFFICE_PAY.first.xp);
    expect(one.farm.officeKnown).toContain(a);
    expect(answerOffice(one.farm, DAY, a, true)).toBeNull();
    const two = answerOffice(one.farm, DAY, b, false)!;
    expect(two.coins).toBe(OFFICE_PAY.later.coins);
    expect(officeLeft(two.farm, DAY)).toBe(OFFICE_PER_DAY - 2);
    // not one of today's
    const other = OFFICE_TASKS.find((x) => !f.office!.picks.includes(x.id))!;
    expect(answerOffice(f, DAY, other.id, true)).toBeNull();
  });

  it("is saved and read back, dropping what is not valid", () => {
    const f = answerOffice(withOffice(emptyFarm(), DAY), DAY, makeOfficeDay(emptyFarm(), DAY).picks[0], true)!.farm;
    const back = parseFarm(JSON.stringify(f));
    expect(back.office).toEqual(f.office);
    expect(back.officeKnown).toEqual(f.officeKnown);
    const bad = parseFarm(JSON.stringify({ ...f, office: { day: DAY, picks: ["nope", f.office!.picks[1]], done: { nope: "first", [f.office!.picks[1]]: "weird" } }, officeKnown: ["nope"] }));
    expect(bad.office).toEqual({ day: DAY, picks: [f.office!.picks[1]], done: {} });
    expect(bad.officeKnown).toEqual([]);
  });

  it("can be one of the day's English tasks", () => {
    const days = Array.from({ length: 40 }, (_, k) => `2027-01-${String((k % 28) + 1).padStart(2, "0")}-${k}`);
    expect(days.some((d) => makeQuests(emptyFarm(), d).list.some((q) => q.kind === "office"))).toBe(true);
  });
});
