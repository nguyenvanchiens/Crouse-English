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
 * The other drawn effects, each at its own point: the ground cracking (where a giant sword or axe comes down, under the
 * earth spikes), a ring of fire, the meteor (on its rock), the arrow of the arrow rain and the blizzard's icicle (on
 * their tips), the spear's beam (from its end), the charge's gust, the flash of a blow, a puff of dust, each weapon's
 * magic circle, a shockwave, the thrown whirlwind and the earth spikes (on the ground), a burning axe.
 */
const POINTS = {
  crack: [0.5, 0.5],
  flamering: [0.5, 0.5],
  meteor: [0.2, 0.8],
  arrowdown: [0.68, 1],
  beam: [0, 0.5],
  gust: [0.4, 0.5],
  star: [0.5, 0.5],
  dust: [0.5, 0.5],
  "circle-sword": [0.5, 0.5],
  "circle-fire": [0.5, 0.5],
  "circle-dragon": [0.5, 0.5],
  "circle-wind": [0.5, 0.5],
  "circle-arcane": [0.5, 0.5],
  shock: [0.5, 0.5],
  tornado: [0.5, 0.95],
  spikes: [0.5, 0.95],
  fireaxe: [0.5, 0.5],
  icicle: [0.12, 0.97],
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

/** the sword's whirlwind thrown forward: a tornado of blades on the ground, swaying, throwing off wind */
export function drawTornado(ctx: CanvasRenderingContext2D, sh: Shot, t: number, spark: Spark) {
  const k = 1 + (sh.r - 24) / 30;
  ctx.fillStyle = "rgba(20,30,60,0.22)";
  ctx.beginPath();
  ctx.ellipse(sh.x, sh.y + 2, 15 * k, 5 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, sh.x, sh.y - 16 * k, 30 * k, [140, 200, 255], 0.45);
  const sway = Math.sin(t / 70) * 1.5;
  if (!putSkill(ctx, "tornado", sh.x + sway, sh.y + 3, 38 * k, 0, 1, Math.floor(t / 90) % 2 === 1)) {
    ctx.strokeStyle = "rgba(220,240,255,0.85)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const w = (6 + i * 3.5) * k;
      ctx.beginPath();
      ctx.ellipse(sh.x + sway * (i / 4), sh.y - i * 7 * k, w, w * 0.35, 0, t / 60 + i, t / 60 + i + 4.5);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 2; i++) {
    const a = t / 70 + Math.random() * 6.28;
    const h = Math.random() * 34 * k;
    spark(sh.x + Math.cos(a) * (6 + h * 0.4), sh.y - h, Math.random() > 0.5 ? "#ffffff" : "#bfe6ff", -Math.sin(a) * 60, -20);
  }
}

/** a sword of light: rising point up, then flying point first after its monster, ghosts of it behind */
export function drawFlySword(ctx: CanvasRenderingContext2D, sh: Shot, t: number, spark: Spark) {
  const rising = (sh.tick ?? 0) > 0;
  const ang = rising ? -Math.PI / 2 : Math.atan2(sh.vy, sh.vx);
  glow(ctx, sh.x - Math.cos(ang) * 10, sh.y - Math.sin(ang) * 10, 18, [120, 190, 255], 0.65);
  if (!sprites.sword) {
    ctx.strokeStyle = "#e6f2ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sh.x, sh.y);
    ctx.lineTo(sh.x - Math.cos(ang) * 18, sh.y - Math.sin(ang) * 18);
    ctx.stroke();
    return;
  }
  if (!rising) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let k = 3; k >= 1; k--) {
      ctx.globalAlpha = 0.22 / k;
      put(ctx, sprites.sword, sh.x - (sh.vx / 270) * k * 7, sh.y - (sh.vy / 270) * k * 7, 9, ang - Math.PI / 2);
    }
    ctx.restore();
    spark(sh.x - Math.cos(ang) * 14, sh.y - Math.sin(ang) * 14, Math.random() > 0.5 ? "#dff3ff" : "#8fd3ff", -sh.vx * 0.05, -sh.vy * 0.05);
  }
  put(ctx, sprites.sword, sh.x, sh.y + (rising ? Math.sin(t / 60) : 0), 9, ang - Math.PI / 2);
}

