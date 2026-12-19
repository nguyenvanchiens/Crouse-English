/**
 * The weapon in the farmer's hand, drawn from its own picture (public/battle/weapon-<id>[-tier].png, so every tier
 * shows) and moved in code: held up at rest, bobbing as they walk, and each weapon's own blow: the sword's sweep, the
 * axe raised behind and brought down, the spear drawn back and thrust, the staff lifted and pointed. The bow has its
 * own drawn frames and is not drawn here.
 */
import type { WeaponId } from "@/content/battle";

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

/** the weapon's angle and the hand's push at p (0 to 1) of a blow aimed at ang, and the light it leaves */
function pose(id: WeaponId, p: number, ang: number, rest: number) {
  if (id === "sword") {
    // a sweep across the aim, fast at first
    const a = ang - 1.9 + 3.3 * ease(p);
    return { a, push: 3 * Math.sin(p * Math.PI), from: ang - 1.9 + 3.3 * ease(Math.max(0, p - 0.35)), trail: p > 0.05 && p < 0.85 };
  }
  if (id === "axe") {
    // raised far back, then brought down hard past the aim
    if (p < 0.38) return { a: rest + (ang - 2.5 - rest) * ease(p / 0.38), push: -2 * (p / 0.38), from: 0, trail: false };
    const q = (p - 0.38) / 0.62;
    const a = ang - 2.5 + 3.2 * ease(Math.min(1, q * 1.6));
    return { a, push: 4 * Math.sin(Math.min(1, q * 1.6) * Math.PI * 0.5) * (1 - q * 0.5), from: ang - 2.5 + 3.2 * ease(Math.max(0, q * 1.6 - 0.45)), trail: q < 0.75 };
  }
  if (id === "spear") {
    // drawn back, then thrust far along the aim, then back
    const push = p < 0.25 ? -4 * (p / 0.25) : p < 0.55 ? -4 + 18 * ease((p - 0.25) / 0.3) : 14 * (1 - (p - 0.55) / 0.45);
    return { a: ang, push, from: ang, trail: p > 0.3 && p < 0.7 };
  }
  // the staff: lifted high, then pointed at the aim
  const a = p < 0.4 ? rest + (-Math.PI / 2 - rest) * ease(p / 0.4) : -Math.PI / 2 + (ang - -Math.PI / 2) * ease((p - 0.4) / 0.6);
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
  const rgb = TRAIL[id][Math.max(0, Math.min(2, tier - 1))];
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
  ctx.rotate(a + Math.PI / 4);
  ctx.drawImage(img, -size * 0.24, -size * 0.76, size, size);
  ctx.restore();
  // the staff's tip shining as it is raised and pointed; every tier's weapon gleams a little
  const tipX = hx + Math.cos(a) * len * 0.95;
  const tipY = hy + Math.sin(a) * len * 0.95;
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
    ctx.restore();
  }
}

/** a weapon's picture, for the shots that are the weapon itself (the thrown spear, the spinning axe) */
export function weaponPic(id: WeaponId, tier: number) {
  return pic(id, tier);
}
