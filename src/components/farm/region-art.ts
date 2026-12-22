/**
 * The lands beyond the farm, drawn: each one's ground painted once (grass or sand, its trails, its water, the bridge
 * or the pier), its scenery as pictures standing on their feet, and what moves on it each frame: the stream and
 * the sea, birds over the beach, crabs on the sand, leaves drifting down in the wood.
 */
import type { RegionId } from "@/content/regions";
import { dunesAt, regionMap, RIM, shoreAt, streamAt, type Prop, type PropKind } from "@/lib/farm-regions";
import type { SceneryKind } from "@/lib/farm-world";
import { drawShadow, fillPx, INK, sceneryOf, type Scenic } from "./pixel-art";
import type { SheetArt } from "./sheet-art";

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export interface RegionArt {
  key: unknown;
  /** the ground, a map pixel a pixel, from RIM past the map's top-left edge to RIM past its bottom-right */
  ground: HTMLCanvasElement;
  /** the scenery, from the top of the map down */
  props: (Prop & { art: Scenic })[];
}

const PROP_SHADOW: Partial<Record<PropKind, number>> = { oak: 34, cabin: 52, palm: 12, palm2: 12, boulder: 20, barnacles: 18, log: 26, driftwood: 22, rowboat: 30, campfire: 0, umbrella: 0, sandcastle: 18, crate: 14, mushstump: 16, fern: 0, tent: 0, rack: 30, anvil: 18, dummy: 10, armorstand: 10, potionstall: 26, banner: 8, barrels: 22 };
/** a land's own thing as drawn: its picture at half size, standing on its bottom row */
export function propArt(kind: PropKind, sheet: SheetArt): Scenic | null {
  const img = sheet.regions.things[kind];
  if (!img) return null;
  const w = img.width / 2;
  const h = img.height / 2;
  return { img, w, h, ax: w / 2, ay: h - 1, shadow: PROP_SHADOW[kind] ?? 0 };
}

const cache = new Map<RegionId, RegionArt>();
export function regionArt(id: RegionId, sheet: SheetArt | null): RegionArt {
  const land = sheet?.land ?? null;
  const known = cache.get(id);
  if (known && known.key === sheet) return known;
  const m = regionMap(id);
  const props: RegionArt["props"] = [];
  m.props.forEach((p, i) => {
    const art = isScenery(p.kind) ? sceneryOf(p.kind, i + 3, land) : sheet ? propArt(p.kind, sheet) : null;
    if (art) props.push({ ...p, art });
  });
  props.sort((a, b) => a.y - b.y);
  const art: RegionArt = { key: sheet, ground: id === "forest" ? forestGround() : beachGround(), props };
  cache.set(id, art);
  return art;
}
const SCENERY_KINDS = new Set(["tree", "pine", "apple", "bush", "rock", "stump", "hay"]);
const isScenery = (k: Prop["kind"]): k is SceneryKind => SCENERY_KINDS.has(k);

