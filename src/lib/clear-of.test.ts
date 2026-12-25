import { describe, expect, it } from "vitest";
import { scrollToClear } from "./clear-of";

/** A phone of 360x740: the header ends at 80, a panel has come up to 330. */
const [HEADER, PANEL] = [80, 330];
const tile = (top: number) => ({ top, bottom: top + 80 });
/** Where the tile's top stands once the page has scrolled as told. */
const after = (top: number) => top - scrollToClear(tile(top), HEADER, PANEL);

describe("scrolling a tile clear of the panel that came up", () => {
  it("leaves one alone that is in sight", () => {
    for (const top of [100, 160, 230]) expect(scrollToClear(tile(top), HEADER, PANEL)).toBe(0);
  });
  it("brings one up from behind the panel, all of it, with a little air below", () => {
    for (const top of [260, 300, 450, 590]) {
      expect(after(top) + 80).toBeLessThan(PANEL);
      expect(after(top) + 80).toBeGreaterThan(PANEL - 30);
    }
  });
  it("brings one down from behind the header", () => {
    for (const top of [-20, 40, 79]) {
      expect(after(top)).toBeGreaterThan(HEADER);
      expect(after(top)).toBeLessThan(HEADER + 30);
    }
  });
  it("keeps the tile's top in sight where the room between them is smaller than the tile", () => {
    const top = 200 - scrollToClear(tile(200), HEADER, 140);
    expect(top).toBeGreaterThan(HEADER);
    expect(top).toBeLessThan(140);
  });
});
