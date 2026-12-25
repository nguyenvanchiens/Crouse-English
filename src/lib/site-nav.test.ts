import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NAV, NAV_INLINE, isOn } from "./site-nav";

const on = (path: string) => NAV.filter((n) => isOn(path, n)).map((n) => n.href);

describe("the menu", () => {
  it("leads to pages that are there", () => {
    for (const { href, also = [] } of NAV)
      for (const p of [href, ...also]) expect(["(site)", "(play)", ""].some((g) => existsSync(`src/app/${g}${p}/page.tsx`)), p).toBe(true);
  });

  it("has a way to the tests, on a wide screen as well, marked on each page of theirs", () => {
    expect(NAV.find((n) => n.href === "/thi")?.label).toBe("Thi và kiểm tra");
    expect(NAV_INLINE.map((n) => n.href)).toContain("/thi");
    for (const p of ["/thi", "/kiem-tra-trinh-do", "/thi-thu-a1", "/thi-thu-c1"]) expect(on(p), p).toEqual(["/thi"]);
  });

  it("marks one entry on a page, on the pages under it too, and none on another", () => {
    for (const { href } of NAV) expect(on(href)).toEqual([href]);
    expect(on("/khoa-hoc/tieng-anh-a1")).toEqual(["/khoa-hoc"]);
    expect(on("/tu-vung/tieng-anh-b2")).toEqual(["/tu-vung"]);
    expect(on("/")).toEqual([]);
    expect(on("/thi-gi-do")).toEqual([]);
    expect(on("/mang-theo")).toEqual([]);
  });

  it("has every page once", () => {
    const all = NAV.flatMap((n) => [n.href, ...(n.also ?? [])]);
    expect(new Set(all).size).toBe(all.length);
  });
});