/** a canvas for a land's ground and its rim, a map pixel a pixel, drawn on in map pixels (0, 0 the map's corner) */
function canvasFor(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w + RIM * 2;
  c.height = h + RIM * 2;
  const ctx = c.getContext("2d")!;
  ctx.translate(RIM, RIM);
  ctx.imageSmoothingEnabled = false;
  return { c, ctx, x0: -RIM, y0: -RIM, x1: w + RIM, y1: h + RIM };
}
/** a trail along a line of points: its darker edge, then the dirt, then pebbles */
function trail(ctx: CanvasRenderingContext2D, pts: [number, number][], w: number, edge: string, dirt: string, pebble: string) {
  const stamp = (r: number, col: string) => {
    ctx.fillStyle = col;
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1];
      const [bx, by] = pts[k];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
      for (let s = 0; s <= n; s++) {
        const x = ax + ((bx - ax) * s) / n;
        const y = ay + ((by - ay) * s) / n;
        // a round stamp, row by row, so the trail's edges and bends are smooth
        for (let dy = -Math.ceil(r * 0.8); dy <= Math.ceil(r * 0.8); dy++) {
          const half = Math.round(r * Math.sqrt(Math.max(0, 1 - (dy / (r * 0.8 + 0.5)) ** 2)));
          ctx.fillRect(Math.round(x) - half, Math.round(y) + dy, half * 2, 1);
        }
      }
    }
  };
  stamp(w / 2 + 1, edge);
  stamp(w / 2, dirt);
  ctx.fillStyle = pebble;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1];
    const [bx, by] = pts[k];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5);
    for (let s = 0; s < n; s++) {
      const x = ax + ((bx - ax) * s) / n + (hash(s, k) - 0.5) * (w - 4);
      const y = ay + ((by - ay) * s) / n + (hash(k, s) - 0.5) * (w * 0.6);
      ctx.fillRect(Math.round(x), Math.round(y), hash(s, k + 9) > 0.6 ? 2 : 1, 1);
    }
  }
}
/** grass: a colour with tufts and specks of others */
function grass(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, base: string, tuft: string[], speck: string) {
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, w, h);
  for (let y = y0; y < y0 + h; y += 2)
    for (let x = x0; x < x0 + w; x += 2) {
      const n = hash(x, y);
      if (n > 0.9) {
        ctx.fillStyle = tuft[Math.floor(hash(y, x) * tuft.length)];
        ctx.fillRect(x, y, 1, 2);
      } else if (n < 0.025) {
        ctx.fillStyle = speck;
        ctx.fillRect(x, y, 1, 1);
      }
    }
}
/** an oval of water with a muddy bank round it */
function pond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const oval = (dx: number, col: string) => {
    ctx.fillStyle = col;
    for (let yy = -h / 2 - dx; yy <= h / 2 + dx; yy++) {
      const half = (w / 2 + dx) * Math.sqrt(Math.max(0, 1 - (yy / (h / 2 + dx)) ** 2));
      ctx.fillRect(Math.round(x + w / 2 - half), Math.round(y + h / 2 + yy), Math.round(half * 2), 1);
    }
  };
  oval(3, "#8c7448");
  oval(1, "#2f6fa8");
  oval(0, "#3f8fd0");
  oval(-6, "#4a9ddc");
  ctx.fillStyle = "#9fd4f5";
  for (let k = 0; k < 14; k++) ctx.fillRect(Math.round(x + 14 + hash(k, 3) * (w - 28)), Math.round(y + 10 + hash(3, k) * (h - 20)), 3, 1);
  // lily pads
  for (let k = 0; k < 5; k++) {
    const px = Math.round(x + 18 + hash(k, 7) * (w - 36));
    const py = Math.round(y + 12 + hash(7, k) * (h - 24));
    ctx.fillStyle = "#2e7d32";
    ctx.fillRect(px - 3, py - 2, 6, 4);
    ctx.fillStyle = "#4caf50";
    ctx.fillRect(px - 2, py - 2, 4, 3);
    if (k % 2 === 0) {
      ctx.fillStyle = "#ff9ec7";
      ctx.fillRect(px, py - 2, 2, 2);
    }
  }
}

function forestGround(): HTMLCanvasElement {
  const m = regionMap("forest");
  const { c, ctx, x0, y0, x1, y1 } = canvasFor(m.w, m.h);
  const W = x1 - x0;
  const H = y1 - y0;
  grass(ctx, x0, y0, W, H, "#62ad49", ["#4f9a3e", "#55a043", "#73bd57"], "#9ad977");
  // past the edge, the deep wood's shade on the ground
  ctx.fillStyle = "rgba(20,60,20,0.18)";
  ctx.fillRect(x0, y0, W, -y0);
  ctx.fillRect(x0, m.h, W, y1 - m.h);
  ctx.fillRect(x0, 0, -x0, m.h);
  ctx.fillRect(m.w, 0, x1 - m.w, m.h);
  // fallen needles and leaves
  for (let k = 0; k < 9000; k++) {
    const x = Math.round(x0 + hash(k, 1) * W);
    const y = Math.round(y0 + hash(1, k) * H);
    ctx.fillStyle = ["#8a6a3a", "#a5823f", "#6e8f3a"][k % 3];
    ctx.fillRect(x, y, hash(k, 2) > 0.5 ? 2 : 1, 1);
  }
  // wild flowers in clumps
  for (let k = 0; k < 420; k++) {
    const x = Math.round(hash(k, 13) * m.w);
    const y = Math.round(hash(13, k) * m.h);
    const col = ["#ffffff", "#ffd23f", "#b48cff", "#ff8fb1"][k % 4];
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = "#2f7d2f";
      ctx.fillRect(x + j * 2 - 2, y + (j % 2), 1, 2);
      ctx.fillStyle = col;
      ctx.fillRect(x + j * 2 - 2, y + (j % 2) - 1, 1, 1);
    }
  }
  for (const t of m.trails) trail(ctx, t.points, t.w, "#a88552", "#c9a46a", "#b08a55");
  // the stream: a muddy bank, the water darker at its edges, light running down its middle
  for (let y = y0; y < y1; y++) {
    const cx = streamAt(y);
    ctx.fillStyle = "#8c7448";
    ctx.fillRect(Math.round(cx - 20), y, 40, 1);
    ctx.fillStyle = "#2f6fa8";
    ctx.fillRect(Math.round(cx - 17), y, 34, 1);
    ctx.fillStyle = "#3f8fd0";
    ctx.fillRect(Math.round(cx - 15), y, 30, 1);
    ctx.fillStyle = "#4a9ddc";
    ctx.fillRect(Math.round(cx - 8), y, 16, 1);
  }
  // stones along the banks
  for (let y = y0 + 4; y < y1; y += 9) {
    const cx = streamAt(y);
    const side = hash(y, 5) > 0.5 ? 1 : -1;
    ctx.fillStyle = "#7d8a8f";
    ctx.fillRect(Math.round(cx + side * (18 + hash(5, y) * 3)), y, 3, 2);
    ctx.fillStyle = "#a9b5ba";
    ctx.fillRect(Math.round(cx + side * (18 + hash(5, y) * 3)), y, 2, 1);
  }
  const [pondBox] = m.water.slice(-1);
  pond(ctx, pondBox.x, pondBox.y, pondBox.w, pondBox.h);
  return c;
}

