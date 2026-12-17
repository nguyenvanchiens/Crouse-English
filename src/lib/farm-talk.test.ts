import { describe, expect, it } from "vitest";
import { ORDER_TEMPLATES, TALK_XP } from "@/content/farm";
import { GREETINGS, NOTEBOOK, NPC_CONFUSED, NPC_THANKS, NPC_WAIT, REPLY_GIVE, REPLY_LATER, REPLY_WRONG, notebookWord } from "@/content/farm-talk";
import { askToWait, addTalkXp, emptyFarm, learnWords, ownedWords, parseFarm, type FarmState } from "./farm";
import { makeEarnRound } from "./farm-earn";
import { POINTS } from "./points";
import { applyGameRoundPaid, emptyState } from "./progress-core";
import { NIGHT, darkness, phaseAt, rainWater, skyWord, weatherAt } from "./farm-sky";
import { plant } from "./farm";

const withOrder = (f: FarmState): FarmState => ({
  ...f,
  slots: [{ order: { id: "o1", template: 0, lines: [{ item: "egg", qty: 2 }], coins: 20, xp: 7 }, arrivesAt: 0 }, ...f.slots.slice(1)],
});

describe("farm notebook", () => {
  it("has unique ids, each with an English word, a meaning and an emoji", () => {
    const ids = NOTEBOOK.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const w of NOTEBOOK) expect(w.en && w.vi && w.emoji).toBeTruthy();
    expect(notebookWord("item:wheat")).toMatchObject({ en: "wheat" });
    expect(notebookWord("item:egg")).toMatchObject({ en: "egg", vi: "trứng" });
  });

  it("learns what the farm shows, once, and remembers when", () => {
    const base = emptyFarm();
    const f = { ...base, barn: { wheat: 2, egg: 0 }, decor: ["tree"], pens: base.pens.map((p, i) => (i === 0 ? { animal: "chicken", readyAt: null } : p)) };
    expect(ownedWords(f).sort()).toEqual(["animal:chicken", "decor:tree", "item:wheat"]);
    const a = learnWords(f, [...ownedWords(f), "place:barn", "nope:x"], 1000);
    expect(a.added.sort()).toEqual(["animal:chicken", "decor:tree", "item:wheat", "place:barn"]);
    expect(a.farm.words["place:barn"]).toBe(1000);
    const b = learnWords(a.farm, ["place:barn"], 2000);
    expect(b.added).toEqual([]);
    expect(b.farm).toBe(a.farm);
  });

  it("keeps known words and drops unknown ones when read back", () => {
    const f = { ...emptyFarm(), words: { "item:wheat": 5, "bogus:1": 6 } };
    expect(parseFarm(JSON.stringify(f)).words).toEqual({ "item:wheat": 5 });
    expect(parseFarm(JSON.stringify({ ...emptyFarm(), words: undefined })).words).toEqual({});
  });
});

describe("talking to customers", () => {
  it("pays XP for asking to wait once per order, and remembers it", () => {
    const f = withOrder(emptyFarm());
    const a = askToWait(f, 0);
    expect(a.xp).toBe(TALK_XP.later);
    expect(a.farm.xp).toBe(f.xp + TALK_XP.later);
    expect(askToWait(a.farm, 0).xp).toBe(0);
    expect(parseFarm(JSON.stringify(a.farm)).slots[0].order?.chat).toBe(true);
    expect(askToWait(emptyFarm(), 0).xp).toBe(0); // no order, no XP
    expect(addTalkXp(f).xp).toBe(f.xp + TALK_XP.give);
  });

  it("has enough lines for three different replies, and says why a wrong one is wrong", () => {
    expect(GREETINGS.length && NPC_THANKS.length && NPC_WAIT.length && NPC_CONFUSED.length).toBeTruthy();
    expect(REPLY_GIVE.length).toBeGreaterThanOrEqual(2);
    expect(REPLY_LATER.length).toBeGreaterThanOrEqual(2);
    for (const w of REPLY_WRONG) expect(w.why.length).toBeGreaterThan(10);
    const all = [...REPLY_GIVE, ...REPLY_LATER, ...REPLY_WRONG].map((l) => l.en);
    expect(new Set(all).size).toBe(all.length);
    for (const t of ORDER_TEMPLATES) expect(t.en).toContain("{items}");
  });
});

