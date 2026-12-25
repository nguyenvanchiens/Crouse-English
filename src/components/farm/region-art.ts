/**
 * The lands beyond the farm, drawn: each one's ground painted once (grass or sand, its trails, its water, the bridge
 * or the pier), its scenery as pictures standing on their feet, and what moves on it each frame: the stream and
 * the sea, birds over the beach, crabs on the sand, leaves drifting down in the wood.
 */
import type { RegionId } from "@/content/regions";
import { dunesAt, FROZEN_LAKE, HOT_SPRING, regionMap, RIM, shoreAt, streamAt, type Prop, type PropKind } from "@/lib/farm-regions";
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
    const own = SNOW_THINGS[p.kind];
    let art = isScenery(p.kind) ? sceneryOf(p.kind, i + 3, land) : own ? own(i) : sheet ? propArt(p.kind, sheet) : null;
    // up the peaks, snow lies on all of it but a fire
    if (art && id === "peaks" && !own && p.kind !== "campfire") art = snowy(art);
    if (art) props.push({ ...p, art });
  });
  props.sort((a, b) => a.y - b.y);
  const art: RegionArt = { key: sheet, ground: id === "forest" ? forestGround() : id === "beach" ? beachGround() : peaksGround(), props };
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
  if (id !== "forest") return;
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
    if (id === "forest" || id === "peaks") {
      ctx.fillStyle = id === "forest" ? "#4f8f3c" : "#dfe8f3";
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
  if (id === "peaks") {
    drawPeaksLife(ctx, t);
    return;
  }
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

/* ---- the Snowy Peaks */

/** an oval filled row by row, centred on (cx, cy) */
function oval(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, col: string) {
  ctx.fillStyle = col;
  for (let yy = -Math.ceil(ry); yy <= ry; yy++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2));
    if (half >= 0.5) ctx.fillRect(Math.round(cx - half), Math.round(cy + yy), Math.round(half * 2), 1);
  }
}
const onLake = (x: number, y: number, pad = 0) => ((x - FROZEN_LAKE.x) / (FROZEN_LAKE.rx + pad)) ** 2 + ((y - FROZEN_LAKE.y) / (FROZEN_LAKE.ry + pad)) ** 2 < 1;

