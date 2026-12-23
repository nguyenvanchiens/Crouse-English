/**
 * The weapon in the farmer's hand, drawn from its own picture (public/battle/weapon-<id>[-tier].png, so every tier
 * shows) and moved in code: held up at rest, bobbing as they walk, and each weapon's own blow: the sword's sweep, the
 * axe raised behind and brought down, the spear drawn back and thrust, the staff lifted and pointed. The bow has its
 * own drawn frames and is not drawn here.
 */
import type { WeaponId } from "@/content/battle";
import { plusGlow } from "@/content/forge";

type Facing = "down" | "up" | "left" | "right";
type Rgb = readonly [number, number, number];

const pics = new Map<string, HTMLImageElement>();
/** a weapon's picture, loaded the first time it is asked for (null until it has arrived) */
function pic(id: WeaponId, tier: number): HTMLImageElement | null {
  const key = `${id}-${tier}`;
  let img = pics.get(key);
  if (!img) {
    if (typeof window === "undefined") return null;
    img = new Image();
    img.src = `/battle/weapon-${id}${tier > 1 ? `-${tier}` : ""}.png`;
    pics.set(key, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

const crisps = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
/**
 * A pixel picture blown up eight times, each of its pixels a sharp block. Turned and drawn smoothly it keeps its
 * pixels and loses the broken, stepped look a small pixel picture gets when it is turned (a thin shaft of one pixel
 * turned flat falls apart into a row of beads).
 */
export function crisp(img: HTMLImageElement): CanvasImageSource {
  let c = crisps.get(img);
  if (!c) {
    c = document.createElement("canvas");
    c.width = img.naturalWidth * 8;
    c.height = img.naturalHeight * 8;
    const g = c.getContext("2d");
    if (!g) return img;
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, c.width, c.height);
    crisps.set(img, c);
  }
  return c;
}
const straights = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
/** how many rows the straightened strip has (the diagonals and the rows between them) */
const STRIP = 13;
/**
 * A long weapon drawn corner to corner (the spear) laid out straight: each of its diagonals read off as a row, so the
 * shaft is a clean line along the strip, not a staircase. Every pixel near the middle diagonal lands on the strip:
 * the rows on the diagonals and the rows between them. The strip's pixels are half as tall as they are long; it is
 * blown up like crisp() so it can be turned.
 */
function straight(img: HTMLImageElement): CanvasImageSource {
  let c = straights.get(img);
  if (!c) {
    const n = img.naturalWidth;
    const src = document.createElement("canvas");
    src.width = n;
    src.height = n;
    const g0 = src.getContext("2d", { willReadFrequently: true });
    const strip = document.createElement("canvas");
    strip.width = n;
    strip.height = STRIP;
    const g1 = strip.getContext("2d");
    c = document.createElement("canvas");
    c.width = n * 8;
    c.height = STRIP * 8;
    const g = c.getContext("2d");
    if (!g0 || !g1 || !g) return crisp(img);
    g0.drawImage(img, 0, 0);
    const from = g0.getImageData(0, 0, n, n).data;
    const row = g1.createImageData(n, STRIP);
    const half = (STRIP - 1) / 2;
    for (let k = 0; k < n; k++)
      for (let r = -half; r <= half; r++) {
        const even = r % 2 === 0;
        const x = even ? k + r / 2 : k + (r + 1) / 2;
        const y = even ? n - 1 - k + r / 2 : n - 1 - k + (r - 1) / 2;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const i = (y * n + x) * 4;
        const o = ((r + half) * n + k) * 4;
        for (let q = 0; q < 4; q++) row.data[o + q] = from[i + q];
      }
    g1.putImageData(row, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(strip, 0, 0, c.width, c.height);
    straights.set(img, c);
  }
  return c;
}
/** an angle brought within half a turn either way */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** how long each weapon's blow takes, in milliseconds */
export const BLOW_MS: Record<WeaponId, number> = { sword: 230, axe: 330, spear: 250, staff: 300, bow: 330 };
/** how big each weapon's picture is drawn (its square, in map pixels) */
const SIZE: Record<WeaponId, number> = { sword: 15, axe: 16, spear: 22, staff: 19, bow: 16 };
/** the light each weapon's blow leaves, by tier */
export const TRAIL: Record<WeaponId, readonly Rgb[]> = {
  sword: [[230, 240, 255], [150, 210, 255], [255, 140, 50]],
  axe: [[255, 220, 150], [200, 210, 230], [255, 200, 70]],
  spear: [[255, 240, 190], [140, 200, 255], [255, 190, 80]],
  staff: [[200, 150, 255], [120, 220, 255], [210, 120, 255]],
  bow: [[255, 255, 255], [255, 255, 255], [255, 255, 255]],
};
/** where the hand is from the feet, and which way the weapon points at rest, for each facing */
const HAND: Record<Facing, { x: number; y: number; rest: number; behind: boolean }> = {
  down: { x: -6, y: -10, rest: -1.95, behind: false },
  up: { x: 6, y: -11, rest: -1.2, behind: true },
  right: { x: 3, y: -10, rest: -1.05, behind: false },
  left: { x: -3, y: -10, rest: -2.1, behind: false },
};
const ease = (p: number) => 1 - (1 - p) * (1 - p);

/**
 * The weapon's angle and the hand's push at p (0 to 1) of a blow aimed at ang, and the light it leaves. A blow to the
 * left is the mirror of one to the right, so a blade always comes down over the top and across.
 */
function pose(id: WeaponId, p: number, ang: number, rest: number) {
  const side = Math.cos(ang) < -0.3 ? -1 : 1;
  const up = Math.sin(ang) < -0.7;
  if (id === "sword") {
    // a sweep across the aim, over the top first, fast at first
    const at = (q: number) => ang + side * (-1.9 + 3.3 * ease(q));
    return { a: at(p), push: 3 * Math.sin(p * Math.PI), from: at(Math.max(0, p - 0.35)), trail: p > 0.05 && p < 0.85 };
  }
  if (id === "axe") {
    // raised far back over the head, then brought down hard past the aim (facing away: swung over the head)
    const top = rest + wrap(ang - side * (up ? 1.7 : 2.5) - rest);
    const swing = side * (up ? 3 : 3.2);
    if (p < 0.38) return { a: rest + (top - rest) * ease(p / 0.38), push: -2 * (p / 0.38), from: 0, trail: false };
    const q = (p - 0.38) / 0.62;
    const at = (k: number) => top + swing * ease(Math.max(0, Math.min(1, k)));
    return { a: at(q * 1.6), push: 4 * Math.sin(Math.min(1, q * 1.6) * Math.PI * 0.5) * (1 - q * 0.5), from: at(q * 1.6 - 0.45), trail: q < 0.75 };
  }
  if (id === "spear") {
    // drawn back, then thrust along the aim, then back
    const push = p < 0.25 ? -3 * (p / 0.25) : p < 0.55 ? -3 + 11 * ease((p - 0.25) / 0.3) : 8 * (1 - (p - 0.55) / 0.45);
    return { a: ang, push, from: ang, trail: p > 0.3 && p < 0.7 };
  }
  // the staff: lifted high, then pointed at the aim
  const high = -Math.PI / 2;
  const aim = high + wrap(ang - high);
  const a = p < 0.4 ? rest + (high - rest) * ease(p / 0.4) : high + (aim - high) * ease((p - 0.4) / 0.6);
  return { a, push: p < 0.4 ? 0 : 4 * ease((p - 0.4) / 0.6), from: a, trail: false };
}

/** whether the weapon goes behind the farmer (facing away) */
export const heldBehind = (facing: Facing) => HAND[facing].behind;

/**
 * The weapon in hand, the farmer standing on (x, y): at rest, or `blow.p` of the way (0 to 1) through a blow aimed at
 * blow.ang; a staff's tip (and a weapon of the third tier) shines.
 */
export function drawHeld(
  ctx: CanvasRenderingContext2D,
  id: WeaponId,
  tier: number,
  x: number,
  y: number,
  facing: Facing,
  t: number,
  walking: boolean,
  blow: { p: number; ang: number } | null,
  plus = 0,
) {
  const img = pic(id, tier);
  if (!img || id === "bow") return;
  const hand = HAND[facing];
  const bob = walking ? Math.round(Math.sin(t / 90)) : Math.sin(t / 400) * 0.5;
  let a = hand.rest + Math.sin(t / 500) * 0.04;
  let push = 0;
  let from = a;
  let trail = false;
  if (blow) ({ a, push, from, trail } = pose(id, blow.p, blow.ang, hand.rest));
  const aim = blow ? blow.ang : a;
  const hx = x + hand.x + Math.cos(aim) * push;
  const hy = y + hand.y + bob + Math.sin(aim) * push * 0.7;
  const size = SIZE[id];
  const len = size * 1.25;
  // a weapon struck from +7 leaves its blow's light in its level's colour
  const rgb = (plus >= 7 ? plusGlow(plus) : null) ?? TRAIL[id][Math.max(0, Math.min(2, tier - 1))];
  // the light of the blow: a crescent between where the blade was and where it is (the sword, the axe), a streak (the spear)
  if (blow && trail) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (id === "spear") {
      const g = ctx.createLinearGradient(hx, hy, hx + Math.cos(a) * len * 1.6, hy + Math.sin(a) * len * 1.6);
      g.addColorStop(0, `rgba(${rgb.join(",")},0)`);
      g.addColorStop(1, `rgba(${rgb.join(",")},0.85)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(a) * len * 1.6, hy + Math.sin(a) * len * 1.6);
      ctx.stroke();
    } else {
      const lo = Math.min(from, a);
      const hi = Math.max(from, a);
      const thick = id === "axe" ? 0.55 : 0.4;
      for (const [k, al] of [[1, 0.35], [0.82, 0.7]] as const) {
        ctx.fillStyle = `rgba(${rgb.join(",")},${al})`;
        ctx.beginPath();
        ctx.arc(hx, hy, len * k + 2, lo, hi);
        ctx.arc(hx, hy, len * k * (1 - thick), hi, lo, true);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hx, hy, len * 0.82 + 2, lo + (hi - lo) * 0.3, hi);
      ctx.stroke();
    }
    ctx.restore();
  }
  // the picture: its blade points up and right, its grip low on the left
  ctx.save();
  ctx.translate(Math.round(hx * 2) / 2, Math.round(hy * 2) / 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (id === "spear") {
    // the spear laid straight along its aim: its length is the picture's side times the root of two
    const long = size * Math.SQRT2;
    const wide = ((STRIP * Math.SQRT1_2) / img.naturalWidth) * size;
    ctx.rotate(a);
    ctx.drawImage(straight(img), -long * 0.32, -wide / 2, long, wide);
  } else {
    ctx.rotate(a + Math.PI / 4);
    ctx.drawImage(crisp(img), -size * 0.24, -size * 0.76, size, size);
  }
  ctx.restore();
  // the staff's tip shining as it is raised and pointed; every tier's weapon gleams a little
  const tipX = hx + Math.cos(a) * len * 0.95;
  const tipY = hy + Math.sin(a) * len * 0.95;
  drawPlusGlow(ctx, hx, hy, a, len, plus, t);
  if (id === "staff" || tier === 3) {
    const strong = id === "staff" ? (blow ? 0.5 + 0.5 * Math.sin(blow.p * Math.PI) : 0.35 + 0.1 * Math.sin(t / 200)) : 0.25 + 0.1 * Math.sin(t / 150);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const r = id === "staff" ? 9 + (blow ? 6 * Math.sin(blow.p * Math.PI) : 0) : 7;
    const g = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, r);
    g.addColorStop(0, `rgba(${rgb.join(",")},${strong})`);
    g.addColorStop(1, `rgba(${rgb.join(",")},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(tipX - r, tipY - r, r * 2, r * 2);
    // pointed, the staff's tip flashes: a white heart and four short rays turning
    if (id === "staff" && blow && blow.p > 0.4) {
      const f = Math.sin(((blow.p - 0.4) / 0.6) * Math.PI);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * f})`;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 1.2 + 1.3 * f, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(${rgb.join(",")},${f})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const ra = blow.p * 3 + (k * Math.PI) / 2;
        ctx.moveTo(tipX + Math.cos(ra) * 2.5, tipY + Math.sin(ra) * 2.5);
        ctx.lineTo(tipX + Math.cos(ra) * (3 + 5 * f), tipY + Math.sin(ra) * (3 + 5 * f));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * A weapon struck high at the anvil glowing along its blade, more the higher (blue from +4, violet from +7, gold at
 * +10), with motes rising off it.
 */
export function drawPlusGlow(ctx: CanvasRenderingContext2D, hx: number, hy: number, a: number, len: number, plus: number, t: number) {
  const rgb = plusGlow(plus);
  if (!rgb) return;
  const strong = Math.min(1, 0.35 + (plus - 3) * 0.08) * (0.8 + 0.2 * Math.sin(t / 220));
  ctx.save();
  // the colour laid over as it is, so it reads on bright sand too (added light washes out to white there);
  // then a small bright core added on top, for the shine on dark ground
  for (const [mode, k, grow] of [["source-over", 0.62, 1], ["lighter", 0.3, 0.45]] as const) {
    ctx.globalCompositeOperation = mode;
    for (const [at, r] of [[0.45, 6], [0.8, 7]] as const) {
      const x = hx + Math.cos(a) * len * at;
      const y = hy + Math.sin(a) * len * at;
      const g = ctx.createRadialGradient(x, y, 0, x, y, (r + plus * 0.4) * grow);
      g.addColorStop(0, `rgba(${rgb.join(",")},${k * strong})`);
      g.addColorStop(1, `rgba(${rgb.join(",")},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - 14, y - 14, 28, 28);
    }
  }
  ctx.globalCompositeOperation = "source-over";
  // motes drifting up off the blade
  const motes = plus >= 10 ? 5 : plus >= 7 ? 3 : 2;
  for (let k = 0; k < motes; k++) {
    const ph = (t / 900 + k / motes) % 1;
    const q = 0.3 + ((k * 0.37) % 0.6);
    const x = hx + Math.cos(a) * len * q + Math.sin(t / 300 + k) * 1.5;
    const y = hy + Math.sin(a) * len * q - ph * 9;
    ctx.fillStyle = `rgba(${rgb.join(",")},${(1 - ph) * 0.9})`;
    ctx.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 1, 1);
  }
  ctx.globalCompositeOperation = "lighter";
  // a gleam running up the blade from the grip to the tip, now and then
  const every = plus >= 10 ? 1600 : plus >= 7 ? 2100 : 2700;
  const p = (t % every) / 450;
  if (p < 1) {
    const q = 0.3 + p * 0.75;
    sparkle(ctx, hx + Math.cos(a) * len * q, hy + Math.sin(a) * len * q, 0.6 + 2 * Math.sin(p * Math.PI), [255, 255, 255], 0.95);
  }
  // from +7, sparkles going round the blade, dimmer behind it
  if (plus >= 7) {
    const n = plus >= 10 ? 3 : 2;
    const mx = hx + Math.cos(a) * len * 0.6;
    const my = hy + Math.sin(a) * len * 0.6;
    for (let k = 0; k < n; k++) {
      const o = t / 650 + (k / n) * Math.PI * 2;
      const front = Math.sin(o) > 0;
      sparkle(ctx, mx + Math.cos(o) * 6, my + Math.sin(o) * 2.4, front ? 1.5 : 1, rgb, front ? 0.95 : 0.4);
    }
  }
  // at +10, twinkles coming and going along the blade
  if (plus >= 10) {
    for (let k = 0; k < 2; k++) {
      const slot = Math.floor(t / 380) * 2 + k;
      const ph = (t % 380) / 380;
      const q = 0.35 + ((slot * 37) % 60) / 100;
      const side = ((slot * 13) % 5) - 2;
      sparkle(ctx, hx + Math.cos(a) * len * q - Math.sin(a) * side, hy + Math.sin(a) * len * q + Math.cos(a) * side, 1.8 * Math.sin(ph * Math.PI), [255, 240, 180], Math.sin(ph * Math.PI));
    }
  }
  ctx.restore();
}

/** a small four-pointed sparkle with a white heart */
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: Rgb, a: number) {
  if (r <= 0.05 || a <= 0.02) return;
  ctx.fillStyle = `rgba(${c.join(",")},${a})`;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.3, y - r * 0.3);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.3, y + r * 0.3);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.3, y + r * 0.3);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - r * 0.3, y - r * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.fillRect(x - r * 0.2, y - r * 0.2, r * 0.4, r * 0.4);
}

