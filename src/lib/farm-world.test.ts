import { describe, expect, it } from "vitest";
import { PEN_PAIR, PEN_PRICES, PLOT_PRICES, PLOT_ROW, POND_PAIR, POND_PRICES, START_PENS, START_PLOTS } from "@/content/farm";
import { SIGNS } from "@/content/farm";
import { emptyFarm } from "./farm";
import {
  BARN,
  BARN_DOOR_OUT,
  HOUSE_LOTS,
  NPC_SPOTS,
  houseDoor,
  signposts,
  ROOM,
  ROOM_START,
  ICE_FROM,
  SHELF_ITEMS,
  START,
  ROAD,
  TRACK,
  TRACK_SPOT,
  WORLD_H,
  WORLD_W,
  atRoomDoor,
  findPath,
  moveFeet,
  nearest,
  npcObject,
  objectAt,
  landPenRect,
  pondRect,
  plotRect,
  roomObjects,
  roomWalls,
  shelfRect,
  solids,
  worldObjects,
} from "./farm-world";

const inside = (r: { x: number; y: number; w: number; h: number }) => r.x >= 0 && r.y >= 0 && r.x + r.w <= WORLD_W && r.y + r.h <= WORLD_H;

describe("inside the barn", () => {
  const objs = roomObjects();
  const walls = roomWalls();
  const hits = (x: number, y: number) => walls.some((w) => x + 5 > w.x && x - 5 < w.x + w.w && y > w.y && y - 6 < w.y + w.h);

  it("has a place on a shelf for every good, all inside the room", () => {
    expect(SHELF_ITEMS).toHaveLength(19);
    for (let i = 0; i < SHELF_ITEMS.length; i++) {
      const r = shelfRect(i);
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= ROOM.w && r.y + r.h <= ROOM.h).toBe(true);
    }
  });

  it("lets the farmer stand at every shelf, and reach the right one there", () => {
    expect(hits(ROOM_START.x, ROOM_START.y)).toBe(false);
    for (const o of objs.filter((o) => o.kind === "shelf")) {
      expect(hits(o.spot.x, o.spot.y)).toBe(false);
      expect(nearest(objs, o.spot.x, o.spot.y)).toMatchObject({ kind: "shelf", i: o.i });
    }
  });

  it("finds a way from the door round the crate to the ice box's fish", () => {
    for (const o of objs.filter((o) => o.kind === "shelf" && o.i >= ICE_FROM)) expect(findPath(ROOM_START, o.spot, walls, ROOM)).not.toBeNull();
  });

  it("walks from the door up the aisle to the back wall, and out through the door", () => {
    let p = { ...ROOM_START };
    for (let k = 0; k < 60; k++) p = moveFeet(p.x, p.y, 0, -2, walls, ROOM);
    expect(p.y).toBeLessThan(70); // up the aisle between the crates, stopped by the back wall
    expect(p.y).toBeGreaterThanOrEqual(60);
    for (let k = 0; k < 60; k++) p = moveFeet(p.x, p.y, 0, 2, walls, ROOM);
    expect(atRoomDoor(p.x, p.y)).toBe(true);
    expect(atRoomDoor(20, ROOM.h - 1)).toBe(false); // the wall beside the door is not a way out
  });

  it("finds the way round a rack to a shelf on the back wall", () => {
    const shelf = objs.find((o) => o.kind === "shelf" && o.i === 0)!;
    const way = findPath(ROOM_START, shelf.spot, walls, ROOM)!;
    expect(way).not.toBeNull();
    expect(way.length).toBeGreaterThan(1); // the straight line runs into the rack
    // walking the way never touches a wall, and ends at the shelf
    let p = { ...ROOM_START };
    for (const w of way) {
      for (let k = 0; k < 200 && Math.hypot(w.x - p.x, w.y - p.y) > 0.5; k++) {
        const d = Math.hypot(w.x - p.x, w.y - p.y);
        const step = Math.min(1, d);
        const next = moveFeet(p.x, p.y, ((w.x - p.x) / d) * step, ((w.y - p.y) / d) * step, walls, ROOM);
        expect(next).not.toEqual(p); // never stuck
        p = next;
      }
    }
    expect(nearest(objs, p.x, p.y)).toMatchObject({ kind: "shelf", i: 0 });
  });

  it("walks straight when nothing is in the way, and to the nearest open spot when the goal is a wall", () => {
    expect(findPath({ x: 104, y: 120 }, { x: 104, y: 66 }, walls, ROOM)).toEqual([{ x: 104, y: 66 }]);
    const way = findPath(ROOM_START, { x: 60, y: 88 }, walls, ROOM)!; // inside the left crate
    const end = way[way.length - 1];
    expect(hits(end.x, end.y)).toBe(false);
    expect(Math.hypot(end.x - 60, end.y - 88)).toBeLessThan(16);
  });

  it("comes out in front of the barn, on open ground", () => {
    expect(BARN_DOOR_OUT.y).toBeGreaterThan(BARN.y + BARN.h);
    expect(moveFeet(BARN_DOOR_OUT.x, BARN_DOOR_OUT.y, 0, 0)).toEqual(BARN_DOOR_OUT);
  });
});