function peaksGround(): HTMLCanvasElement {
  const m = regionMap("peaks");
  const { c, ctx, x0, y0, x1, y1 } = canvasFor(m.w, m.h);
  const W = x1 - x0;
  const H = y1 - y0;
  grass(ctx, x0, y0, W, H, "#eef4fb", ["#e1eaf4", "#f9fcff", "#dbe6f2"], "#ffffff");
  // past the edge, the snowy wood's blue shade
  ctx.fillStyle = "rgba(70,95,140,0.10)";
  ctx.fillRect(x0, y0, W, -y0);
  ctx.fillRect(x0, m.h, W, y1 - m.h);
  ctx.fillRect(x0, 0, -x0, m.h);
  ctx.fillRect(m.w, 0, x1 - m.w, m.h);
  // drifts the wind has made: a long soft shadow under a lit ridge
  for (let k = 0; k < 900; k++) {
    const x = Math.round(x0 + hash(k, 41) * W);
    const y = Math.round(y0 + hash(41, k) * H);
    const len = 6 + Math.round(hash(k, 42) * 16);
    ctx.fillStyle = "#d9e4f0";
    ctx.fillRect(x, y, len, 1);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 1, y - 1, len - 2, 1);
  }
  // glitter, a stone poking through, dry grass
  for (let k = 0; k < 3200; k++) {
    const x = Math.round(x0 + hash(k, 43) * W);
    const y = Math.round(y0 + hash(43, k) * H);
    const r = hash(k, 44);
    if (r < 0.72) {
      ctx.fillStyle = r < 0.2 ? "#cfe3ff" : "#ffffff";
      ctx.fillRect(x, y, 1, 1);
    } else if (r < 0.88) {
      ctx.fillStyle = "#8e9cb0";
      ctx.fillRect(x, y + 1, 3, 1);
      ctx.fillStyle = "#b9c6d6";
      ctx.fillRect(x, y, 3, 1);
      ctx.fillStyle = "#f4f8fc";
      ctx.fillRect(x + 1, y - 1, 1, 1);
    } else {
      ctx.fillStyle = "#b5a172";
      ctx.fillRect(x, y - 2, 1, 2);
      ctx.fillRect(x + 2, y - 3, 1, 3);
      ctx.fillStyle = "#8f7d52";
      ctx.fillRect(x + 1, y - 1, 1, 1);
    }
  }
  // the trodden paths: packed snow, the gravel showing through here and there
  for (const t of m.trails) trail(ctx, t.points, t.w, "#bccbdd", "#d3dde9", "#a39886");
  // the frozen lake: a snowy bank, the ice's dark rim, the ice paler towards its middle
  const L = FROZEN_LAKE;
  oval(ctx, L.x, L.y + 2, L.rx + 9, L.ry + 8, "#d4e0ec");
  oval(ctx, L.x, L.y, L.rx + 3, L.ry + 3, "#8fb6d3");
  oval(ctx, L.x, L.y, L.rx + 1, L.ry + 1, "#a6cbe3");
  oval(ctx, L.x, L.y, L.rx, L.ry, "#b5daef");
  oval(ctx, L.x, L.y - 3, L.rx - 18, L.ry - 14, "#c2e3f4");
  oval(ctx, L.x - 20, L.y - 8, L.rx - 80, L.ry - 50, "#cdeaf8");
  // shine across the ice, slanting
  ctx.fillStyle = "#e4f5fd";
  for (let k = 0; k < 70; k++) {
    const sx = L.x + (hash(k, 51) - 0.5) * L.rx * 1.7;
    const sy = L.y + (hash(51, k) - 0.5) * L.ry * 1.7;
    const len = 8 + hash(k, 52) * 26;
    for (let j = 0; j < len; j++) if (onLake(sx + j, sy - j * 0.5, -8)) ctx.fillRect(Math.round(sx + j), Math.round(sy - j * 0.5), 1, 1);
  }
  // cracks wandering over it
  ctx.fillStyle = "#86b0cf";
  for (let k = 0; k < 16; k++) {
    let x = L.x + (hash(k, 61) - 0.5) * L.rx * 1.5;
    let y = L.y + (hash(61, k) - 0.5) * L.ry * 1.5;
    let a = hash(k, 62) * Math.PI * 2;
    for (let j = 0; j < 46; j++) {
      a += (hash(j, k + 63) - 0.5) * 0.9;
      x += Math.cos(a) * 1.4;
      y += Math.sin(a) * 0.8;
      if (!onLake(x, y, -5)) break;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (j % 13 === 7) ctx.fillRect(Math.round(x + 1), Math.round(y + 1), 2, 1);
    }
  }
  // snow blown out onto the ice in little drifts
  for (let k = 0; k < 22; k++) {
    const x = L.x + (hash(k, 65) - 0.5) * L.rx * 1.7;
    const y = L.y + (hash(65, k) - 0.5) * L.ry * 1.7;
    if (!onLake(x, y, -22)) continue;
    const w = 10 + Math.round(hash(k, 66) * 18);
    ctx.fillStyle = "#dbe7f3";
    ctx.fillRect(Math.round(x - w / 2), Math.round(y) + 1, w, 1);
    ctx.fillStyle = "#f4f8fc";
    ctx.fillRect(Math.round(x - w / 2) + 2, Math.round(y) - 1, w - 4, 2);
  }
  // the hot spring: the snow melted round it to wet earth and moss, a ring of stones, the warm blue water
  const S = HOT_SPRING;
  const cx = S.x + S.w / 2;
  const cy = S.y + S.h / 2;
  oval(ctx, cx, cy + 3, S.w / 2 + 22, S.h / 2 + 18, "#d2dde9");
  oval(ctx, cx, cy + 2, S.w / 2 + 17, S.h / 2 + 13, "#8a8578");
  oval(ctx, cx, cy + 2, S.w / 2 + 14, S.h / 2 + 10, "#6f6a5e");
  for (let k = 0; k < 90; k++) {
    const a = hash(k, 71) * Math.PI * 2;
    const r = 0.8 + hash(71, k) * 0.35;
    ctx.fillStyle = k % 3 ? "#6f9a52" : "#8fbf63";
    ctx.fillRect(Math.round(cx + Math.cos(a) * (S.w / 2 + 8) * r), Math.round(cy + 2 + Math.sin(a) * (S.h / 2 + 6) * r), 2, 1);
  }
  oval(ctx, cx, cy, S.w / 2 + 1, S.h / 2 + 1, "#2f8fae");
  oval(ctx, cx, cy, S.w / 2, S.h / 2, "#3fa9c4");
  oval(ctx, cx, cy + 1, S.w / 2 - 4, S.h / 2 - 4, "#5cc2d8");
  oval(ctx, cx - 6, cy - 2, S.w / 2 - 18, S.h / 2 - 12, "#7fd6e6");
  ctx.fillStyle = "#c2f1f8";
  for (let k = 0; k < 12; k++) ctx.fillRect(Math.round(cx - S.w / 3 + hash(k, 73) * (S.w * 0.66)), Math.round(cy - S.h / 4 + hash(73, k) * (S.h / 2)), 4, 1);
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2 + hash(k, 75) * 0.15;
    const x = Math.round(cx + Math.cos(a) * (S.w / 2 + 3));
    const y = Math.round(cy + Math.sin(a) * (S.h / 2 + 3));
    const w = 5 + Math.round(hash(k, 76) * 4);
    ctx.fillStyle = "#4e5664";
    ctx.fillRect(x - w / 2, y - 1, w, 4);
    ctx.fillStyle = "#99a3b1";
    ctx.fillRect(x - w / 2 + 1, y - 1, w - 2, 3);
    ctx.fillStyle = "#c6cdd7";
    ctx.fillRect(x - w / 2 + 1, y - 1, w - 3, 1);
  }
  return c;
}