/** the decks over the water, drawn over the ground each frame (the drawn bridge is finer than a map pixel) */
export function drawDecks(ctx: CanvasRenderingContext2D, id: RegionId, sheet: SheetArt | null) {
  const m = regionMap(id);
  if (id === "beach") return;
  const bridge = m.decks[0];
  const img = sheet?.regions.things.bridge;
  if (img) {
    const w = bridge.w + 6;
    const h = Math.round((img.height / img.width) * w);
    ctx.drawImage(img, Math.round(bridge.x + bridge.w / 2 - w / 2), Math.round(bridge.y + bridge.h - h + 6), w, h);
  } else {
    fillPx(ctx, INK, bridge.x, bridge.y, bridge.w, bridge.h);
    fillPx(ctx, "#9c6a3a", bridge.x + 1, bridge.y + 1, bridge.w - 2, bridge.h - 2);
  }
}

/** the ground in view, and past the rim (on a very big screen zoomed out) the land's colours on */
export function drawRegionGround(ctx: CanvasRenderingContext2D, id: RegionId, art: RegionArt, view: { x: number; y: number; w: number; h: number }) {
  const m = regionMap(id);
  const vx0 = Math.floor(view.x) - 1;
  const vy0 = Math.floor(view.y) - 1;
  const vx1 = Math.ceil(view.x + view.w) + 1;
  const vy1 = Math.ceil(view.y + view.h) + 1;
  if (vx0 < -RIM || vy0 < -RIM || vx1 > m.w + RIM || vy1 > m.h + RIM) {
    if (id === "forest") {
      ctx.fillStyle = "#4f8f3c";
      ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    } else {
      ctx.fillStyle = "#5f9e45";
      ctx.fillRect(vx0, vy0, vx1 - vx0, 60 - vy0);
      ctx.fillStyle = "#f2d79b";
      ctx.fillRect(vx0, 60, vx1 - vx0, 700);
      ctx.fillStyle = "#2a72b8";
      ctx.fillRect(vx0, 760, vx1 - vx0, vy1 - 760);
    }
  }
  const x0 = Math.max(-RIM, vx0);
  const y0 = Math.max(-RIM, vy0);
  const x1 = Math.min(m.w + RIM, vx1);
  const y1 = Math.min(m.h + RIM, vy1);
  if (x1 > x0 && y1 > y0) ctx.drawImage(art.ground, x0 + RIM, y0 + RIM, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
}

function beachGround(): HTMLCanvasElement {
  const m = regionMap("beach");
  const { c, ctx, x0, y0, x1, y1 } = canvasFor(m.w, m.h);
  const W = x1 - x0;
  // sand all over, then the grass along the top, ragged where it meets the dunes
  grass(ctx, x0, 0, W, y1, "#f2d79b", ["#e3c27f", "#e8c98a"], "#fbe8bd");
  for (let x = x0; x < x1; x++) {
    const edge = dunesAt(x);
    grass(ctx, x, y0, 1, edge - y0, "#7cc459", ["#6fbd4f", "#5aa83f"], "#9ad977");
    ctx.fillStyle = "#5aa83f";
    ctx.fillRect(x, edge, 1, 1);
    // tufts of beach grass on the dunes below
    if (hash(x, 7) > 0.93) {
      const y = edge + 6 + Math.round(hash(7, x) * 40);
      ctx.fillStyle = "#8fbf5a";
      ctx.fillRect(x, y - 3, 1, 3);
      ctx.fillRect(x + 2, y - 2, 1, 2);
      ctx.fillStyle = "#6f9f3a";
      ctx.fillRect(x + 1, y - 4, 1, 4);
    }
  }
  // above the map, the wood's shade
  ctx.fillStyle = "rgba(20,60,20,0.18)";
  ctx.fillRect(x0, y0, W, -y0);
  for (const t of m.trails) trail(ctx, t.points, t.w, "#d8b57a", "#e6c88e", "#cfab70");
  // shells and pebbles strewn on the sand
  for (let k = 0; k < 900; k++) {
    const x = Math.round(x0 + hash(k, 31) * W);
    const y = Math.round(110 + hash(31, k) * 620);
    if (y > shoreAt(x) - 16) continue;
    ctx.fillStyle = ["#ffffff", "#f7b7a3", "#c9b28a", "#e9e2d0"][k % 4];
    ctx.fillRect(x, y, 2, 1);
  }
  // the wet sand along the water, then the sea: shallow and light near the shore, deeper further out
  const bands = ["#7fd3ee", "#5cc3e8", "#45b0e0", "#3a9bd6", "#2f86c8", "#2a72b8"];
  for (let x = x0; x < x1; x++) {
    const shore = shoreAt(x);
    ctx.fillStyle = "#dcbc7c";
    ctx.fillRect(x, shore - 14, 1, 14);
    bands.forEach((col, k) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, shore + k * 34, 1, k === bands.length - 1 ? y1 - shore - k * 34 : 34);
    });
  }
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let k = 0; k < 900; k++) {
    const x = Math.round(x0 + hash(k, 21) * W);
    const y = Math.round(shoreAt(x) + 10 + hash(21, k) * (y1 - shoreAt(x) - 12));
    ctx.fillRect(x, y, 3, 1);
  }
  // the tide pools and the lagoon
  for (const pool of m.water.filter((r) => r.w > 8)) pond(ctx, pool.x, pool.y, pool.w, pool.h);
  // the piers: planks across, darker seams, posts down each side into the water
  for (const p of m.decks) {
    fillPx(ctx, INK, p.x - 1, p.y - 1, p.w + 2, p.h + 2);
    for (let y = p.y; y < p.y + p.h; y += 4) {
      fillPx(ctx, hash(y, p.x) > 0.5 ? "#b07a44" : "#a06c3a", p.x, y, p.w, 3);
      fillPx(ctx, "#6b4424", p.x, y + 3, p.w, 1);
    }
    for (let y = p.y + 6; y < p.y + p.h; y += 22)
      for (const x of [p.x - 3, p.x + p.w]) {
        fillPx(ctx, INK, x - 1, y - 1, 5, 6);
        fillPx(ctx, "#7a4f2a", x, y, 3, 4);
      }
  }
  return c;
}

