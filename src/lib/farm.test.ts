import { describe, expect, it } from "vitest";
import { RACE } from "@/content/race";
import { ITEMS, LEVEL_XP, MAX_LEVEL, ORDER_BONUS, titleOf, ORDER_SLOTS, PEN_PRICES, POND_PRICES, PLOT_PRICES, PLOT_ROW, START_PENS, START_PLOTS, cropById, sellPrice } from "@/content/farm";
import {
  addDecor,
  addPens,
  addPlots,
  addPonds,
  canBuyAnimal,
  canDeliver,
  canFeed,
  canPlant,
  collect,
  deliver,
  discardOrder,
  emptyFarm,
  buildTrack,
  canBuildTrack,
  feed,
  growth,
  harvest,
  levelOf,
  levelProgress,
  makeOrder,
  nextPenPrice,
  nextPlotPrice,
  nextPondPrice,
  pondCount,
  orderText,
  orderableItems,
  parseFarm,
  penStage,
  placeAnimal,
  plant,
  plotStage,
  refreshOrders,
  sellGoods,
  water,
  waterMissed,
  type FarmState,
} from "./farm";
import { POINTS, awardFarm, emptyPoints, spend } from "./points";

const MIN = 60_000;
const T = Date.UTC(2026, 11, 17, 8);
/** a fixed random source cycling through the given values */
const rngOf = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};
const atLevel = (level: number): FarmState => ({ ...emptyFarm(), xp: LEVEL_XP[level - 1] });

describe("levels", () => {
  it("counts levels from the XP thresholds", () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(LEVEL_XP[1] - 1)).toBe(1);
    expect(levelOf(LEVEL_XP[1])).toBe(2);
    expect(levelOf(999_999)).toBe(LEVEL_XP.length);
  });
  it("climbs to level 30, each level past 10 asking 50 XP more than the one before", () => {
    expect(LEVEL_XP.length).toBe(MAX_LEVEL);
    expect(MAX_LEVEL).toBe(30);
    expect(LEVEL_XP.slice(0, 10)).toEqual([0, 20, 60, 130, 230, 370, 560, 800, 1100, 1500]);
    expect(LEVEL_XP[10]).toBe(1950);
    expect(LEVEL_XP[29]).toBe(20_000);
    for (let k = 11; k < 30; k++) expect(LEVEL_XP[k] - LEVEL_XP[k - 1] - (LEVEL_XP[k - 1] - LEVEL_XP[k - 2])).toBe(50);
    expect(levelOf(LEVEL_XP[29])).toBe(30);
  });
  it("names each level with a work title", () => {
    expect(titleOf(1).en).toBe("Newcomer");
    expect(titleOf(12).en).toBe("Senior Farmer");
    expect(titleOf(13).en).toBe("Team Leader");
    expect(titleOf(30).en).toBe("Farm Tycoon");
  });
  it("gives the XP inside the level, and 0 needed at the top", () => {
    expect(levelProgress(LEVEL_XP[1] + 5)).toEqual({ level: 2, into: 5, need: LEVEL_XP[2] - LEVEL_XP[1] });
    expect(levelProgress(999_999).need).toBe(0);
  });
});

describe("crops", () => {
  it("plants, grows and harvests into the barn with XP", () => {
    const carrot = cropById("carrot")!;
    let f = plant(emptyFarm(), 0, "carrot", T);
    expect(plotStage(f.plots[0], T)).toBe("growing");
    expect(growth(f.plots[0], T + (carrot.growMinutes * MIN) / 2)).toBeCloseTo(0.5);
    expect(harvest(f, 0, T + MIN)).toBeNull();
    const done = harvest(f, 0, T + carrot.growMinutes * MIN)!;
    f = done.farm;
    expect(f.barn.carrot).toBe(carrot.yield);
    expect(f.xp).toBe(carrot.xp);
    expect(plotStage(f.plots[0], T)).toBe("empty");
  });
  it("refuses a locked crop or a taken plot", () => {
    expect(canPlant(emptyFarm(), 0, "pumpkin")).toBe(false);
    const f = plant(emptyFarm(), 0, "wheat", T);
    expect(canPlant(f, 0, "carrot")).toBe(false);
    expect(plant(f, 0, "carrot", T)).toBe(f);
    expect(canPlant(atLevel(cropById("pumpkin")!.unlock), 0, "pumpkin")).toBe(true);
  });
  it("watering once brings the harvest forward; a missed question only uses the watering up", () => {
    const tomato = cropById("tomato")!;
    const f = plant(atLevel(tomato.unlock), 0, "tomato", T);
    const w = water(f, 0, T);
    expect(w.plots[0].readyAt).toBeLessThan(f.plots[0].readyAt);
    expect(w.plots[0].watered).toBe(true);
    expect(water(w, 0, T)).toBe(w);
    const m = waterMissed(f, 0, T);
    expect(m.plots[0].readyAt).toBe(f.plots[0].readyAt);
    expect(water(m, 0, T)).toBe(m);
  });
  it("watering never moves the harvest into the past", () => {
    const f = plant(emptyFarm(), 0, "wheat", T);
    const late = T + 2 * MIN - 1000;
    expect(water(f, 0, late).plots[0].readyAt).toBe(late);
  });
});