/**
 * The ground under a farmer whose weapon is struck from +7 lit in its colour: a glow and a ring beating slowly, motes
 * going up off it; at +10 it is gold and brighter, more motes, a sparkle now and then on the ring. Drawn under the
 * farmer, at their feet.
 */
export function drawPlusAura(ctx: CanvasRenderingContext2D, x: number, y: number, plus: number, t: number) {
  const rgb = plus >= 7 ? plusGlow(plus) : null;
  if (!rgb) return;
  const top = plus >= 10;
  const c = rgb.join(",");
  const pulse = 0.75 + 0.25 * Math.sin(t / 350);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.36);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 15);
  g.addColorStop(0, `rgba(${c},${(top ? 0.5 : 0.32) * pulse})`);
  g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-15, -15, 30, 30);
  ctx.strokeStyle = `rgba(${c},${(top ? 0.95 : 0.6) * pulse})`;
  ctx.lineWidth = top ? 1.6 : 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, 10.5 + Math.sin(t / 500) * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  if (top) {
    ctx.strokeStyle = `rgba(255,250,220,${0.5 * pulse})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const n = top ? 7 : 3;
  for (let k = 0; k < n; k++) {
    const p = (t / 1300 + k / n) % 1;
    const px = x + Math.sin(k * 2.4) * 9 + Math.sin(t / 400 + k) * 0.8;
    const py = y + Math.cos(k * 2.4) * 2.5 - p * (top ? 24 : 15);
    ctx.fillStyle = `rgba(${k % 3 === 0 ? "255,255,255" : c},${(1 - p) * 0.9})`;
    ctx.fillRect(Math.round(px * 2) / 2, Math.round(py * 2) / 2, 1, top ? 1.5 : 1);
  }
  if (top) {
    const ph = (t % 900) / 900;
    const o = Math.floor(t / 900) * 2.1;
    sparkle(ctx, x + Math.cos(o) * 10.5, y + Math.sin(o) * 3.8, 2.2 * Math.sin(ph * Math.PI), [255, 236, 150], Math.sin(ph * Math.PI));
  }
  ctx.restore();
}

/** a weapon's picture, for the shots that are the weapon itself (the thrown spear, the spinning axe) */
export function weaponPic(id: WeaponId, tier: number) {
  return pic(id, tier);
}