/** what moves up the peaks: the ice glinting, steam curling off the hot spring, its bubbles (the snow falls over all, later) */
function drawPeaksLife(ctx: CanvasRenderingContext2D, t: number) {
  const L = FROZEN_LAKE;
  for (let k = 0; k < 26; k++) {
    const ph = (t / 1500 + k * 0.37) % 1;
    if (ph > 0.22) continue;
    const x = Math.round(L.x + (hash(k, 81) - 0.5) * L.rx * 1.5);
    const y = Math.round(L.y + (hash(81, k) - 0.5) * L.ry * 1.5);
    if (!onLake(x, y, -6)) continue;
    ctx.globalAlpha = 1 - ph / 0.22;
    fillPx(ctx, "#ffffff", x - 2, y, 5, 1);
    fillPx(ctx, "#ffffff", x, y - 2, 1, 5);
  }
  const S = HOT_SPRING;
  for (let k = 0; k < 14; k++) {
    const ph = (t / 2800 + k / 14) % 1;
    const x = S.x + 16 + hash(k, 83) * (S.w - 32) + Math.sin(t / 650 + k) * 5 * ph;
    const y = S.y + S.h * 0.5 - ph * 54;
    const r = 2 + Math.round(ph * 5);
    ctx.globalAlpha = 0.5 * (1 - ph) * Math.min(1, ph * 6);
    fillPx(ctx, "#ffffff", Math.round(x - r), Math.round(y - r / 2), r * 2, Math.max(2, r));
  }
  for (let k = 0; k < 6; k++) {
    const ph = (t / 900 + k * 0.29) % 1;
    if (ph > 0.5) continue;
    ctx.globalAlpha = 0.9 * (1 - ph * 2);
    const x = Math.round(S.x + 24 + hash(k, 85) * (S.w - 48));
    const y = Math.round(S.y + 16 + hash(85, k) * (S.h - 32));
    const r = ph < 0.25 ? 1 : 2;
    fillPx(ctx, "#e9fbff", x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}

/** snow lying on a picture: a cap under each top edge (past its outline), the rest a little colder */
const snowCache = new WeakMap<object, HTMLCanvasElement>();
function snowy(s: Scenic): Scenic {
  const src = s.img as HTMLCanvasElement;
  let c = snowCache.get(src);
  if (!c) {
    c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const W = c.width;
    const H = c.height;
    const k = Math.max(1, Math.round(W / s.w));
    const solid = (x: number, y: number) => y >= 0 && d[(y * W + x) * 4 + 3] > 120;
    const out = new Uint8ClampedArray(d);
    for (let i = 0; i < out.length; i += 4) {
      if (out[i + 3] === 0) continue;
      out[i] = out[i] * 0.86 + 196 * 0.14;
      out[i + 1] = out[i + 1] * 0.86 + 214 * 0.14;
      out[i + 2] = out[i + 2] * 0.86 + 238 * 0.14;
    }
    for (let x = 0; x < W; x++)
      for (let y = 0; y < H; y++) {
        if (!solid(x, y) || solid(x, y - 1)) continue;
        // past the outline (dark), then the snow
        let top = y;
        while (top < H && top - y < k * 2 && solid(x, top) && d[(top * W + x) * 4] + d[(top * W + x) * 4 + 1] + d[(top * W + x) * 4 + 2] < 190) top++;
        const depth = Math.round((1.6 + hash(Math.floor(x / k), 3) * 1.6) * k);
        for (let j = 0; j < depth && top + j < H && solid(x, top + j); j++) {
          const i = ((top + j) * W + x) * 4;
          const [r, g, b] = j >= depth - k ? [201, 220, 239] : [246, 250, 255];
          out[i] = r;
          out[i + 1] = g;
          out[i + 2] = b;
        }
      }
    img.data.set(out);
    ctx.putImageData(img, 0, 0);
    snowCache.set(src, c);
  }
  return { ...s, img: c };
}

/**
 * A picture made pixel by pixel at twice a map pixel's detail, from a painter asked for each point (in map pixels,
 * 0..w by 0..h; null for clear), with an ink outline a map pixel thick, standing on its bottom row.
 */
function paintThing(w: number, h: number, paint: (x: number, y: number) => string | null, shadow: number): Scenic {
  const W = w * 2;
  const H = h * 2;
  const cols: (string | null)[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cols.push(paint((x + 0.5) / 2, (y + 0.5) / 2));
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? cols[y * W + x] : null);
  const c = document.createElement("canvas");
  c.width = W + 4;
  c.height = H + 4;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = INK;
  for (let y = -2; y < H + 2; y++)
    for (let x = -2; x < W + 2; x++) {
      if (at(x, y)) continue;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && at(x + dx, y + dy)) near = true;
      if (near) ctx.fillRect(x + 2, y + 2, 1, 1);
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const col = at(x, y);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + 2, y + 2, 1, 1);
    }
  return { img: c, w: w + 2, h: h + 2, ax: (w + 2) / 2, ay: h + 1, shadow };
}
const inOval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const nearLine = (x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - u * dx, y - ay - u * dy) < r;
};