describe("animals", () => {
  it("eats one of its crop, then gives its product once", () => {
    let f: FarmState = { ...atLevel(2), barn: { wheat: 1 } };
    f = placeAnimal(f, 0, "chicken");
    expect(penStage(f.pens[0], T)).toBe("hungry");
    f = feed(f, 0, T);
    expect(f.barn.wheat).toBe(0);
    expect(penStage(f.pens[0], T)).toBe("producing");
    expect(collect(f, 0, T)).toBeNull();
    const got = collect(f, 0, T + 20 * MIN)!;
    expect(got.farm.barn.egg).toBe(1);
    expect(penStage(got.farm.pens[0], T)).toBe("hungry");
    expect(canFeed(got.farm, 0, T)).toBe(false);
  });
  it("needs its level and an empty pen", () => {
    expect(placeAnimal(emptyFarm(), 0, "chicken").pens[0].animal).toBeNull();
    const f = placeAnimal(atLevel(2), 0, "chicken");
    expect(placeAnimal(f, 0, "chicken")).toBe(f);
  });
});

describe("land and decorations", () => {
  it("adds rows of plots and pairs of pens at rising prices, then stops", () => {
    let f = emptyFarm();
    expect(nextPlotPrice(f)).toBe(PLOT_PRICES[0]);
    for (let i = 0; i < PLOT_PRICES.length; i++) f = addPlots(f);
    expect(f.plots.length).toBe(START_PLOTS + PLOT_PRICES.length * PLOT_ROW);
    expect(nextPlotPrice(f)).toBeNull();
    expect(addPlots(f)).toBe(f);
    expect(addPens(emptyFarm()).pens.length).toBe(START_PENS + 2);
    let full = emptyFarm();
    for (let i = 0; i < PEN_PRICES.length; i++) full = addPens(full);
    expect(full.pens.length).toBe(START_PENS + PEN_PRICES.length * 2);
    expect(nextPenPrice(full)).toBeNull();
  });
  it("buys each decoration once, from its level", () => {
    const f = addDecor(emptyFarm(), "tree");
    expect(f.decor).toEqual(["tree"]);
    expect(addDecor(f, "tree")).toBe(f);
    expect(addDecor(emptyFarm(), "rainbow").decor).toEqual([]);
  });
});

