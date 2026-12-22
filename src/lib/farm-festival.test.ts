import { describe, expect, it } from "vitest";
import { FESTIVAL, GIFT_WORDS } from "@/content/festival";
import { emptyFarm, parseFarm } from "./farm";
import { nextStep } from "./farm-hint";
import { skyWord } from "./farm-sky";
import { DEBRIS_SPOTS, giftSpots, weedSpots, worldObjects } from "./farm-world";
import { answerGift, dayOf, festivalIndex, festivalOn, giftOptions, giftWord, giftsOn, giftsOpened, openGift, parseGifts, pickSpots } from "./farm-festival";

/** noon, local time, on a day */
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
const XMAS = "2026-12-24";

describe("the Winter Festival", () => {
  it("runs from 15 December to 6 January", () => {
    expect(festivalOn("2026-12-14")).toBe(false);
    expect(festivalOn("2026-12-15")).toBe(true);
    expect(festivalOn("2026-12-31")).toBe(true);
    expect(festivalOn("2027-01-06")).toBe(true);
    expect(festivalOn("2027-01-07")).toBe(false);
    expect(festivalOn("2026-06-10")).toBe(false);
    expect(festivalIndex("2026-12-15")).toBe(0);
    expect(festivalIndex("2027-01-01")).toBe(17);
    expect(dayOf(at(2026, 12, 22))).toBe("2026-12-22");
  });

  it("has words of the season, each with Vietnamese, and three different meanings to pick from", () => {
    expect(GIFT_WORDS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(GIFT_WORDS.map((w) => w.en)).size).toBe(GIFT_WORDS.length);
    expect(new Set(GIFT_WORDS.map((w) => w.vi)).size).toBe(GIFT_WORDS.length);
    for (const w of GIFT_WORDS) {
      const o = giftOptions(w);
      expect(o).toHaveLength(3);
      expect(new Set(o).size).toBe(3);
      expect(o).toContain(w.vi);
    }
    // three a day, in order: the first day's are the first three
    expect([0, 1, 2].map((k) => giftWord("2026-12-15", k))).toEqual(GIFT_WORDS.slice(0, 3));
    expect(giftWord("2026-12-16", 0)).toBe(GIFT_WORDS[3]);
  });

  it("snows instead of raining", () => {
    expect(skyWord("rainy", "morning", true)).toBe("snowy");
    expect(skyWord("rainy", "morning")).toBe("rainy");
    expect(skyWord("sunny", "night", true)).toBe("clear");
  });
});

describe("the festival's gifts", () => {
  it("lie on three open spots a day, the same all day, never on a weed or the garden's debris", () => {
    const f = emptyFarm();
    const g = giftSpots(f, at(2026, 12, 24));
    expect(g).toHaveLength(FESTIVAL.gifts);
    expect(new Set(g.map((x) => x.spot)).size).toBe(3);
    expect(giftSpots(f, at(2026, 12, 24) + 3_600_000)).toEqual(g);
    expect(giftSpots(f, at(2026, 12, 25))).not.toEqual(g);
    const weeds = new Set(weedSpots(f, at(2026, 12, 24)).map((w) => w.spot));
    for (const x of g) {
      expect(DEBRIS_SPOTS[x.spot]).toBeTruthy();
      expect(weeds.has(x.spot)).toBe(false);
    }
    expect(giftSpots(f, at(2026, 6, 10))).toEqual([]);
    expect(worldObjects(f, at(2026, 12, 24)).filter((o) => o.kind === "gift")).toHaveLength(3);
    expect(pickSpots(XMAS, [])).toEqual([]);
    expect(pickSpots(XMAS, [7])).toEqual([7]);
  });

  it("open once each, with a question answered once, and are gone from the map when opened", () => {
    let f = emptyFarm();
    f = openGift(f, XMAS, 1)!;
    expect(giftsOn(f, XMAS).got).toEqual({ 1: "open" });
    expect(openGift(f, XMAS, 1)).toBeNull();
    expect(giftSpots(f, at(2026, 12, 24)).map((g) => g.k)).toEqual([0, 2]);
    const w = giftWord(XMAS, 1);
    const r = answerGift(f, XMAS, 1, w.vi)!;
    expect(r.right).toBe(true);
    expect(giftsOn(r.farm, XMAS).got[1]).toBe("right");
    expect(answerGift(r.farm, XMAS, 1, w.vi)).toBeNull();
    // a wrong meaning
    const f2 = openGift(r.farm, XMAS, 0)!;
    const wrong = answerGift(f2, XMAS, 0, "không phải")!;
    expect(wrong.right).toBe(false);
    expect(giftsOpened(wrong.farm, XMAS)).toBe(2);
    // the next day starts again; out of the festival nothing opens
    expect(giftsOpened(wrong.farm, "2026-12-25")).toBe(0);
    expect(openGift(f, "2026-06-10", 0)).toBeNull();
    expect(openGift(f, XMAS, 3)).toBeNull();
  });

  it("are kept with the farm, an old save with none opened", () => {
    const f = openGift(emptyFarm(), XMAS, 2)!;
    expect(parseFarm(JSON.stringify(f)).gifts).toEqual(f.gifts);
    expect(parseGifts({ day: XMAS, got: { 0: "right", 5: "open", 1: "nope" } })).toEqual({ day: XMAS, got: { 0: "right" } });
    expect(parseGifts(null)).toEqual({ day: "", got: {} });
  });

  it("are pointed at by the hint", () => {
    const f = { ...emptyFarm(), welcomed: true };
    const h = nextStep(f, at(2026, 12, 24), 0);
    expect(h?.target.kind).toBe("gift");
  });
});