describe("customers on the map", () => {
  it("wait on open ground, and standing at their side talks to them, not to what is near", () => {
    const objs = [...worldObjects(emptyFarm()), ...NPC_SPOTS.map((s, i) => npcObject(i, s.x, s.y))];
    NPC_SPOTS.forEach((s, i) => {
      const o = npcObject(i, s.x, s.y);
      expect(moveFeet(o.spot.x, o.spot.y, 0, 0)).toEqual(o.spot); // the farmer can stand there
      expect(nearest(objs, o.spot.x, o.spot.y)).toMatchObject({ kind: "npc", i });
    });
    // and they keep out of the way of the farmer's start
    expect(nearest(objs, START.x, START.y)).toMatchObject({ kind: "board" });
  });
});

describe("farm map", () => {
  it("fits every plot and pen the farm can buy on the map, without overlaps", () => {
    const plots = Array.from({ length: START_PLOTS + PLOT_PRICES.length * PLOT_ROW }, (_, i) => plotRect(i));
    const pens = Array.from({ length: START_PENS + PEN_PRICES.length * PEN_PAIR }, (_, i) => landPenRect(i));
    const ponds = Array.from({ length: POND_PRICES.length * POND_PAIR }, (_, i) => pondRect(i));
    for (const r of [...plots, ...pens, ...ponds]) expect(inside(r)).toBe(true);
    const all = [...plots, ...pens, ...ponds, ...solids()];
    const clashes: string[] = [];
    for (let a = 0; a < all.length; a++)
      for (let b = a + 1; b < all.length; b++) {
        const A = all[a];
        const B = all[b];
        if (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y) clashes.push(`${JSON.stringify(A)} × ${JSON.stringify(B)}`);
      }
    expect(clashes).toEqual([]);
  });

  it("puts the race track by the road, clear of trees, walked round once built, reached from the road", () => {
    const walls = solids([], true);
    const house = walls.at(-1)!;
    expect(house.x).toBeGreaterThan(TRACK.x);
    expect(house.y + house.h).toBeLessThanOrEqual(ROAD.y0);
    // nothing else stands on the lot
    for (const w of solids()) expect(w.x < TRACK.x + TRACK.w && w.x + w.w > TRACK.x && w.y < TRACK.y + TRACK.h && w.y + w.h > TRACK.y).toBe(false);
    expect(moveFeet(TRACK_SPOT.x, TRACK_SPOT.y, 0, 0, walls)).toEqual(TRACK_SPOT);
    expect(moveFeet(TRACK_SPOT.x, TRACK_SPOT.y, 0, -30, walls).y).toBeGreaterThan(house.y + house.h - 1);
    expect(findPath(START, TRACK_SPOT, walls, { w: WORLD_W, h: WORLD_H })).not.toBeNull();
    expect(worldObjects(emptyFarm()).some((o) => o.kind === "track")).toBe(true);
  });

  it("lists the buildings and one object per plot and pen", () => {
    const objs = worldObjects(emptyFarm());
    expect(objs.filter((o) => o.kind === "plot")).toHaveLength(START_PLOTS);
    expect(objs.filter((o) => o.kind === "pen")).toHaveLength(START_PENS);
    expect(objs.map((o) => o.kind)).toEqual(expect.arrayContaining(["home", "board", "barn", "shop"]));
  });

  it("starts the farmer on open ground, and every spot can be stood on", () => {
    const walls = solids();
    const free = (x: number, y: number) => moveFeet(x, y, 0, 0, walls);
    expect(free(START.x, START.y)).toEqual(START);
    for (const o of worldObjects(emptyFarm())) expect(moveFeet(o.spot.x, o.spot.y, 0, 0, walls)).toEqual(o.spot);
  });
});