/** what moves in a land each frame: the stream's light running down, the sea's foam rolling in, birds and crabs */
export function drawRegionLife(ctx: CanvasRenderingContext2D, id: RegionId, t: number, view: { x: number; y: number; w: number; h: number }, night: boolean) {
  const m0 = regionMap(id);
  if (id === "forest") {
    // glints running down the stream
    const span = m0.h + RIM * 2;
    for (let k = 0; k < 120; k++) {
      const y = (((k * 37 + t / 30) % span) + span) % span - RIM;
      if (y < view.y - 4 || y > view.y + view.h + 4) continue;
      const x = streamAt(y) + Math.sin(k * 1.7) * 9;
      fillPx(ctx, "#cfeaff", Math.round(x), Math.round(y), k % 3 === 0 ? 3 : 2, 1);
    }
    // leaves drifting down
    if (!night)
      for (let k = 0; k < 14; k++) {
        const x = view.x + ((k * 97 + t / 60) % (view.w + 40)) - 20 + Math.sin(t / 700 + k) * 8;
        const y = view.y + ((k * 61 + t / 25) % (view.h + 20)) - 10;
        fillPx(ctx, ["#c8892e", "#e0a63a", "#8fae3a"][k % 3], Math.round(x), Math.round(y), 2, 1);
      }
    return;
  }
  // the sea: foam rolling up the sand and back, glints on the water, gulls overhead, crabs scuttling sideways
  const m = m0;
  for (let x = Math.floor(view.x / 2) * 2; x < view.x + view.w; x += 2) {
    const reach = Math.sin(t / 900 + x / 40) * 3 + Math.sin(t / 1300 + x / 17) * 1.5;
    const y = Math.round(shoreAt(x) - 2 + reach);
    ctx.globalAlpha = 0.85;
    fillPx(ctx, "#ffffff", x, y, 2, 2);
    ctx.globalAlpha = 0.4;
    fillPx(ctx, "#ffffff", x, y + 4 + Math.round(Math.sin(t / 500 + x / 9)), 2, 1);
  }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 90; k++) {
    const x = (k * 113 + t / 80) % m.w;
    const y = shoreAt(x) + 14 + ((k * 47) % (m.h + RIM - shoreAt(x) - 18));
    if (Math.floor(t / 300 + k) % 3) fillPx(ctx, "#e8f7ff", Math.round(x), Math.round(y), 3, 1);
  }
  if (!night) {
    for (let k = 0; k < 8; k++) {
      const gx = ((t / (40 + (k % 3) * 9) + k * 300) % (m.w + 80)) - 40;
      const gy = 150 + (k % 4) * 140 + Math.sin(t / 900 + k) * 20;
      const up = Math.floor(t / 180 + k) % 2 === 0;
      fillPx(ctx, "#ffffff", Math.round(gx), Math.round(gy), 2, 1);
      fillPx(ctx, "#ffffff", Math.round(gx - 3), Math.round(gy - (up ? 1 : 0)), 3, 1);
      fillPx(ctx, "#ffffff", Math.round(gx + 2), Math.round(gy - (up ? 1 : 0)), 3, 1);
      fillPx(ctx, "#6b6b6b", Math.round(gx - 4), Math.round(gy - (up ? 2 : 0)), 1, 1);
      fillPx(ctx, "#6b6b6b", Math.round(gx + 5), Math.round(gy - (up ? 2 : 0)), 1, 1);
    }
    for (let k = 0; k < 10; k++) {
      const hx = 120 + k * 190;
      const home = [hx, shoreAt(hx) - 24 - (k % 2) * 30];
      const cx = Math.round(home[0] + Math.sin(t / 1100 + k * 2) * 26);
      const cy = Math.round(home[1] + Math.sin(t / 2300 + k) * 3);
      const step = Math.floor(t / 120) % 2;
      drawShadow(ctx, cx, cy + 1, 6);
      fillPx(ctx, INK, cx - 4, cy - 4, 8, 4);
      fillPx(ctx, "#e2553a", cx - 3, cy - 3, 6, 2);
      fillPx(ctx, "#ff8a5c", cx - 2, cy - 3, 4, 1);
      fillPx(ctx, INK, cx - 2, cy - 6, 1, 2);
      fillPx(ctx, INK, cx + 1, cy - 6, 1, 2);
      fillPx(ctx, "#e2553a", cx - 6, cy - 5 + step, 2, 2);
      fillPx(ctx, "#e2553a", cx + 4, cy - 5 + (1 - step), 2, 2);
      fillPx(ctx, INK, cx - 4 + step, cy, 1, 1);
      fillPx(ctx, INK, cx + 3 - step, cy, 1, 1);
    }
  }
}

/** a find lying on the ground: bobbing a little, with a glint now and then */
export function drawFind(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement | undefined, x: number, y: number, t: number, k: number) {
  const bob = Math.sin(t / 400 + k) > 0.6 ? 1 : 0;
  drawShadow(ctx, x, y, 7);
  if (img) ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height - bob), img.width, img.height);
  else fillPx(ctx, "#ffd23f", x - 2, y - 5 - bob, 4, 4);
  const g = (t / 900 + k * 0.37) % 1;
  if (g < 0.18) {
    const a = 1 - g / 0.18;
    ctx.globalAlpha = a;
    fillPx(ctx, "#ffffff", Math.round(x + 5), Math.round(y - 14), 1, 3);
    fillPx(ctx, "#ffffff", Math.round(x + 4), Math.round(y - 13), 3, 1);
    ctx.globalAlpha = 1;
  }
}