describe("orders", () => {
  it("asks only for unlocked crops and fruit, and the products of animals kept", () => {
    expect(orderableItems(emptyFarm()).sort()).toEqual(["apple", "carrot", "wheat"]);
    const f = placeAnimal(atLevel(2), 0, "chicken");
    expect(orderableItems(f)).toContain("egg");
    expect(orderableItems(f)).not.toContain("milk");
  });
  it("fills empty slots once their wait is over", () => {
    const f = refreshOrders(emptyFarm(), T, rngOf(0.3, 0.7, 0.1));
    expect(f.slots.filter((s) => s.order)).toHaveLength(ORDER_SLOTS);
    expect(new Set(f.slots.map((s) => s.order!.id)).size).toBe(ORDER_SLOTS);
    const after = discardOrder(f, 0, T);
    expect(after.slots[0].order).toBeNull();
    expect(refreshOrders(after, T, rngOf(0.5))).toBe(after);
    expect(refreshOrders(after, T + 10 * MIN, rngOf(0.5)).slots[0].order).not.toBeNull();
  });
  it("pays a little more than the goods are worth, and takes them from the barn", () => {
    const order = makeOrder(emptyFarm(), rngOf(0.99, 0, 0.99, 0.5));
    const f: FarmState = { ...emptyFarm(), slots: [{ order, arrivesAt: 0 }, ...emptyFarm().slots.slice(1)], barn: { wheat: 9, carrot: 9, apple: 9 } };
    expect(canDeliver(f, 0)).toBe(true);
    const r = deliver(f, 0, T)!;
    expect(r.coins).toBe(order.coins);
    expect(r.farm.slots[0].order).toBeNull();
    for (const l of order.lines) expect(r.farm.barn[l.item]).toBe(9 - l.qty);
    expect(deliver({ ...f, barn: {} }, 0, T)).toBeNull();
  });
  it("writes the order in English and Vietnamese, with counted plurals", () => {
    const text = orderText({ id: "o1", template: 0, lines: [{ item: "egg", qty: 2 }, { item: "wheat", qty: 1 }, { item: "carrot", qty: 3 }], coins: 30, xp: 10 });
    expect(text.en).toBe("Hi! Could you send me two eggs, one bundle of wheat and three carrots, please?");
    expect(text.vi).toBe("Chào bạn! Bạn gửi giúp mình 2 quả trứng, 1 bó lúa mì và 3 củ cà rốt nhé?");
  });
});

describe("parseFarm", () => {
  it("keeps a valid farm and drops what is not", () => {
    const f = plant(addPlots(atLevel(3)), 4, "corn", T);
    expect(parseFarm(JSON.stringify(f))).toEqual(f);
    const bad = { ...f, plots: [{ crop: "banana" }, ...f.plots.slice(1, 7)], barn: { egg: 2, gold: 5 }, decor: ["tree", "castle"] };
    const back = parseFarm(JSON.stringify(bad));
    expect(back.plots[0].crop).toBeNull();
    // a half row is cut back to whole rows
    expect(back.plots).toHaveLength(START_PLOTS);
    expect(back.barn).toEqual({ egg: 2 });
    expect(parseFarm("not json")).toEqual(emptyFarm());
    expect(parseFarm(null)).toEqual(emptyFarm());
  });
});

describe("farm points", () => {
  const now = new Date(T);
  it("spends only what the balance holds, merging the day's spending into one log line", () => {
    const p = { ...emptyPoints(), earned: 10 };
    expect(spend(p, 11, "x", now)).toBe(p);
    const a = spend(spend(p, 3, "Chi tiêu ở nông trại", now), 4, "Chi tiêu ở nông trại", now);
    expect(a.spent).toBe(7);
    expect(a.log).toHaveLength(1);
    expect(a.log[0].amount).toBe(-7);
  });
  it("pays farm orders up to the daily cap", () => {
    const day = "2026-12-17";
    const first = awardFarm(emptyPoints(), POINTS.farmDailyCap - 10, day, now);
    const second = awardFarm(first.points, 30, day, now);
    expect(second.paid).toBe(10);
    expect(awardFarm(second.points, 5, day, now).paid).toBe(0);
    expect(awardFarm(second.points, 5, "2026-12-18", now).paid).toBe(5);
  });
  it("logs a sale under its own reason", () => {
    expect(awardFarm(emptyPoints(), 6, "2026-12-17", now, "Bán nông sản ở nông trại").points.log[0].reason).toBe("Bán nông sản ở nông trại");
  });
});

describe("the market stall", () => {
  it("pays half a good's value, at least a coin, and less than an order would", () => {
    for (const it of Object.values(ITEMS)) {
      expect(sellPrice(it.id)).toBe(Math.max(1, Math.ceil(it.value / 2)));
      if (it.value > 1) expect(sellPrice(it.id)).toBeLessThan(it.value * ORDER_BONUS);
    }
  });
  it("sells from the barn, no more than it holds", () => {
    const f = { ...emptyFarm(), barn: { wheat: 3, egg: 1 } };
    const r = sellGoods(f, "wheat", 5)!;
    expect(r.qty).toBe(3);
    expect(r.coins).toBe(3 * sellPrice("wheat"));
    expect(r.farm.barn.wheat).toBe(0);
    expect(r.farm.barn.egg).toBe(1);
    expect(f.barn.wheat).toBe(3);
    expect(sellGoods(f, "milk", 1)).toBeNull();
    expect(sellGoods(f, "wheat", 0)).toBeNull();
    expect(sellGoods(f, "nope", 1)).toBeNull();
  });
});

