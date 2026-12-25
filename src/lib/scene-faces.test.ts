import { describe, expect, it } from "vitest";
import cast from "@/content/pictures/cast.json";
import { faceLevel, initialOf, nameRooms, type Face } from "./scene-faces";

/** In a window 320 px wide a drawing is this wide. */
const NARROWEST = 283;
/** What stands around the letters of a name, and between two names. */
const AROUND = 40;
const px = (room: { from: number; to: number }, width = NARROWEST) => ((room.to - room.from) * width) / 100;
/** On the card of a full lesson it is narrower still, and its names are in smaller letters: 12 px, not 14. */
const ON_A_CARD = 250;
const smaller = (letters: number) => (letters * 12) / 14;

describe("the names under the faces of a drawing", () => {
  it("two names part in the middle between their faces", () => {
    expect(nameRooms([{ who: "Lan", at: 30 }, { who: "Peter", at: 72 }])).toEqual([
      { from: 0, to: 51 },
      { from: 51, to: 100 },
    ]);
  });

  it("one person alone has the whole width", () => {
    expect(nameRooms([{ who: "Minh", at: 46 }])).toEqual([{ from: 0, to: 100 }]);
  });

  // the widths of the letters as the browser draws them, in px
  it.each([
    [{ who: "Hoa", at: 27 }, 29, { who: "Quản lý khách sạn", at: 76 }, 128],
    [{ who: "Cô lễ tân", at: 36 }, 63, { who: "Khách người Việt", at: 58 }, 120],
    [{ who: "Chị Lan", at: 43 }, 53, { who: "Người bán hàng", at: 55 }, 110],
    [{ who: "Người bán vé", at: 23 }, 91, { who: "Linh", at: 56 }, 30],
    [{ who: "Chị dược sĩ", at: 40 }, 78, { who: "Anh Minh", at: 60 }, 64],
  ])("%o and %o %o each have room for all their letters on the narrowest phone", (left, leftPx, right, rightPx) => {
    const [a, b] = nameRooms([left, right]);
    expect(px(a)).toBeGreaterThanOrEqual(leftPx + AROUND);
    expect(px(b)).toBeGreaterThanOrEqual(rightPx + AROUND);
    // and on the card of a full lesson
    expect(px(a, ON_A_CARD)).toBeGreaterThanOrEqual(smaller(leftPx) + AROUND);
    expect(px(b, ON_A_CARD)).toBeGreaterThanOrEqual(smaller(rightPx) + AROUND);
  });

  it("a telephone beside a name takes room, too", () => {
    const [, heard] = nameRooms([{ who: "Người bán vé", at: 40 }, { who: "Chị Hương", at: 80, phone: true }]);
    expect(px(heard)).toBeGreaterThanOrEqual(73 + 18 + AROUND);
  });

  it("of three people the one in the middle has room, too", () => {
    const [a, b, c] = nameRooms([{ who: "Lan", at: 10 }, { who: "Thầy Tom", at: 14 }, { who: "Mai", at: 18 }]);
    expect([a.from, b.from, c.from, c.to]).toEqual([0, a.to, b.to, 100]);
    expect(px(b)).toBeGreaterThanOrEqual(69 + AROUND);
  });

  it("in every drawing there is, each name stays on the side of its own face", () => {
    for (const [lesson, faces] of Object.entries(cast as Record<string, Face[]>)) {
      const rooms = nameRooms(faces);
      expect(rooms.map((r) => r.from), lesson).toEqual([0, ...rooms.slice(0, -1).map((r) => r.to)]);
      expect(rooms.at(-1)?.to, lesson).toBe(100);
      for (const [i, { who, at }] of faces.entries()) {
        expect(at, `${lesson}: ${who}`).toBeGreaterThan(rooms[i].from);
        expect(at, `${lesson}: ${who}`).toBeLessThan(rooms[i].to);
      }
    }
  });
});

describe("how high the faces are, for a drawing cut to a strip", () => {
  it("is half way between the highest and the lowest, so that nobody's face is cut off", () => {
    expect(faceLevel([{ who: "Sarah", at: 37, high: 45 }, { who: "Minh", at: 58, high: 27 }])).toBe(36);
    expect(faceLevel([{ who: "Lan", at: 10, high: 20 }, { who: "Mai", at: 40, high: 22 }, { who: "Tom", at: 80, high: 40 }])).toBe(30);
  });

  it("who is only on the telephone has none", () => {
    expect(faceLevel([{ who: "Minh", at: 46, high: 39 }, { who: "Chị Hương", at: 80, phone: true }])).toBe(39);
  });

  it("with nobody to see it is a little above the middle, where people stand", () => {
    expect(faceLevel([])).toBe(33);
  });
});

describe("the letter in a person's circle", () => {
  it.each([
    ["Anna", "A"],
    ["Đức", "Đ"],
    ["Ms. Weaver", "W"],
    ["Dr. Bennett", "B"],
    ["Người bán vé", "N"],
  ])("%s: %s", (name, letter) => expect(initialOf(name)).toBe(letter));
});
