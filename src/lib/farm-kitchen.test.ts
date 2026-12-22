import { describe, expect, it } from "vitest";
import { ANIMALS, CROPS, FRUITS, ITEMS } from "@/content/farm";
import { KITCHEN, RECIPES } from "@/content/kitchen";
import { NOTEBOOK } from "@/content/farm-talk";
import { emptyFarm, orderableItems, parseFarm, type FarmState } from "./farm";
import { nextStep } from "./farm-hint";
import { SHELF_ITEMS } from "./farm-world";
import {
  addPot,
  answerPot,
  canCook,
  cook,
  dishesReady,
  gapLine,
  ingredientsValue,
  knownDishes,
  lacking,
  parseKitchen,
  potPrice,
  takeDish,
} from "./farm-kitchen";

const MIN = 60_000;
// a day in June, out of the Winter Festival
const T = Date.UTC(2026, 5, 10);
const withBarn = (barn: Record<string, number>, xp = 0): FarmState => ({ ...emptyFarm(), barn, xp, welcomed: true });

/** the level at which a good can first be had */
const unlockOf = (item: string) =>
  CROPS.find((c) => c.item === item)?.unlock ?? FRUITS.find((x) => x.item === item)?.unlock ?? ANIMALS.find((a) => a.gives === item)?.unlock ?? 99;

describe("the kitchen's recipes", () => {
  it("each makes a dish of the barn, from goods the farm has by its level, worth more than what goes in", () => {
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
    for (const r of RECIPES) {
      expect(ITEMS[r.dish]?.dish).toBeTruthy();
      for (const item of Object.keys(r.needs)) {
        expect(ITEMS[item]).toBeTruthy();
        expect(unlockOf(item)).toBeLessThanOrEqual(r.unlock);
      }
      const worth = ITEMS[r.dish].value / ingredientsValue(r);
      expect(worth).toBeGreaterThan(1.3);
      expect(worth).toBeLessThan(1.6);
    }
  });

  it("each has three steps with Vietnamese, and its left-out word is in its step, the wrong ones not", () => {
    for (const r of RECIPES) {
      expect(r.steps).toHaveLength(3);
      for (const s of r.steps) expect(s.vi.length).toBeGreaterThan(5);
      expect(r.steps[r.gap.step].en).toMatch(new RegExp(`\\b${r.gap.word}\\b`));
      expect(gapLine(r)).toContain("____");
      expect(gapLine(r)).not.toContain(r.gap.word);
      for (const w of r.gap.wrong) expect(w).not.toBe(r.gap.word);
    }
  });

  it("keeps dishes off the barn's shelves, and puts their words in the notebook", () => {
    for (const r of RECIPES) expect(SHELF_ITEMS).not.toContain(r.dish);
    const bread = NOTEBOOK.find((w) => w.id === "item:bread");
    expect(bread?.en).toBe("bread");
    expect(NOTEBOOK.find((w) => w.id === "item:pumpkinsoup")?.en).toBe("pumpkin soup");
  });
});