/** a burning axe, spinning as it flies, throwing off fire */
export function drawFireAxe(ctx: CanvasRenderingContext2D, sh: Shot, t: number, spark: Spark) {
  glow(ctx, sh.x, sh.y, 22, [255, 130, 30], 0.6);
  for (let k = 0; k < 2; k++) spark(sh.x + (Math.random() - 0.5) * 10, sh.y + (Math.random() - 0.5) * 10, ["#ffd23f", "#f28a2e", "#e0453a"][Math.floor(Math.random() * 3)], -sh.vx * 0.15, -sh.vy * 0.15 - 15);
  if (putSkill(ctx, "fireaxe", sh.x, sh.y, 24, t / 40)) return;
  ctx.fillStyle = "#f28a2e";
  ctx.beginPath();
  ctx.arc(sh.x, sh.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A weapon's own shot at a monster out of its reach: the sword's little wave of light, the axe itself spinning, the
 * spear itself thrown, the staff's orb of light (each in its tier's colour). The bow's arrow is drawn elsewhere.
 */
export function drawBasicShot(ctx: CanvasRenderingContext2D, sh: Shot, t: number, rgb: readonly [number, number, number], pic: CanvasImageSource | null, spark: Spark) {
  const ang = Math.atan2(sh.vy, sh.vx);
  const color = `rgb(${rgb.join(",")})`;
  if (sh.style === "sword") {
    glow(ctx, sh.x, sh.y, 12, rgb, 0.55);
    if (Math.random() < 0.5) spark(sh.x, sh.y, color, -sh.vx * 0.05, -sh.vy * 0.05);
    return !!sprites.wave && (put(ctx, sprites.wave, sh.x, sh.y, 15, ang), true);
  }
  if (sh.style === "axe" || sh.style === "spear") {
    if (!pic) return false;
    const spear = sh.style === "spear";
    const size = spear ? 20 : 13;
    glow(ctx, sh.x, sh.y, spear ? 12 : 10, rgb, 0.4);
    if (spear && Math.random() < 0.6) spark(sh.x - Math.cos(ang) * 10, sh.y - Math.sin(ang) * 10, color, -sh.vx * 0.05, -sh.vy * 0.05);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(spear ? ang + Math.PI / 4 : t / 30);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    // the spear flies point first, its tip on the shot; the axe turns about its middle
    if (spear) ctx.drawImage(pic, -size * 0.9, -size * 0.1, size, size);
    else ctx.drawImage(pic, -size / 2, -size / 2, size, size);
    ctx.restore();
    return true;
  }
  if (sh.style === "staff") {
    // an orb of light, pulsing, with a tail of sparks
    const pulse = 1 + 0.15 * Math.sin(t / 50);
    glow(ctx, sh.x, sh.y, 16 * pulse, rgb, 0.75);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, 3.5 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 2; k++) spark(sh.x + (Math.random() - 0.5) * 4, sh.y + (Math.random() - 0.5) * 4, Math.random() > 0.4 ? color : "#ffffff", -sh.vx * 0.15 + (Math.random() - 0.5) * 20, -sh.vy * 0.15 + (Math.random() - 0.5) * 20);
    return true;
  }
  return false;
}

/* ---- an awakened skill (level 5), drawn golden */

/** the golden look of an awakened skill: warmer and brighter */
export const AWAKE = "sepia(0.8) saturate(2.6) hue-rotate(-10deg) brightness(1.2)";
/** each picture's golden copy, made once: a canvas filter applied on every draw stalls the frame */
const golden = new WeakMap<object, CanvasImageSource>();
function goldenOf(img: CanvasImageSource): CanvasImageSource {
  const hit = golden.get(img);
  if (hit) return hit;
  const w = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width || 0;
  const h = (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height || 0;
  // not loaded yet: drawn as it is, and made golden once it has
  if (!w || !h) return img;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const cx = c.getContext("2d");
  if (!cx || !("filter" in cx)) {
    golden.set(img, img);
    return img;
  }
  cx.filter = AWAKE;
  cx.drawImage(img, 0, 0);
  golden.set(img, c);
  return c;
}
const awake = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();
/**
 * The canvas as an awakened skill draws on it: every picture drawn is its golden copy, everything else goes
 * straight through. Costs a picture's filter once, not every frame.
 */
export function awakeCtx(ctx: CanvasRenderingContext2D): CanvasRenderingContext2D {
  const had = awake.get(ctx);
  if (had) return had;
  const fns = new Map<PropertyKey, unknown>();
  const draw = (img: CanvasImageSource, ...rest: number[]) => (ctx.drawImage as (...a: unknown[]) => void)(goldenOf(img), ...rest);
  const p = new Proxy(ctx, {
    get(t, k) {
      if (k === "drawImage") return draw;
      const v = Reflect.get(t, k, t);
      if (typeof v !== "function") return v;
      let f = fns.get(k);
      if (!f) {
        f = (v as (...a: unknown[]) => unknown).bind(t);
        fns.set(k, f);
      }
      return f;
    },
    set(t, k, v) {
      return Reflect.set(t, k, v, t);
    },
  });
  awake.set(ctx, p);
  return p;
}
