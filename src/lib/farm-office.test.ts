import { describe, expect, it } from "vitest";
import { MEETING, OFFICE_KINDS, OFFICE_PAY, OFFICE_PER_DAY, OFFICE_TASKS } from "@/content/office";
import { emptyFarm, parseFarm } from "./farm";
import { answerListen, answerOffice, answerSpeak, answerStand, listenItems, makeOfficeDay, meetingLeft, officeLeft, repliesOf, sayStand, speakItems, standChoices, standLeft, standQuestion, standupOf, withOffice } from "./farm-office";
import { STAND_PARTS, STAND_PAY, STANDUPS } from "@/content/standup";
import { matchSpeech } from "./scoring";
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
    expect(bad.office).toEqual({ day: DAY, picks: [f.office!.picks[1]], done: {}, heard: {}, spoke: [], stand: {}, standSaid: [] });
    expect(bad.officeKnown).toEqual([]);
  });

  it("can be one of the day's English tasks", () => {
    const days = Array.from({ length: 40 }, (_, k) => `2027-01-${String((k % 28) + 1).padStart(2, "0")}-${k}`);
    expect(days.some((d) => makeQuests(emptyFarm(), d).list.some((q) => q.kind === "office"))).toBe(true);
  });
});

describe("the meeting room", () => {
  it("gives lines to hear with one real word hidden, four distinct words to pick, the answer among them", () => {
    for (const day of [DAY, "2026-12-21", "2027-03-02"]) {
      const items = listenItems(day);
      expect(items).toHaveLength(MEETING.listen);
      expect(listenItems(day)).toEqual(items);
      for (const x of items) {
        expect(x.answer.length).toBeGreaterThanOrEqual(4);
        expect(x.words[x.blank].toLowerCase()).toContain(x.answer);
        expect(x.options).toHaveLength(4);
        expect(new Set(x.options).size).toBe(4);
        expect(x.options).toContain(x.answer);
      }
    }
  });

  it("gives short replies to say", () => {
    const items = speakItems(DAY);
    expect(items).toHaveLength(MEETING.speak);
    for (const x of items) expect(x.line.en.split(/\s+/).length).toBeLessThanOrEqual(12);
  });

  it("pays once for each line heard (more the first time) and each reply said (less when not heard by the browser)", () => {
    const f = withOffice(emptyFarm(), DAY);
    const [a, b] = listenItems(DAY);
    const one = answerListen(f, DAY, a.key, true)!;
    expect(one.coins).toBe(MEETING.pay.listenFirst.coins);
    expect(answerListen(one.farm, DAY, a.key, true)).toBeNull();
    expect(answerListen(one.farm, DAY, b.key, false)!.coins).toBe(MEETING.pay.listenLater.coins);
    expect(answerListen(f, DAY, "nope:msg", true)).toBeNull();
    const [s] = speakItems(DAY);
    const said = answerSpeak(one.farm, DAY, s.key, false)!;
    expect(said.coins).toBe(MEETING.pay.speak.coins);
    expect(answerSpeak(said.farm, DAY, s.key, false)).toBeNull();
    expect(answerSpeak(one.farm, DAY, s.key, true)!.coins).toBe(MEETING.pay.speakSelf.coins);
    expect(meetingLeft(said.farm, DAY)).toBe(MEETING.listen + MEETING.speak - 2);
    // kept when saved
    const back = parseFarm(JSON.stringify(said.farm));
    expect(back.office?.heard).toEqual({ [a.key]: "first" });
    expect(back.office?.spoke).toEqual([s.key]);
  });

  it("reads an office day saved before the meeting room as having done nothing there", () => {
    const old = { ...emptyFarm(), office: { day: DAY, picks: [], done: {} } };
    expect(parseFarm(JSON.stringify(old)).office).toEqual({ day: DAY, picks: [], done: {}, heard: {}, spoke: [], stand: {}, standSaid: [] });
  });
});

describe("the daily stand-up", () => {
  it("is written whole: three short lines to say, two wrong ones with why, a reply", () => {
    expect(new Set(STANDUPS.map((x) => x.id)).size).toBe(STANDUPS.length);
    for (const s of STANDUPS) {
      for (const p of STAND_PARTS) {
        const l = s[p];
        expect(l.right.en.split(/\s+/).length).toBeLessThanOrEqual(12);
        expect(l.right.vi.trim().length).toBeGreaterThan(0);
        for (const w of l.wrong) expect(w.why.length).toBeGreaterThan(10);
        expect(new Set([l.right.en, ...l.wrong.map((w) => w.en)]).size).toBe(3);
        // a right line said word for word is heard whole
        expect(matchSpeech(l.right.en, l.right.en).percent).toBe(100);
      }
      expect(s.reply.en.length).toBeGreaterThan(0);
    }
  });

  it("comes round in turn, a different one each day, the same all day", () => {
    const days = Array.from({ length: STANDUPS.length }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
    expect(new Set(days.map((d) => standupOf(d).id)).size).toBe(STANDUPS.length);
    expect(standupOf(DAY).id).toBe(standupOf(DAY).id);
    expect(standQuestion(DAY, "y").en).toBe(standQuestion(DAY, "y").en);
    const c = standChoices(DAY, "t");
    expect(c.filter((x) => x.ok)).toHaveLength(1);
    expect(c.map((x) => x.en)).toEqual(standChoices(DAY, "t").map((x) => x.en));
  });

  it("pays a part once, then its line said once, and counts what is left", () => {
    const f = withOffice(emptyFarm(), DAY);
    expect(standLeft(f, DAY)).toBe(3);
    expect(sayStand(f, DAY, "y", false)).toBeNull(); // not answered yet
    const one = answerStand(f, DAY, "y", true)!;
    expect(one.coins).toBe(STAND_PAY.pickFirst.coins);
    expect(one.farm.xp).toBe(STAND_PAY.pickFirst.xp);
    expect(answerStand(one.farm, DAY, "y", true)).toBeNull();
    expect(answerStand(one.farm, DAY, "t", false)!.coins).toBe(STAND_PAY.pickLater.coins);
    expect(standLeft(one.farm, DAY)).toBe(2);
    const said = sayStand(one.farm, DAY, "y", false)!;
    expect(said.coins).toBe(STAND_PAY.say.coins);
    expect(sayStand(said.farm, DAY, "y", false)).toBeNull();
    expect(sayStand(one.farm, DAY, "y", true)!.coins).toBe(STAND_PAY.saySelf.coins);
    // kept through a save, and a new day starts again
    const back = parseFarm(JSON.stringify(said.farm));
    expect(back.office!.stand).toEqual({ y: "first" });
    expect(back.office!.standSaid).toEqual(["y"]);
    expect(standLeft(said.farm, "2026-12-21")).toBe(3);
  });
});