/** an igloo of snow blocks, its little tunnel and dark doorway to the front */
function iglooArt(): Scenic {
  return paintThing(
    52,
    32,
    (x, y) => {
      // the doorway, then the tunnel round it, then the dome
      if (inOval(x, y, 26, 32, 5, 8)) return inOval(x, y, 26, 33, 3.4, 6.5) ? "#141a2c" : "#2a3350";
      if (inOval(x, y, 26, 32, 10, 13) && y < 32) {
        if (!inOval(x, y, 26, 32, 8.8, 11.8)) return "#b5c7da";
        return x > 30 ? "#d6e2ee" : "#eef4fb";
      }
      if (!inOval(x, y, 26, 32, 25, 30) || y >= 32) return null;
      const row = Math.floor(y / 5);
      if (y % 5 < 0.6) return "#b5c7da";
      if ((x + row * 4.5) % 9 < 0.6) return "#bfcfe0";
      const n = (x - 26) / 25;
      if (n < -0.25 && y < 14 && (x + row * 4.5) % 9 < 4) return "#ffffff";
      return n > 0.4 || y > 27 ? "#d3e0ee" : "#eef4fb";
    },
    40,
  );
}

/** a snowman some child has made: three balls of snow, coal eyes, a carrot, a red scarf, stick arms and a hat */
function snowfolkArt(seed: number): Scenic {
  const scarf = ["#e0453a", "#3f7fd0", "#2e9e5a", "#d6457e"][seed % 4];
  return paintThing(
    18,
    28,
    (x, y) => {
      if (y >= 1 && y < 3.4 && x > 6 && x < 12) return "#2f3346";
      if (y >= 3.4 && y < 4.4 && x > 4.5 && x < 13.5) return "#2f3346";
      if (inOval(x, y, 9, 7.6, 4, 3.8)) {
        if (Math.hypot(x - 7.4, y - 7) < 0.7 || Math.hypot(x - 10.6, y - 7) < 0.7) return INK;
        if (y > 8 && y < 9.2 && x > 9 && x < 12.5 + (9.2 - y)) return "#f28a2e";
        return x > 11 ? "#d3e0ee" : "#f6f9fd";
      }
      if (y > 10.4 && y < 12.4 && inOval(x, y, 9, 14.6, 5.6, 6)) return y < 11.4 ? scarf : `${scarf}cc`;
      if (x > 11 && x < 12.8 && y > 11 && y < 16) return scarf;
      if (inOval(x, y, 9, 14.6, 5.4, 4.6)) {
        if (Math.hypot(x - 9, y - 14) < 0.7 || Math.hypot(x - 9, y - 16.4) < 0.7) return INK;
        return x > 11.6 ? "#d3e0ee" : "#f6f9fd";
      }
      if (nearLine(x, y, 4, 14, 0.6, 10, 0.55) || nearLine(x, y, 14, 14, 17.4, 10.4, 0.55) || nearLine(x, y, 1.6, 11.2, 0.6, 12.6, 0.5)) return "#7a4a22";
      if (inOval(x, y, 9, 23, 7.6, 5)) return x > 12.4 || y > 26 ? "#d3e0ee" : "#f6f9fd";
      return null;
    },
    14,
  );
}