describe("the stove", () => {
  it("cooks a dish from the barn's goods on a free pot, and takes it off when done", () => {
    let f = withBarn({ wheat: 5 });
    expect(canCook(f, "bread", 1)).toBe(true);
    f = cook(f, "bread", 1, T)!;
    expect(f.barn.wheat).toBe(2);
    expect(f.kitchen.pots[0]).toMatchObject({ recipe: "bread", start: T, ready: T + 5 * MIN });
    // not yet done
    expect(takeDish(f, 0, T + 4 * MIN)).toBeNull();
    expect(dishesReady(f, T + 4 * MIN)).toBe(0);
    expect(dishesReady(f, T + 5 * MIN)).toBe(1);
    const r = takeDish(f, 0, T + 5 * MIN)!;
    expect(r.dish).toBe("bread");
    expect(r.farm.barn.bread).toBe(1);
    expect(r.farm.xp).toBe(f.xp + r.xp);
    expect(r.farm.kitchen.pots[0]).toBeNull();
    expect(r.farm.kitchen.cooked.bread).toBe(1);
  });

  it("will not cook what is short, locked, or with every pot busy", () => {
    const f = withBarn({ wheat: 2 });
    expect(canCook(f, "bread", 1)).toBe(false);
    expect(lacking(f, RECIPES[0])).toEqual([{ item: "wheat", need: 3, have: 2 }]);
    expect(cook(f, "bread", 1, T)).toBeNull();
    // the jam is for level 6
    expect(canCook(withBarn({ strawberry: 9 }), "jam", 5)).toBe(false);
    let g = withBarn({ wheat: 9, carrot: 3 });
    g = cook(g, "bread", 1, T)!;
    g = cook(g, "soup", 1, T)!;
    expect(g.barn.carrot).toBeUndefined();
    expect(canCook(g, "bread", 1)).toBe(false);
  });

  it("takes half off the time to go for a right word, nothing for a wrong one, and asks once", () => {
    const f = cook(withBarn({ wheat: 3 }), "bread", 1, T)!;
    const right = answerPot(f, 0, true, T + MIN)!;
    expect(right.kitchen.pots[0]!.ready).toBe(T + 3 * MIN);
    expect(right.kitchen.pots[0]!.word).toBe("right");
    expect(answerPot(right, 0, true, T + 2 * MIN)).toBeNull();
    const wrong = answerPot(f, 0, false, T + MIN)!;
    expect(wrong.kitchen.pots[0]!.ready).toBe(T + 5 * MIN);
    expect(answerPot(wrong, 0, true, T + 2 * MIN)).toBeNull();
    // nothing to ask of an empty pot or a done one
    expect(answerPot(f, 1, true, T)).toBeNull();
    expect(answerPot(f, 0, true, T + 5 * MIN)).toBeNull();
  });

  it("sells more pots, up to the stove's room", () => {
    let f = withBarn({});
    expect(f.kitchen.pots).toHaveLength(KITCHEN.pots);
    for (const price of KITCHEN.potPrices) {
      expect(potPrice(f)).toBe(price);
      f = addPot(f)!;
    }
    expect(potPrice(f)).toBeNull();
    expect(addPot(f)).toBeNull();
    expect(f.kitchen.pots).toHaveLength(KITCHEN.pots + KITCHEN.potPrices.length);
  });

  it("is kept with the farm, and an old save has an empty stove", () => {
    let f = cook(withBarn({ wheat: 3 }), "bread", 1, T)!;
    f = answerPot(f, 0, true, T)!;
    f = addPot(f)!;
    const back = parseFarm(JSON.stringify(f));
    expect(back.kitchen).toEqual(f.kitchen);
    const old = JSON.parse(JSON.stringify(emptyFarm()));
    delete old.kitchen;
    expect(parseFarm(JSON.stringify(old)).kitchen).toEqual(emptyFarm().kitchen);
    expect(parseKitchen({ pots: [{ recipe: "nope", ready: 5 }, 3], cooked: { bread: 2, nope: 4 } })).toEqual({ pots: [null, null], cooked: { bread: 2 } });
  });
});

describe("dishes in the farm's day", () => {
  it("are asked for by orders once cooked", () => {
    const f = withBarn({});
    expect(orderableItems(f)).not.toContain("bread");
    const g: FarmState = { ...f, kitchen: { ...f.kitchen, cooked: { bread: 1 } } };
    expect(knownDishes(g, 1)).toEqual(["bread"]);
    expect(orderableItems(g)).toContain("bread");
  });

  it("are pointed at by the hint: a dish done first, and a dish to cook when the barn has the goods", () => {
    const f = cook(withBarn({ wheat: 3 }), "bread", 1, T)!;
    expect(nextStep(f, T + 5 * MIN, 0)?.target).toEqual({ kind: "home", i: 0 });
    expect(nextStep(f, T + 5 * MIN, 0)?.say).toMatch(/Dish ready/);
    // every plot sown, the barn holding carrots: cook
    const g = withBarn({ carrot: 3 });
    const sown: FarmState = { ...g, plots: g.plots.map(() => ({ crop: "wheat", plantedAt: T, readyAt: T + 9 * MIN, watered: true })) };
    expect(nextStep(sown, T, 0)?.say).toMatch(/Cook in the kitchen: soup/);
  });
});
