/**
 * The weapons' own skills drawn on the canvas: what flies (the sword's wave, the thrown axe, the ice arrow, the
 * phoenix arrow), the giant sword of the sword rain and the golden axe of the titan chop. Drawn sprites from
 * public/battle/fx-<id>.png (cut by scripts/skill-icon-sprites.mjs) when they have loaded, else drawn in code.
 */
import type { Shot } from "@/lib/battle";
import { INK } from "../farm/pixel-art";
import type { Sprite } from "./battle-sheet-art";

/** a spark thrown off: where, its colour, and its drift */
export type Spark = (x: number, y: number, color: string, vx?: number, vy?: number) => void;

/** the drawn sprites, once loaded (each pointing right, or down for the sword) */
export interface SkillSprites {
  wave?: Sprite;
  axe?: Sprite;
  ice?: Sprite;
  phoenix?: Sprite[];
  sword?: Sprite;
  bigaxe?: Sprite;
}
let sprites: SkillSprites = {};

/**
 * The other drawn effects, each at its own point: the ground cracking (the quake, where a giant sword or axe comes
 * down), the iron guard's bubble, the rage's ring of fire and its flames, the meteor (on its rock), the arrow of the
 * arrow rain (on its tip), the spear's beam (from its end), the charge's gust, the flash of a blow, a puff of dust.
 */
const POINTS = {
  crack: [0.5, 0.5],
  shield: [0.5, 0.5],
  flamering: [0.5, 0.5],
  meteor: [0.2, 0.8],
  arrowdown: [0.68, 1],
  beam: [0, 0.5],
  gust: [0.4, 0.5],
  rage: [0.5, 0.95],
  star: [0.5, 0.5],
  dust: [0.5, 0.5],
  "circle-sword": [0.5, 0.5],
  "circle-fire": [0.5, 0.5],
  "circle-dragon": [0.5, 0.5],
  "circle-wind": [0.5, 0.5],
  "circle-arcane": [0.5, 0.5],
  shock: [0.5, 0.5],
} as const;
export type SkillFx = keyof typeof POINTS;
const more: Partial<Record<SkillFx, Sprite>> = {};

