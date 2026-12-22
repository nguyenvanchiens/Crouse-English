import { describe, expect, it } from "vitest";
import { hoofAt, kneeOf, mountLegs } from "./mount-legs";

/** a little beast side on, facing right: a body 12 wide on rows 0–5, two legs below it, a tail hanging behind */
function beast(): { data: Uint8ClampedArray; w: number; h: number } {
  const w = 16;
  const h = 12;
  const data = new Uint8ClampedArray(w * h * 4);
  const put = (x: number, y: number, [r, g, b]: number[]) => data.set([r, g, b, 255], (y * w + x) * 4);
  for (let y = 0; y < 6; y++) for (let x = 2; x < 14; x++) put(x, y, [200, 100, 40]);
  for (let y = 6; y < 12; y++)
    for (const x0 of [4, 10]) for (let x = x0; x < x0 + 3; x++) put(x, y, y >= 10 ? [120, 60, 90] : x === x0 ? [40, 10, 20] : [150, 70, 30]);
  for (let y = 6; y < 9; y++) put(0, y, [90, 60, 20]);
  return { data, w, h };
}

describe("mountLegs", () => {
  it("finds the belly, the hind and front legs, their colours and the tail", () => {
    const { data, w, h } = beast();
    const legs = mountLegs(data, w, h, true);
    expect(legs.top).toBe(6);
    expect(legs.hind).toBeCloseTo(5.5);
    expect(legs.front).toBeCloseTo(11.5);
    expect(legs.fill).toBe("rgb(200,100,40)");
    expect(legs.outline).toBe("rgb(40,10,20)");
    expect(legs.keep).toEqual([0, 2]);
  });
  it("facing left, the hind legs are on the right", () => {
    const { data, w, h } = beast();
    const legs = mountLegs(data, w, h, false);
    expect(legs.hind).toBeGreaterThan(legs.front);
  });
});

describe("hoofAt", () => {
  it("pushes back on the ground, then comes forward lifted", () => {
    expect(hoofAt(0, 3, 2)).toEqual({ x: 3, y: 0 });
    expect(hoofAt(0.3, 3, 2).y).toBe(0);
    expect(hoofAt(0.3, 3, 2).x).toBeLessThan(0);
    const up = hoofAt(0.775, 3, 2);
    expect(up.y).toBeCloseTo(-2);
    expect(hoofAt(1, 3, 2)).toEqual(hoofAt(0, 3, 2));
  });
});

describe("kneeOf", () => {
  it("bends a front knee forward and a hind hock back, the bones kept their length", () => {
    const front = kneeOf(0, 0, 0, 8, 5, 5, true);
    const hind = kneeOf(0, 0, 0, 8, 5, 5, false);
    expect(front.x).toBeGreaterThan(0);
    expect(hind.x).toBeLessThan(0);
    expect(Math.hypot(front.x, front.y)).toBeCloseTo(5);
    expect(Math.hypot(front.x, 8 - front.y)).toBeCloseTo(5);
  });
  it("keeps a leg straight when the hoof is out of reach", () => {
    const k = kneeOf(0, 0, 0, 20, 5, 5, true);
    expect(k.x).toBeCloseTo(0, 0);
    expect(k.y).toBeCloseTo(5, 0);
  });
});
