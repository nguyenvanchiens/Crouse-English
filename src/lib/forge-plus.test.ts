import { describe, expect, it } from "vitest";
import { BLESSED_TOP, CHARM_BONUS, FAIL_STACK, PLUS, PLUS_MAX, SALVAGE } from "@/content/forge";
import { addWeapon, parseKit, startKit, type Kit } from "./battle-gear";
import { addMats, canSalvage, chanceOf, costOf, plusMul, plusOf, salvage, strike, strikeBlock } from "./forge-plus";

const always = () => 0;
const never = () => 0.999999;
const rich = (k: Kit = startKit()) => addMats(addMats(addMats(addMats(k, "stone", 500), "charm", 20), "ward", 20), "blessed", 5);
const at = (k: Kit, n: number): Kit => ({ ...k, plus: n ? { "sword-1": n } : {} });

describe("the anvil", () => {
  it("strikes a weapon up a level when it lands, using up its stones, and asks for the coins", () => {
    const k = rich();
    const r = strike(k, "sword", 1, {}, 999, always)!;
    expect(r.ok).toBe(true);
    expect([r.from, r.to]).toEqual([0, 1]);
    expect(plusOf(r.kit, "sword", 1)).toBe(1);
    expect(r.kit.mats.stone).toBe(500 - PLUS[0].stones);
    expect(r.coins).toBe(PLUS[0].coins);
  });

  it("costs only the stones low down, a level higher up, two near the top; a ward keeps the level", () => {
    const k = rich();
    expect(strike(at(k, 2), "sword", 1, {}, 9999, never)!.to).toBe(2);
    expect(strike(at(k, 5), "sword", 1, {}, 9999, never)!.to).toBe(4);
    expect(strike(at(k, 8), "sword", 1, {}, 9999, never)!.to).toBe(6);
    const warded = strike(at(k, 8), "sword", 1, { ward: true }, 9999, never)!;
    expect(warded.to).toBe(8);
    expect(warded.kit.mats.ward).toBe(19);
  });

  it("makes each strike after a failure surer, and forgets the failures once one lands", () => {
    let k = at(rich(), 9);
    const base = chanceOf(k, "sword", 1).total;
    k = strike(k, "sword", 1, { ward: true }, 9999, never)!.kit;
    k = strike(k, "sword", 1, { ward: true }, 9999, never)!.kit;
    expect(k.stack).toBe(2);
    expect(chanceOf(k, "sword", 1).total).toBeCloseTo(base + 2 * FAIL_STACK.step);
    expect(chanceOf(k, "sword", 1, { charm: true }).total).toBeCloseTo(base + 2 * FAIL_STACK.step + CHARM_BONUS);
    const won = strike(k, "sword", 1, { ward: true }, 9999, always)!;
    expect(won.ok).toBe(true);
    expect(won.kit.stack).toBe(0);
    // the failures in a row stop counting at the most
    let s = at(rich(), 9);
    for (let i = 0; i < FAIL_STACK.max + 5; i++) s = strike(s, "sword", 1, { ward: true }, 99999, never)!.kit;
    expect(s.stack).toBe(FAIL_STACK.max);
  });

  it("lands for certain with a blessed stone below +7, taking it in place of the stones", () => {
    const k = at(rich(), BLESSED_TOP - 1);
    const r = strike(k, "sword", 1, { blessed: true }, 9999, never)!;
    expect(r.ok).toBe(true);
    expect(r.kit.mats.blessed).toBe(4);
    expect(r.kit.mats.stone).toBe(500);
    expect(strikeBlock(at(rich(), BLESSED_TOP), "sword", 1, { blessed: true }, 9999)).toBe("blessedTop");
  });

  it("will not strike without the stones, the coins, the charms asked for, or past the top", () => {
    const k = startKit();
    expect(strikeBlock(k, "sword", 1, {}, 999)).toBe("stones");
    expect(strikeBlock(rich(), "sword", 1, {}, 0)).toBe("coins");
    expect(strikeBlock(addMats(startKit(), "stone", 9), "sword", 1, { charm: true }, 999)).toBe("charm");
    expect(strikeBlock(rich(), "axe", 1, {}, 999)).toBe("none");
    expect(strikeBlock(at(rich(), PLUS_MAX), "sword", 1, {}, 999)).toBe("max");
    expect(strike(k, "sword", 1, {}, 999, always)).toBeNull();
    expect(costOf(at(rich(), PLUS_MAX), "sword", 1)).toBeNull();
    // a higher tier costs more coins
    const two = addWeapon(rich(), "sword", 2);
    expect(costOf(two, "sword", 2)!.coins).toBeGreaterThan(costOf(two, "sword", 1)!.coins);
  });

  it("hits harder at every level", () => {
    for (let n = 1; n <= PLUS_MAX; n++) expect(plusMul(n)).toBeGreaterThan(plusMul(n - 1));
    expect(plusMul(0)).toBe(1);
  });

  it("breaks a spare weapon into stones, never the last in hand or the last weapon", () => {
    let k = addWeapon(startKit(), "sword", 1);
    k = { ...k, plus: { "sword-1": 3 } };
    expect(canSalvage(k, "sword", 1)).toBe(true);
    k = salvage(k, "sword", 1);
    expect(k.mats.stone).toBe(SALVAGE[1]);
    expect(plusOf(k, "sword", 1)).toBe(3);
    expect(canSalvage(k, "sword", 1)).toBe(false);
    const bow = addWeapon(k, "bow", 2);
    const gone = salvage(bow, "bow", 2);
    expect(gone.gear.bow[1]).toBe(0);
    expect(gone.mats.stone).toBe(SALVAGE[1] + SALVAGE[2]);
  });

  it("keeps the anvil's state through storage, dropping what makes no sense", () => {
    const k = { ...rich(addWeapon(startKit(), "bow", 1)), plus: { "sword-1": 4, "bow-1": 12, "axe-1": 3, "nope-1": 2 }, stack: 99 };
    const back = parseKit(JSON.parse(JSON.stringify(k)));
    expect(back.plus).toEqual({ "sword-1": 4, "bow-1": PLUS_MAX });
    expect(back.mats).toEqual(k.mats);
    expect(back.stack).toBe(FAIL_STACK.max);
    expect(parseKit({}).mats).toEqual({ stone: 0, charm: 0, ward: 0, blessed: 0 });
  });
});