/** a cluster of ice crystals, lit on their left faces, out of a little drift */
function crystalArt(seed: number): Scenic {
  const tall = seed % 2 === 0;
  const shards: [number, number, number][] = tall
    ? [[4.5, 2, 11], [14, 2.5, 8], [9, 3.2, 0]]
    : [[5, 2.4, 9], [13, 2, 12], [9, 3, 3]];
  return paintThing(
    18,
    24,
    (x, y) => {
      if (y > 21 && inOval(x, y, 9, 24, 9, 3.2)) return y > 23 ? "#d3e0ee" : "#eef4fb";
      for (const [cx, half, top] of shards) {
        const off = Math.abs(x - cx);
        if (off >= half || y < top + off * 1.6 || y > 23) continue;
        if (off < 0.5) return "#eafcff";
        if (y > 19) return x < cx ? "#7ccaf0" : "#3d8fc8";
        return x < cx ? "#bfeeff" : "#5fb6e6";
      }
      return null;
    },
    12,
  );
}

/** a cairn: flat stones piled up by travellers, snow on each */
function cairnArt(): Scenic {
  const stones: [number, number, number, number][] = [[8, 4, 2.8, 2], [7.6, 8, 4, 2.6], [8.6, 12.6, 5.4, 3], [8, 17.6, 7.4, 3.4]];
  return paintThing(
    16,
    21,
    (x, y) => {
      for (const [cx, cy, rx, ry] of stones) {
        if (!inOval(x, y, cx, cy, rx, ry)) continue;
        if (y < cy - ry * 0.35) return "#f4f8fc";
        if (y < cy - ry * 0.1) return "#c9dcef";
        return y > cy + ry * 0.45 ? "#6f7a8c" : x < cx ? "#a9b4c3" : "#8e99aa";
      }
      return null;
    },
    16,
  );
}