describe("fish ponds", () => {
  const at = (level: number) => ({ ...emptyFarm(), xp: LEVEL_XP[level - 1] });

  it("digs ponds two at a time at rising prices, apart from the pens", () => {
    let f = at(7);
    expect(pondCount(f)).toBe(0);
    expect(nextPondPrice(f)).toBe(POND_PRICES[0]);
    for (let i = 0; i < POND_PRICES.length; i++) f = addPonds(f);
    expect(pondCount(f)).toBe(POND_PRICES.length * 2);
    expect(nextPondPrice(f)).toBeNull();
    // the pens on land are counted on their own
    expect(nextPenPrice(f)).toBe(PEN_PRICES[0]);
    expect(addPens(f).pens.filter((p) => !p.water)).toHaveLength(START_PENS + 2);
  });

  it("keeps fish in the ponds and the other animals out of them", () => {
    const f = addPonds(at(7));
    const pond = f.pens.findIndex((p) => p.water);
    expect(canBuyAnimal(f, pond, "tilapia")).toBe(true);
    expect(canBuyAnimal(f, pond, "cow")).toBe(false);
    expect(canBuyAnimal(f, 0, "tilapia")).toBe(false);
    expect(canBuyAnimal(at(2), 0, "tilapia")).toBe(false);
  });

  it("feeds a fish from the field and nets one more of it, which an order can ask for", () => {
    let f = addPonds(at(7));
    const pond = f.pens.findIndex((p) => p.water);
    f = { ...placeAnimal(f, pond, "tilapia"), barn: { wheat: 1 } };
    expect(f.pens[pond].water).toBe(true);
    expect(canFeed(f, pond, T)).toBe(true);
    f = feed(f, pond, T);
    expect(f.barn.wheat).toBe(0);
    const r = collect(f, pond, T + 31 * MIN)!;
    expect(r.item).toBe("tilapia");
    expect(r.farm.barn.tilapia).toBe(1);
    expect(r.farm.pens[pond]).toMatchObject({ animal: "tilapia", water: true, readyAt: null });
    expect(orderableItems(r.farm)).toContain("tilapia");
    // most fish say the same for one and for many
    expect(ITEMS.salmon.plural).toBe("salmon");
    expect(ITEMS.lobster.plural).toBe("lobsters");
  });

  it("keeps the ponds and their fish through saving, and drops a fish found in a pen", () => {
    let f = addPonds(addPens(at(7)));
    const pond = f.pens.findIndex((p) => p.water);
    f = placeAnimal(f, pond, "salmon");
    const back = parseFarm(JSON.stringify(f));
    expect(pondCount(back)).toBe(2);
    expect(back.pens.find((p) => p.water && p.animal)?.animal).toBe("salmon");
    const odd = { ...f, pens: [{ animal: "salmon", readyAt: null }, ...f.pens.slice(1)] };
    expect(parseFarm(JSON.stringify(odd)).pens[0].animal).toBeNull();
    // an odd pond left over is dropped (ponds come in pairs)
    const three = { ...f, pens: [...f.pens, { animal: null, readyAt: null, water: true }] };
    expect(pondCount(parseFarm(JSON.stringify(three)))).toBe(2);
  });
});

describe("race track", () => {
  it("is built once, from its level", () => {
    const young = emptyFarm();
    expect(canBuildTrack(young)).toBe(false);
    expect(buildTrack(young)).toBe(young);
    const f = { ...young, xp: LEVEL_XP[RACE.unlock - 1] };
    expect(canBuildTrack(f)).toBe(true);
    const built = buildTrack(f);
    expect(built.track).toBe(true);
    expect(canBuildTrack(built)).toBe(false);
    expect(parseFarm(JSON.stringify(built)).track).toBe(true);
    expect(parseFarm(JSON.stringify({ ...built, track: "yes" })).track).toBe(false);
  });
});