describe("farm sky", () => {
  const at = (h: number, m = 0) => new Date(2026, 5, 1, h, m);

  it("names the part of the day", () => {
    expect(phaseAt(at(6))).toBe("morning");
    expect(phaseAt(at(14))).toBe("afternoon");
    expect(phaseAt(at(18))).toBe("evening");
    expect(phaseAt(at(23))).toBe("night");
    expect(phaseAt(at(3))).toBe("night");
  });

  it("darkens through the evening and lightens at dawn", () => {
    expect(darkness(at(12))).toBe(0);
    expect(darkness(at(18, 30))).toBeGreaterThan(0);
    expect(darkness(at(18, 30))).toBeLessThan(NIGHT);
    expect(darkness(at(22))).toBe(NIGHT);
    expect(darkness(at(5, 45))).toBeGreaterThan(0);
    expect(darkness(at(7))).toBe(0);
  });

  it("keeps the weather for three hours, and has every kind over a month", () => {
    const base = at(0).getTime();
    expect(weatherAt(base + 10 * 60_000)).toBe(weatherAt(base + 170 * 60_000));
    const seen = new Set<string>();
    for (let k = 0; k < 30 * 8; k++) seen.add(weatherAt(base + k * 3 * 3_600_000 + 60_000));
    expect([...seen].sort()).toEqual(["cloudy", "foggy", "rainy", "sunny"]);
  });

  it("calls a sunny night clear, and every sky word is in the notebook", () => {
    expect(skyWord("sunny", "night")).toBe("clear");
    expect(skyWord("sunny", "morning")).toBe("sunny");
    for (const w of ["sunny", "cloudy", "rainy", "foggy", "clear"]) expect(notebookWord(`sky:${w}`)).toBeTruthy();
  });

  it("lets the rain water what grows, and only that", () => {
    let f = emptyFarm();
    f = plant(f, 0, "wheat", 0);
    f = plant(f, 1, "carrot", 0);
    const r = rainWater(f, 1000);
    expect(r.watered).toEqual([0, 1]);
    expect(r.farm.plots[0].watered).toBe(true);
    expect(r.farm.plots[2].crop).toBeNull();
    expect(rainWater(r.farm, 2000).watered).toEqual([]);
  });
});

describe("earning points quickly at the farm", () => {
  it("asks different words, each with its own meaning among four different ones", () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const pool = Array.from({ length: 20 }, (_, i) => ({ w: `word${i}`, m: `nghĩa ${i}` }));
    const round = makeEarnRound(pool, 5, rng);
    expect(round).toHaveLength(5);
    expect(new Set(round.map((q) => q.word)).size).toBe(5);
    for (const q of round) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.meaning);
      expect(pool.find((p) => p.w === q.word)?.m).toBe(q.meaning);
    }
    expect(makeEarnRound(pool.slice(0, 3), 5, rng)).toEqual([]); // too few meanings to ask
  });

  it("pays a right answer as game points, counts as study, and stops at the daily cap", () => {
    const now = new Date(2026, 11, 17, 10);
    let st = emptyState();
    const a = applyGameRoundPaid(st, 2, now);
    expect(a.paid).toBe(2);
    expect(a.state.points.gameToday.n).toBe(2);
    expect(a.state.points.earned).toBeGreaterThanOrEqual(st.points.earned + 2); // a study day may pay its own points too
    st = { ...a.state, points: { ...a.state.points, gameToday: { day: a.state.points.gameToday.day, n: POINTS.gameDailyCap - 1 } } };
    expect(applyGameRoundPaid(st, 2, now).paid).toBe(1);
    const full = applyGameRoundPaid(st, 2, now).state;
    expect(applyGameRoundPaid(full, 2, now).paid).toBe(0);
  });
});
