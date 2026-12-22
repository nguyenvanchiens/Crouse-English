import { describe, expect, it } from "vitest";
import { FISH, QUEST_CHEST, QUEST_TEXT } from "@/content/farm";
import { notebookWord } from "@/content/farm-talk";
import { emptyFarm, parseFarm, plant, type FarmState } from "./farm";
import { nextStep } from "./farm-hint";
import { chestReady, claimQuest, landFish, liveStreak, makeCast, makeQuests, openChest, questTick, rollFish, withQuests } from "./farm-quests";
import { FISH_SPOT, landForSale, moveFeet, nearest, pensForSale, worldObjects } from "./farm-world";

const DAY = "2026-12-17";
const MIN = 60_000;
/** a steady dice for the tests */
function dice(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe("daily tasks", () => {
  it("makes three different tasks a day, one of them practice with English, the same all day", () => {
    const f = emptyFarm();
    const q = makeQuests(f, DAY);
    expect(q.list).toHaveLength(3);
    expect(new Set(q.list.map((x) => x.kind)).size).toBe(3);
    expect(q.list.some((x) => QUEST_TEXT[x.kind].learn)).toBe(true);
    // no feeding before there is an animal
    expect(q.list.some((x) => x.kind === "feed")).toBe(false);
    expect(makeQuests(f, DAY)).toEqual(q);
    expect(withQuests({ ...f, quests: q }, DAY).quests).toBe(q);
  });

  it("counts what is done, says when a task is finished, and pays its XP once when claimed", () => {
    let f = withQuests(emptyFarm(), DAY);
    const task = f.quests!.list[0];
    for (let k = 0; k < task.goal - 1; k++) {
      const r = questTick(f, task.kind, DAY);
      expect(r.done).toHaveLength(0);
      f = r.farm;
    }
    expect(claimQuest(f, 0, DAY)).toBeNull(); // not finished yet
    const r = questTick(f, task.kind, DAY);
    expect(r.done).toHaveLength(1);
    f = r.farm;
    // more of it changes nothing
    expect(questTick(f, task.kind, DAY).farm.quests!.list[0].n).toBe(task.goal);
    const c = claimQuest(f, 0, DAY)!;
    expect(c.xp).toBe(QUEST_TEXT[task.kind].xp);
    expect(c.farm.xp).toBe(f.xp + c.xp);
    expect(claimQuest(c.farm, 0, DAY)).toBeNull();
  });

  it("opens the chest once all three are claimed, and keeps a streak over days in a row", () => {
    const finish = (f: FarmState, day: string) => {
      let g = withQuests(f, day);
      g.quests!.list.forEach((x, i) => {
        g = questTick(g, x.kind, day, x.goal).farm;
        g = claimQuest(g, i, day)!.farm;
      });
      return g;
    };
    let f = finish(emptyFarm(), "2026-12-16");
    expect(chestReady(f, "2026-12-16")).toBe(true);
    const a = openChest(f, "2026-12-16")!;
    expect(a).toMatchObject({ xp: QUEST_CHEST.xp, points: QUEST_CHEST.points, streak: 1 });
    expect(openChest(a.farm, "2026-12-16")).toBeNull();
    f = finish(a.farm, DAY);
    expect(openChest(f, DAY)!.streak).toBe(2);
    // a day missed ends the streak
    expect(liveStreak(openChest(f, DAY)!.farm, "2026-12-19")).toBe(0);
    expect(liveStreak(openChest(f, DAY)!.farm, "2026-12-18")).toBe(2);
  });
});

describe("fishing", () => {
  const pool = [
    { w: "cap", m: "mũ lưỡi trai" },
    { w: "cheap", m: "rẻ" },
    { w: "coffee", m: "cà phê" },
    { w: "Christmas", m: "Giáng sinh" },
    { w: "dog", m: "con chó" },
    { w: "egg", m: "quả trứng" },
  ];

  it("asks for a heard word among four written ones, alike where it can", () => {
    const c = makeCast(pool, dice(3))!;
    expect(c.options).toHaveLength(4);
    expect(new Set(c.options).size).toBe(4);
    expect(c.options).toContain(c.word);
    expect(pool.find((p) => p.w === c.word)!.m).toBe(c.meaning);
    expect(makeCast(pool.slice(0, 3), dice())).toBeNull();
  });

  it("lands every kind sometimes, the common ones more often, and counts them", () => {
    const rng = dice(7);
    const seen: Record<string, number> = {};
    for (let k = 0; k < 4000; k++) {
      const id = rollFish(rng).id;
      seen[id] = (seen[id] ?? 0) + 1;
    }
    for (const x of FISH) expect(seen[x.id]).toBeGreaterThan(0);
    expect(seen.carp).toBeGreaterThan(seen.turtle);
    const f = landFish(landFish(emptyFarm(), FISH[0]), FISH[0]);
    expect(f.fish[FISH[0].id]).toBe(2);
    expect(f.xp).toBe(FISH[0].xp * 2);
    // every kind has its word in the notebook
    for (const x of FISH) expect(notebookWord(`fish:${x.id}`)).toBeTruthy();
  });

  it("is done from the end of the jetty, which can be stood on", () => {
    const objs = worldObjects(emptyFarm());
    expect(moveFeet(FISH_SPOT.x, FISH_SPOT.y, 0, 0)).toEqual(FISH_SPOT);
    expect(nearest(objs, FISH_SPOT.x, FISH_SPOT.y)).toMatchObject({ kind: "lake" });
  });
});

describe("the next step", () => {
  // a day in June: no festival gifts about
  const now = Date.UTC(2026, 5, 10);
  it("points a new farm to sowing, a ripe crop to the harvest, and nothing it cannot pay for", () => {
    const f = emptyFarm();
    expect(nextStep(f, now, 5)).toMatchObject({ target: { kind: "plot", i: 0 } });
    // nothing it can pay for: only the day's bottle on the shore, and once it is opened nothing at all
    expect(nextStep(f, now, 0)).toMatchObject({ target: { kind: "bottle", i: 0 } });
    expect(nextStep({ ...f, treasure: { day: "2026-06-10", clue: "barn", vi: false, found: false } }, now, 0)).toBeNull();
    // a letter in the mailbox comes before sowing, after what pays now
    expect(nextStep(f, now, 5, true)).toMatchObject({ target: { kind: "mail", i: 0 } });
    expect(nextStep(f, now, 0, true)).toMatchObject({ target: { kind: "mail", i: 0 } });
    const sown = plant(f, 2, "wheat", now);
    expect(nextStep(sown, now + 1, 0)).toMatchObject({ target: { kind: "plot", i: 2 }, say: expect.stringContaining("Water") });
    expect(nextStep(sown, now + 3 * MIN, 0)).toMatchObject({ target: { kind: "plot", i: 2 }, say: expect.stringContaining("harvest") });
  });
  it("offers the land for sale once it can be paid for, and the sign stands where the land will be", () => {
    const f = { ...emptyFarm(), plots: emptyFarm().plots.map(() => ({ crop: "wheat", plantedAt: now, readyAt: now + 999 * MIN, watered: true })) };
    expect(nextStep(f, now, 40)).toMatchObject({ target: { kind: "land" } });
    expect(landForSale(f)).not.toBeNull();
    expect(pensForSale(f)).not.toBeNull();
    expect(worldObjects(f).some((o) => o.kind === "land")).toBe(true);
  });
});

describe("saving", () => {
  it("keeps the tasks, the streak and the fish, and drops what is not valid", () => {
    const f = { ...withQuests(emptyFarm(), DAY), streak: { day: DAY, n: 3 }, fish: { carp: 2 } };
    const back = parseFarm(JSON.stringify({ ...f, fish: { ...f.fish, shark: 9 } }));
    expect(back.quests).toEqual(f.quests);
    expect(back.streak).toEqual({ day: DAY, n: 3 });
    expect(back.fish).toEqual({ carp: 2 });
    expect(parseFarm(JSON.stringify({ ...f, quests: { day: DAY, list: [{ kind: "dance", goal: 2 }] } })).quests).toBeNull();
  });
});