describe("moving", () => {
  it("stops at a building and slides along it", () => {
    const below = { x: BARN.x + BARN.w / 2, y: BARN.y + BARN.h + 6 };
    const up = moveFeet(below.x, below.y, 0, -20);
    expect(up.y).toBe(below.y);
    const slide = moveFeet(below.x, below.y, 5, -20);
    expect(slide).toEqual({ x: below.x + 5, y: below.y });
  });
  it("stays on the map", () => {
    expect(moveFeet(5, 100, -50, 0).x).toBeGreaterThan(0);
    expect(moveFeet(200, WORLD_H - 2, 0, 50).y).toBeLessThan(WORLD_H);
  });
});

describe("reach", () => {
  it("finds the object in reach and the one under a tap", () => {
    const objs = worldObjects(emptyFarm());
    const p = plotRect(2);
    expect(nearest(objs, p.x + 16, p.y + 16)).toMatchObject({ kind: "plot", i: 2 });
    expect(nearest(objs, 640, 120)).toBeNull();
    // the gap between two plots still reaches one of them
    const q = plotRect(0);
    expect(nearest(objs, q.x + q.w + 4, q.y + q.h / 2)).toMatchObject({ kind: "plot" });
    // a building is reached from the path below its door
    expect(nearest(objs, BARN.x + BARN.w / 2, BARN.y + BARN.h + 14)).toMatchObject({ kind: "barn" });
    expect(objectAt(objs, p.x + 1, p.y + 1)).toMatchObject({ kind: "plot", i: 2 });
    expect(objectAt(objs, BARN.x + 10, BARN.y + 10)).toMatchObject({ kind: "barn" });
  });
});

describe("the signposts", () => {
  it("names each building in English, a villager's house with whose it is, once it stands", () => {
    const bare = signposts(emptyFarm()).map((s) => s.title);
    expect(bare).toEqual([SIGNS.home, SIGNS.barn, SIGNS.shop, SIGNS.petshop, SIGNS.office, SIGNS.track, SIGNS.casino]);
    const full = { ...emptyFarm(), village: [{ job: "auto" as const }], grove: 1, groveRest: [false], garden: 1 };
    const signs = signposts(full);
    expect(signs.map((s) => s.title)).toEqual([SIGNS.home, SIGNS.barn, SIGNS.shop, SIGNS.petshop, SIGNS.office, SIGNS.track, SIGNS.casino, SIGNS.street, SIGNS.orchard, SIGNS.garden]);
    expect(signs.find((s) => s.title === SIGNS.garden)?.sub).toBe("Tom's house");
  });

  it("stands each one in front of its building, on open ground off the road, clear of the door", () => {
    const full = { ...emptyFarm(), village: [{ job: "auto" as const }, { job: "auto" as const }, { job: "auto" as const }], grove: 2, groveRest: [false, false], garden: 1 };
    const walls = solids([0, 1, 2, 3, 4, 5], true, true);
    for (const s of signposts(full)) {
      expect(moveFeet(s.x, s.y, 0, 0, walls)).toEqual({ x: s.x, y: s.y });
      expect(s.y < ROAD.y0 || s.y > ROAD.y1 + 8).toBe(true);
    }
    for (let i = 0; i < HOUSE_LOTS.length; i++) {
      const d = houseDoor(i);
      const s = signposts(full)[7 + i];
      expect(Math.abs(s.x - d.x)).toBeGreaterThan(12);
    }
  });
});
