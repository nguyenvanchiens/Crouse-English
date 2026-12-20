import { describe, expect, it } from "vitest";
import { emptyFarm, parseFarm, plant, type FarmState } from "./farm";
import { milestones } from "./farm-log";
import { WEEDS, dueWeeds, missWord, nextWeedAt, pullWeed } from "./farm-weeds";
import { DEBRIS_SPOTS, FARM_H, FARM_W, FX, FY, liveDebris, weedSpots, worldObjects } from "./farm-world";

const H = 3600_000;
const D = 24 * H;
const T = Date.UTC(2026, 11, 20, 8);

describe("word weeds", () => {
  it("come up a few hours after a word is got wrong, not before", () => {
    const f = missWord(emptyFarm(), "  Deadline ", T);
    expect(f.weeds.cards.deadline).toEqual({ box: 0, due: T + WEEDS.wait[0] });
    expect(dueWeeds(f, T + H)).toEqual([]);
    expect(nextWeedAt(f, T + H)).toBe(T + WEEDS.wait[0]);
    expect(dueWeeds(f, T + WEEDS.wait[0])).toEqual(["deadline"]);
    expect(missWord(f, "   ", T)).toBe(f);
  });

  it("come back after longer each time they are pulled, until the word is known for good", () => {
    let f = missWord(emptyFarm(), "budget", T);
    let now = T + WEEDS.wait[0];
    const xp = f.xp;
    for (let box = 1; box < WEEDS.wait.length; box++) {
      const r = pullWeed(f, "budget", true, now);
      expect(r.known).toBe(false);
      f = r.farm;
      expect(f.weeds.cards.budget).toEqual({ box, due: now + WEEDS.wait[box] });
      expect(dueWeeds(f, now)).toEqual([]);
      // not yet due: nothing to pull
      expect(pullWeed(f, "budget", true, now + 1).farm).toBe(f);
      now += WEEDS.wait[box];
    }
    const last = pullWeed(f, "budget", true, now);
    expect(last.known).toBe(true);
    expect(last.farm.weeds.cards.budget).toBeUndefined();
    expect(last.farm.weeds).toMatchObject({ pulled: WEEDS.wait.length, known: 1 });
    expect(last.farm.xp).toBe(xp + WEEDS.wait.length * WEEDS.xp);
  });

  it("start over when forgotten, with nothing else lost", () => {
    let f = missWord(emptyFarm(), "meeting", T);
    f = pullWeed(f, "meeting", true, T + WEEDS.wait[0]).farm;
    const now = T + WEEDS.wait[0] + WEEDS.wait[1];
    const r = pullWeed(f, "meeting", false, now);
    expect(r.farm.weeds.cards.meeting).toEqual({ box: 0, due: now + WEEDS.wait[0] });
    expect(r.farm.xp).toBe(f.xp);
    expect(r.farm.weeds.pulled).toBe(f.weeds.pulled);
    // got wrong again elsewhere: the same, back in a few hours
    expect(missWord(f, "meeting", now).weeds.cards.meeting).toEqual({ box: 0, due: now + WEEDS.wait[0] });
  });

  it("stand a few at a time, the longest waiting first", () => {
    let f = emptyFarm();
    for (let i = 0; i < 10; i++) f = missWord(f, `word${i}`, T + i * 1000);
    const due = dueWeeds(f, T + D);
    expect(due).toHaveLength(WEEDS.show);
    expect(due[0]).toBe("word0");
  });

  it("keep only so many words waiting, the furthest off dropped first", () => {
    let f = emptyFarm();
    f = { ...f, weeds: { ...f.weeds, cards: { far: { box: 4, due: T + 99 * D } } } };
    for (let i = 0; i < WEEDS.keep; i++) f = missWord(f, `w${i}`, T);
    expect(Object.keys(f.weeds.cards)).toHaveLength(WEEDS.keep);
    expect(f.weeds.cards.far).toBeUndefined();
  });

  it("are kept in storage, what makes no sense dropped", () => {
    const f = pullWeed(missWord(missWord(emptyFarm(), "invoice", T), "client", T), "client", true, T + WEEDS.wait[0]).farm;
    const back = parseFarm(JSON.stringify(f));
    expect(back.weeds).toEqual(f.weeds);
    const odd = parseFarm(JSON.stringify({ ...f, weeds: { cards: { x: { box: 99, due: T }, y: { due: "soon" } }, pulled: -3 } }));
    expect(odd.weeds).toEqual({ cards: { x: { box: WEEDS.wait.length - 1, due: T } }, pulled: 0, known: 0 });
    expect(parseFarm(JSON.stringify({ version: 1 })).weeds).toEqual({ cards: {}, pulled: 0, known: 0 });
  });

  it("count towards a milestone", () => {
    const f: FarmState = { ...emptyFarm(), weeds: { cards: {}, pulled: 20, known: 0 } };
    expect(milestones(f).find((m) => m.m.id === "weeds")?.done).toBe(true);
  });
});

describe("word weeds on the map", () => {
  it("grow in the farm itself, each on a spot of its own, the same each time, never on debris or a plot", () => {
    let f = emptyFarm();
    for (let i = 0; i < WEEDS.show; i++) f = missWord(f, `word${i}`, T);
    const now = T + D;
    const spots = weedSpots(f, now);
    expect(spots).toHaveLength(WEEDS.show);
    expect(new Set(spots.map((s) => s.spot)).size).toBe(WEEDS.show);
    expect(weedSpots(f, now)).toEqual(spots);
    const debris = new Set(liveDebris(f).map((d) => d.spot));
    for (const s of spots) {
      const p = DEBRIS_SPOTS[s.spot];
      expect(p.x > FX && p.x < FX + FARM_W && p.y > FY && p.y < FY + FARM_H).toBe(true);
      expect(debris.has(s.spot)).toBe(false);
    }
    const objects = worldObjects(f, now).filter((o) => o.kind === "weed");
    expect(objects.map((o) => o.i).sort()).toEqual(spots.map((s) => s.spot).sort());
    // a planted plot changes nothing where nothing was
    expect(weedSpots(plant(f, 0, "wheat", now), now).length).toBe(WEEDS.show);
  });
});