/** draws one of those effects w wide (squashed to lie on the ground), turned by ang; false until it has loaded */
export function putSkill(ctx: CanvasRenderingContext2D, id: SkillFx, x: number, y: number, w: number, ang = 0, squash = 1, flip = false) {
  const sp = more[id];
  if (!sp) return false;
  const k = w / sp.w;
  ctx.save();
  // squashed onto the ground first, then turned on it
  ctx.translate(x, y);
  ctx.scale(1, squash);
  if (ang) ctx.rotate(ang);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.w * k, sp.h * k);
  ctx.restore();
  return true;
}
/**
 * A soft light added onto what is under it (so it brightens rather than covers): r across, at most alpha strong, in
 * colour [r, g, b], squashed to lie on the ground.
 */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: readonly [number, number, number], alpha: number, squash = 1) {
  if (alpha <= 0 || r <= 0) return;
  const [R, G, B] = rgb;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x, y);
  ctx.scale(1, squash);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${R},${G},${B},${alpha})`);
  g.addColorStop(0.45, `rgba(${R},${G},${B},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${R},${G},${B},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

/** a bright ring opening out on the ground (u from 0 to 1), drawn in code when the drawn one has not loaded */
export function shockwave(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, u: number, rgb: readonly [number, number, number]) {
  const rr = r * (0.25 + u * 0.95);
  const a = (1 - u) * (1 - u);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = a;
  if (!putSkill(ctx, "shock", x, y, rr * 2.2, 0, 0.55)) {
    ctx.strokeStyle = `rgb(${rgb.join(",")})`;
    ctx.lineWidth = 5 * (1 - u) + 1;
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5 * (1 - u) + 0.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** whether one of those effects has loaded (so the code's own drawing can stand aside) */
export const hasSkill = (id: SkillFx) => !!more[id];
let loading = false;
/** starts loading the drawn effects (once a page); each one is used as soon as it arrives */
export function loadSkillArt() {
  if (loading || typeof window === "undefined") return;
  loading = true;
  const one = (id: string, set: (sp: Sprite) => void, tip = false) => {
    const img = new Image();
    img.onload = () => set({ img, w: img.naturalWidth, h: img.naturalHeight, ax: img.naturalWidth / 2, ay: tip ? img.naturalHeight : img.naturalHeight / 2 });
    img.src = `/battle/fx-${id}.png`;
  };
  one("wave", (sp) => (sprites = { ...sprites, wave: sp }));
  one("axe", (sp) => (sprites = { ...sprites, axe: sp }));
  one("ice", (sp) => (sprites = { ...sprites, ice: sp }));
  one("phoenix", (sp) => (sprites = { ...sprites, phoenix: [sp] }));
  one("sword", (sp) => (sprites = { ...sprites, sword: sp }), true);
  one("bigaxe", (sp) => (sprites = { ...sprites, bigaxe: sp }));
  for (const [id, [fx, fy]] of Object.entries(POINTS)) {
    const img = new Image();
    img.onload = () => (more[id as SkillFx] = { img, w: img.naturalWidth, h: img.naturalHeight, ax: img.naturalWidth * fx, ay: img.naturalHeight * fy });
    img.src = `/battle/fx-${id}.png`;
  }
}

function put(ctx: CanvasRenderingContext2D, sp: Sprite, x: number, y: number, w: number, ang = 0) {
  const k = w / sp.w;
  ctx.save();
  ctx.translate(x, y);
  if (ang) ctx.rotate(ang);
  ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.w * k, sp.h * k);
  ctx.restore();
}

/** one of the skills' shots, turned the way it flies */
export function drawSkillShot(ctx: CanvasRenderingContext2D, sh: Shot, t: number, spark: Spark) {
  const ang = Math.atan2(sh.vy, sh.vx);
  if (sh.kind === "wave") {
    if (Math.random() < 0.5) spark(sh.x, sh.y, Math.random() > 0.5 ? "#dff3ff" : "#8fd3ff", -sh.vx * 0.05, -sh.vy * 0.05);
    glow(ctx, sh.x, sh.y, sh.r * 3, [90, 170, 255], 0.55);
    if (sprites.wave) return put(ctx, sprites.wave, sh.x, sh.y, sh.r * 3.4, ang);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(ang);
    for (const [w, c] of [[5, "rgba(143,211,255,0.45)"], [2.5, "#bfe6ff"], [1, "#ffffff"]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(-sh.r * 0.6, 0, sh.r * 1.3, -1.15, 1.15);
      ctx.stroke();
    }
    ctx.restore();
  } else if (sh.kind === "axe") {
    const spin = t / 35;
    if (sprites.axe) return put(ctx, sprites.axe, sh.x, sh.y, 22, spin);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(spin);
    ctx.fillStyle = INK;
    ctx.fillRect(-7, -1.5, 14, 3);
    ctx.fillStyle = "#9a6a3a";
    ctx.fillRect(-6.5, -1, 13, 2);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(5, 0, 5.5, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.fillStyle = "#d9dee8";
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.restore();
  } else if (sh.kind === "ice") {
    if (Math.random() < 0.6) spark(sh.x, sh.y, Math.random() > 0.5 ? "#ffffff" : "#8fd3ff", -sh.vx * 0.05, -sh.vy * 0.05);
    glow(ctx, sh.x, sh.y, 16, [120, 200, 255], 0.5);
    if (sprites.ice) return put(ctx, sprites.ice, sh.x, sh.y, 28, ang);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(ang);
    ctx.fillStyle = "rgba(143,211,255,0.4)";
    ctx.fillRect(-12, -3, 18, 6);
    ctx.fillStyle = INK;
    ctx.fillRect(-11, -1, 14, 2);
    ctx.fillStyle = "#bfe6ff";
    ctx.fillRect(-10, -0.5, 12, 1);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(3, -3);
    ctx.lineTo(8, 0);
    ctx.lineTo(3, 3);
    ctx.fill();
    ctx.restore();
  } else if (sh.kind === "phoenix") {
    for (let k = 0; k < 3; k++) spark(sh.x - Math.cos(ang) * 10 + (Math.random() - 0.5) * 10, sh.y - Math.sin(ang) * 10 + (Math.random() - 0.5) * 10, ["#ffd23f", "#f28a2e", "#e0453a"][k], -sh.vx * 0.2, -sh.vy * 0.2 - 10);
    glow(ctx, sh.x, sh.y, 44, [255, 120, 30], 0.6);
    if (sprites.phoenix?.length) return put(ctx, sprites.phoenix[Math.floor(t / 90) % sprites.phoenix.length], sh.x, sh.y, 56, ang);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(ang);
    const flap = Math.sin(t / 60) * 4;
    ctx.fillStyle = "rgba(255,140,40,0.35)";
    ctx.beginPath();
    ctx.ellipse(-4, 0, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f28a2e";
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -14 - flap);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 14 + flap);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.ellipse(2, 0, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0453a";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-22, -5);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-22, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(8, -1, 3, 2);
    ctx.restore();
  }
}

/** a giant sword, point down on (x, y) */
export function drawBigSword(ctx: CanvasRenderingContext2D, x: number, y: number, alpha: number) {
  ctx.globalAlpha = alpha;
  if (sprites.sword) {
    put(ctx, sprites.sword, x, y, 22);
    ctx.globalAlpha = 1;
    return;
  }
  const X = Math.round(x);
  const Y = Math.round(y);
  ctx.fillStyle = "rgba(191,230,255,0.35)";
  ctx.fillRect(X - 5, Y - 44, 10, 44);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(X, Y);
  ctx.lineTo(X - 4, Y - 8);
  ctx.lineTo(X - 4, Y - 34);
  ctx.lineTo(X + 4, Y - 34);
  ctx.lineTo(X + 4, Y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e6f2ff";
  ctx.beginPath();
  ctx.moveTo(X, Y - 2);
  ctx.lineTo(X - 3, Y - 9);
  ctx.lineTo(X - 3, Y - 33);
  ctx.lineTo(X + 3, Y - 33);
  ctx.lineTo(X + 3, Y - 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(X - 1, Y - 32, 1, 24);
  ctx.fillStyle = INK;
  ctx.fillRect(X - 9, Y - 37, 18, 4);
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(X - 8, Y - 36, 16, 2);
  ctx.fillStyle = "#7a4519";
  ctx.fillRect(X - 1.5, Y - 46, 3, 9);
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(X - 2, Y - 48, 4, 3);
  ctx.globalAlpha = 1;
}

/**
 * The titan chop's golden axe, in its line's frame (its way to the right): raised by `up` (1 raised, 0 down), its
 * blade sweeping down over the line as it falls.
 */
export function drawGhostAxe(ctx: CanvasRenderingContext2D, len: number, r: number, up: number) {
  // seen from above, the swing is the axe's length growing along its line, lifting off the ground as it rises
  const reach = len * (1 - up * 0.65);
  ctx.save();
  ctx.translate(0, -up * 30);
  if (sprites.bigaxe) {
    put(ctx, sprites.bigaxe, reach * 0.5, 0, reach);
    ctx.restore();
    return;
  }
  ctx.fillStyle = "rgba(255,210,63,0.5)";
  ctx.fillRect(0, -3, reach, 6);
  ctx.fillStyle = "#fff3b0";
  ctx.fillRect(0, -1, reach, 2);
  ctx.fillStyle = "rgba(255,210,63,0.75)";
  ctx.beginPath();
  ctx.moveTo(reach - 4, -r);
  ctx.quadraticCurveTo(reach + r * 0.9, 0, reach - 4, r);
  ctx.lineTo(reach - r * 0.8, r * 0.5);
  ctx.lineTo(reach - r * 0.8, -r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