/** smooth noise, 0..1, from the hash at whole points eased between them */
function vnoise(x: number, y: number, seed: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const u = ease(x - xi);
  const v = ease(y - yi);
  const a = hash(xi + seed, yi);
  const b = hash(xi + 1 + seed, yi);
  const c = hash(xi + seed, yi + 1);
  const d = hash(xi + 1 + seed, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** the ice cave: a craggy hump of grey rock, snow on its tops and ledges, a dark mouth hung with icicles, blue glowing deep in */
function caveArt(): Scenic {
  const W = 104;
  const H = 66;
  // the hump's top edge: a round back with two crags on it, craggy all along, coming down to the ground at each end
  const rim = (x: number) => {
    const e = Math.sqrt(Math.max(0, 1 - ((x - W / 2) / (W / 2 - 1)) ** 2));
    return H - e * ((H - 2) + (0.5 - vnoise(x / 6, 0.5, 5)) * 9 + 9 * Math.exp(-(((x - W * 0.34) / 11) ** 2)) + 5 * Math.exp(-(((x - W * 0.7) / 9) ** 2)));
  };
  const icicle = (x: number) => 2 + Math.round(hash(Math.floor(x / 2.4), 17) * 6);
  return paintThing(
    W,
    H,
    (x, y) => {
      const top = Math.max(1, rim(x));
      if (y < top) return null;
      // the mouth: dark, darker inside, icicles hanging from its arch, crystals glowing at the back
      if (inOval(x, y, W / 2, H + 2, 19, 32)) {
        const archY = H + 2 - 32 * Math.sqrt(Math.max(0, 1 - ((x - W / 2) / 19) ** 2));
        if (Math.floor(x / 1.2) % 2 === 0 && y < archY + icicle(x) && Math.abs(x - W / 2) < 17) return y < archY + 1.2 ? "#e9fbff" : "#a9e2fb";
        if (inOval(x, y, W / 2 + 3, H - 6, 5, 3)) return "#5fb8e8";
        if (inOval(x, y, W / 2 - 6, H - 4, 2.6, 2)) return "#3f8fc8";
        return inOval(x, y, W / 2, H + 2, 15, 27) ? "#121828" : "#262f48";
      }
      // snow on the tops, thicker on the flatter middle, and drifted along the foot
      const cap = 3 + vnoise(x / 5, 2.5, 21) * 4 + (1 - Math.abs(x - W / 2) / (W / 2)) * 5;
      if (y < top + cap) return y > top + cap - 1.2 ? "#c9dcef" : "#f4f8fc";
      if (y > H - 3 - vnoise(x / 4, 7.5, 23) * 3) return y > H - 1.5 ? "#d3e0ee" : "#e9f0f8";
      // the rock: lit from the top left, cracked, snow lying on its ledges
      if (Math.abs(vnoise(x / 7, y / 5, 11) - 0.5) < 0.03) return "#56617a";
      if (vnoise(x / 9, y / 2.6, 31) > 0.76) return vnoise(x / 9, (y + 1) / 2.6, 31) > 0.76 ? "#eef4fb" : "#c9dcef";
      const v = vnoise(x / 10, y / 7, 3) * 0.6 + vnoise(x / 4, y / 3, 7) * 0.4 + ((W * 0.45 - x) / W) * 0.5 - ((y - top) / H) * 0.3;
      return v > 0.72 ? "#b3bfd0" : v > 0.54 ? "#9eabbf" : v > 0.38 ? "#8995ab" : v > 0.22 ? "#76829a" : "#66718a";
    },
    76,
  );
}

/** a red pennant on a pole, planted on the summit */
function flagArt(): Scenic {
  return paintThing(
    18,
    36,
    (x, y) => {
      if (Math.hypot(x - 2.6, y - 1.6) < 1.4) return "#ffd23f";
      if (x > 2 && x < 3.4 && y > 2.6 && y < 34) return x < 2.7 ? "#c7ccd8" : "#8a8f9c";
      // the pennant, a little wave along it
      const wave = Math.sin(x / 2.4) * 0.8;
      const along = (x - 3.4) / 14;
      if (x >= 3.4 && x < 17.4 && y > 3.5 + along * 4.2 + wave && y < 12.5 - along * 4.2 + wave) return y < 6.4 - along * 1.4 + wave ? "#ff7a5c" : y > 10.2 - along * 3 + wave ? "#a8302a" : "#e0453a";
      if (y > 32 && inOval(x, y, 2.8, 36, 4.4, 3.6)) return y > 34.6 ? "#d3e0ee" : "#f4f8fc";
      return null;
    },
    8,
  );
}

/** the peaks' own things, made in code: each a maker given the prop's place in the list (for its variant) */
const SNOW_THINGS: Partial<Record<Prop["kind"], (seed: number) => Scenic>> = {
  igloo: iglooArt,
  snowfolk: snowfolkArt,
  crystal: crystalArt,
  cairn: cairnArt,
  cave: caveArt,
  flag: flagArt,
};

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
