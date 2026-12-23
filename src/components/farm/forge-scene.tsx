"use client";

/**
 * The forge at the anvil, drawn on a canvas: the smithy's brick wall, the hearth with its fire and the embers going
 * up from it, the anvil, the weapon laid on it and the hammer. A strike is three blows, each with its swing back and
 * its fall, a shower of sparks that bounce on the floor and the weapon a little hotter each time; then the light
 * gathers into the weapon and the outcome breaks: a flash, rays and stars and the weapon leaping up when it lands; a
 * puff of smoke, shards and a shake when it fails. A weapon struck high shows it at rest too: a halo in its colour
 * (blue from +4, violet from +7, gold at +10), a gleam running over it, rays turning behind it, sparkles going round
 * it, and at +10 a pillar of light. The pixel art is drawn in units of 1/80 of the scene's height; the light over it
 * is drawn smooth.
 */
import { useEffect, useRef } from "react";
import type { Tier, WeaponId } from "@/content/battle";
import { plusGlow } from "@/content/forge";
import { crisp, weaponPic } from "../battle/held-weapon";

/** when the three blows land and when the outcome shows, in ms from the press */
export const FORGE_T = { blows: [320, 640, 960] as const, reveal: 1320 };

type Rgb = readonly [number, number, number];
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  kind: "spark" | "ember" | "smoke" | "shard" | "star" | "mote" | "in";
  rgb: Rgb;
  size: number;
}
export interface ForgeOutcome {
  ok: boolean;
  from: number;
  to: number;
}

/** the scene's height in art units */
const H = 80;
const GOLD: Rgb = [255, 214, 90];
const WHITE: Rgb = [255, 255, 255];
const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));

const tints = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();
/** the weapon's picture as one flat colour (for its heat, its flash, its cooling) */
function tinted(img: HTMLImageElement, c: Rgb): HTMLCanvasElement | null {
  let m = tints.get(img);
  if (!m) tints.set(img, (m = new Map()));
  const key = c.join(",");
  let out = m.get(key);
  if (!out) {
    out = document.createElement("canvas");
    out.width = img.naturalWidth * 8;
    out.height = img.naturalHeight * 8;
    const g = out.getContext("2d");
    if (!g) return null;
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, out.width, out.height);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = rgba(c, 1);
    g.fillRect(0, 0, out.width, out.height);
    m.set(key, out);
  }
  return out;
}

/** a four-pointed sparkle, with a white heart */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: Rgb, a: number) {
  if (a <= 0.01) return;
  ctx.fillStyle = rgba(c, a);
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.28, y - r * 0.28);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.28, y + r * 0.28);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.28, y + r * 0.28);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - r * 0.28, y - r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgba(WHITE, a);
  ctx.fillRect(x - r * 0.18, y - r * 0.18, r * 0.36, r * 0.36);
}

/** where things stand in a scene this wide */
function layout(W: number) {
  const cx = Math.round(W / 2 + (W > 240 ? 14 : 6));
  return {
    cx,
    /** the anvil's face */
    top: 50,
    /** the weapon's middle, lying on the anvil */
    wx: cx - 2,
    wy: 31,
    /** where the hammer is held */
    gx: cx + 24,
    gy: 27,
    /** the hearth's left edge */
    hx: Math.max(2, cx - 96),
    floor: 66,
  };
}

/** the parts that do not move: wall, floor, hearth's stones, anvil, barrel; drawn once for each size */
function paintStill(g: CanvasRenderingContext2D, W: number) {
  const L = layout(W);
  const R = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  // the wall: bricks, each row set half a brick over
  R(0, 0, W, L.floor, "#1d1216");
  for (let row = 0; row * 7 < L.floor; row++) {
    const y = row * 7;
    for (let x = row % 2 ? -8 : 0; x < W; x += 16) {
      const shade = ((x * 7 + row * 13) % 5) * 2;
      R(x + 0.5, y + 0.5, 15, 6, `rgb(${50 + shade},${33 + shade / 2},${40 + shade / 2})`);
      R(x + 0.5, y + 0.5, 15, 1, `rgb(${62 + shade},${43 + shade / 2},${50 + shade / 2})`);
    }
  }
  // the floor: stone slabs
  R(0, L.floor, W, H - L.floor, "#24161a");
  R(0, L.floor, W, 1, "#45303a");
  for (let x = 6; x < W; x += 22) R(x, L.floor + 1, 1, H - L.floor, "#1a0f12");
  R(0, L.floor + 7, W, 1, "#1a0f12");

  // the hearth: a hood over it, stones round it, a dark mouth for the fire
  const h = L.hx;
  g.fillStyle = "#2a1c20";
  g.beginPath();
  g.moveTo(h + 2, 30);
  g.lineTo(h + 12, 4);
  g.lineTo(h + 30, 4);
  g.lineTo(h + 40, 30);
  g.closePath();
  g.fill();
  R(h + 12, 0, 18, 5, "#2a1c20");
  R(h, 28, 42, 4, "#5b4448");
  R(h, 28, 42, 1, "#7a5f62");
  for (let y = 32; y < L.floor; y += 6)
    for (let x = h + ((y / 6) % 2 ? 0 : 3); x < h + 42; x += 7) {
      R(x, y, 6.5, 5.5, "#4a3438");
      R(x, y, 6.5, 1, "#5e4549");
    }
  g.fillStyle = "#0e0608";
  g.beginPath();
  g.moveTo(h + 7, L.floor);
  g.lineTo(h + 7, 44);
  g.quadraticCurveTo(h + 21, 33, h + 35, 44);
  g.lineTo(h + 35, L.floor);
  g.closePath();
  g.fill();

  // the quenching barrel, when there is room
  if (W > 200) {
    const bx = L.cx + 46;
    R(bx - 1, 51, 18, 15, "#120b0d");
    R(bx, 52, 16, 14, "#6e4428");
    R(bx, 52, 3, 14, "#8a5a34");
    R(bx + 13, 52, 3, 14, "#4e2f1c");
    R(bx, 55, 16, 1.5, "#3a3f4c");
    R(bx, 62, 16, 1.5, "#3a3f4c");
    R(bx + 1, 52, 14, 1.5, "#2f5f8a");
  }
  // tongs and a spare hammer on the wall, when there is room
  if (W > 280) {
    const tx = L.cx + 78;
    R(tx, 10, 2, 2, "#5b4448");
    g.strokeStyle = "#141016";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(tx + 1, 12);
    g.lineTo(tx - 3, 34);
    g.moveTo(tx + 1, 12);
    g.lineTo(tx + 5, 34);
    g.stroke();
    R(tx + 14, 12, 2, 2, "#5b4448");
    R(tx + 14.5, 14, 1.2, 18, "#3a2618");
    R(tx + 11, 30, 8, 5, "#3a3f4c");
  }

  // the anvil, outlined in near-black
  const a = L.cx;
  const t = L.top;
  const O = "#141016";
  g.fillStyle = O;
  g.beginPath();
  g.moveTo(a - 21, t - 1);
  g.lineTo(a - 36, t + 0.5);
  g.lineTo(a - 36, t + 2.5);
  g.lineTo(a - 21, t + 6);
  g.closePath();
  g.fill();
  R(a - 22, t - 1, 44, 7, O);
  R(a - 9, t + 5, 17, 8, O);
  R(a - 16, t + 11, 31, 5, O);
  R(a - 18, t + 14, 35, 2, O);
  g.fillStyle = "#6b7487";
  g.beginPath();
  g.moveTo(a - 21, t);
  g.lineTo(a - 34.5, t + 1);
  g.lineTo(a - 34.5, t + 1.8);
  g.lineTo(a - 21, t + 5);
  g.closePath();
  g.fill();
  R(a - 21, t, 42, 5, "#6b7487");
  R(a - 21, t, 42, 1.4, "#b9c2d4");
  R(a - 21, t + 4, 42, 1, "#4b5263");
  R(a + 14, t + 1.4, 1, 3, "#4b5263");
  R(a - 8, t + 5, 15, 7, "#555d6f");
  R(a - 8, t + 5, 2, 7, "#6b7487");
  R(a + 5, t + 5, 2, 7, "#3f4656");
  R(a - 15, t + 12, 29, 3, "#454c5c");
  R(a - 15, t + 12, 29, 1, "#6b7487");
  R(a - 17, t + 14.5, 33, 1.5, "#2e3340");

  // the corners darker
  const v = g.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

/** the hammer, held at its grip (the origin), its handle running left to its head; turned by `ang` (0: head down on the anvil) */
function drawHammer(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const R = (rx: number, ry: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(rx, ry, w, h);
  };
  // handle
  R(-25, -2.2, 27, 4.4, "#141016");
  R(-24, -1.4, 25, 2.8, "#8a5a34");
  R(-24, -1.4, 25, 0.9, "#b8834f");
  R(-24, 0.6, 25, 0.8, "#5e3b22");
  R(-6, -1.6, 7, 3.2, "#4a2f1d");
  R(-5, -1.6, 0.7, 3.2, "#2e1c12");
  R(-2.5, -1.6, 0.7, 3.2, "#2e1c12");
  // head
  R(-32, -7, 12, 12, "#141016");
  R(-31, -6, 10, 10, "#737d90");
  R(-31, -6, 10, 1.4, "#c6cfdc");
  R(-31, -6, 1.4, 10, "#9aa4b6");
  R(-22.4, -6, 1.4, 10, "#4b5263");
  R(-31, 2.8, 10, 1.2, "#4b5263");
  R(-27.2, -6, 2, 10, "#5a6273");
  ctx.restore();
}

/** the hammer's swing at `el` ms into a strike (-1: none) */
function hammerAngle(el: number) {
  const REST = 0.85;
  const UP = 1.5;
  if (el < 0) return REST;
  const [b0, b1, b2] = FORGE_T.blows;
  const bl = [b0, b1, b2];
  for (let k = 0; k < 3; k++) {
    const prev = k === 0 ? 0 : bl[k - 1];
    if (el > bl[k]) continue;
    const p = (el - prev) / (bl[k] - prev);
    const from = k === 0 ? REST : 0.12;
    if (p < 0.6) return from + (UP - from) * easeOut(p / 0.6);
    const q = (p - 0.6) / 0.4;
    return UP * (1 - q * q);
  }
  const q = clamp01((el - b2) / 420);
  return q < 0.15 ? 0.12 * (q / 0.15) : 0.12 + (REST - 0.12) * easeOut((q - 0.15) / 0.85);
}

interface State {
  id: WeaponId;
  tier: Tier;
  level: number;
  outcome: ForgeOutcome | null;
  run: number;
  start: number;
  fired: Set<string>;
  bits: Bit[];
  shake: { at: number; amp: number };
  heat: number;
  flash: { at: number; c: Rgb; a: number; dur: number } | null;
  burst: number;
  fail: number;
  pillar: number;
  /** when the last blow landed */
  hit: number;
  emberAcc: number;
  moteAcc: number;
  inAcc: number;
}

export function ForgeScene({ id, tier, level, outcome, run }: { id: WeaponId; tier: Tier; level: number; outcome: ForgeOutcome | null; run: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const S = useRef<State>({
    id,
    tier,
    level,
    outcome,
    run: 0,
    start: -1,
    fired: new Set(),
    bits: [],
    shake: { at: -1e9, amp: 0 },
    heat: 0,
    flash: null,
    burst: -1e9,
    fail: -1e9,
    pillar: -1e9,
    hit: -1e9,
    emberAcc: 0,
    moteAcc: 0,
    inAcc: 0,
  });
  // the props, read by the drawing each frame
  useEffect(() => {
    const s = S.current;
    s.id = id;
    s.tier = tier;
    s.level = level;
  }, [id, tier, level]);
  // a strike begins (a new `run`; the outcome comes with it)
  useEffect(() => {
    const s = S.current;
    if (run <= 0 || run === s.run) return;
    s.run = run;
    s.outcome = outcome;
    s.start = performance.now();
    s.fired = new Set();
    s.heat = 0;
  }, [run, outcome]);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const many = (n: number) => Math.max(1, Math.round(calm ? n * 0.3 : n));
    let W = 200;
    let u = 2;
    const still = document.createElement("canvas");
    /** the gleam's band, drawn over the weapon's white picture */
    const band = document.createElement("canvas");
    const resize = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      u = cv.height / H;
      W = cv.width / u;
      still.width = cv.width;
      still.height = cv.height;
      const g = still.getContext("2d");
      if (g) {
        g.setTransform(u, 0, 0, u, 0, 0);
        paintStill(g, W);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    const s = S.current;
    const add = (b: Omit<Bit, "age">) => s.bits.push({ ...b, age: 0 });
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);

    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = layout(W);
      const el = s.start >= 0 ? now - s.start : -1;
      const striking = el >= 0 && el < FORGE_T.reveal;
      const o = s.outcome;

      // the strike's moments, each once
      if (el >= 0 && o) {
        FORGE_T.blows.forEach((at, k) => {
          if (el >= at && !s.fired.has(`b${k}`)) {
            s.fired.add(`b${k}`);
            s.heat = 0.25 + k * 0.2;
            s.shake = { at: now, amp: calm ? 0 : 1.6 };
            s.flash = { at: now, c: [255, 236, 170], a: 0.16, dur: 90 };
            s.hit = now;
            for (let i = 0; i < many(26); i++) {
              const ang = -Math.PI * rnd(0.03, 0.97);
              const v = rnd(45, 115);
              add({ x: L.wx, y: L.wy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: rnd(0.5, 1), kind: "spark", rgb: Math.random() < 0.4 ? [255, 244, 190] : Math.random() < 0.6 ? [255, 210, 90] : [255, 140, 50], size: rnd(0.9, 1.5) });
            }
          }
        });
        if (el >= FORGE_T.reveal && !s.fired.has("r")) {
          s.fired.add("r");
          if (o.ok) {
            const c = plusGlow(o.to) ?? GOLD;
            s.flash = { at: now, c: WHITE, a: 0.8, dur: 320 };
            s.burst = now;
            if (o.to >= 10) s.pillar = now;
            for (let i = 0; i < many(22); i++) {
              const ang = rnd(0, Math.PI * 2);
              const v = rnd(25, 75);
              add({ x: L.wx, y: L.wy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 15, life: rnd(0.9, 1.5), kind: "star", rgb: i % 3 ? c : GOLD, size: rnd(1.4, 2.6) });
            }
          } else {
            s.fail = now;
            s.flash = { at: now, c: [90, 10, 16], a: 0.4, dur: 300 };
            s.shake = { at: now, amp: calm ? 0 : 2.4 };
            for (let i = 0; i < many(12); i++) add({ x: L.wx + rnd(-10, 10), y: L.wy - 2, vx: rnd(-8, 8), vy: rnd(-16, -7), life: rnd(1, 1.6), kind: "smoke", rgb: [150, 144, 156], size: rnd(2.5, 4) });
            const n = o.to < o.from ? 14 : 6;
            for (let i = 0; i < many(n); i++) {
              const ang = -Math.PI * rnd(0.1, 0.9);
              const v = rnd(30, 70);
              add({ x: L.wx + rnd(-8, 8), y: L.wy - 2, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: rnd(0.8, 1.3), kind: "shard", rgb: o.to < o.from ? [200, 80, 70] : [150, 156, 170], size: rnd(1, 1.8) });
            }
          }
        }
      }
      // light drawn into the weapon before the outcome
      const charging = el > FORGE_T.blows[2] && el < FORGE_T.reveal;
      if (charging && o) {
        s.heat = Math.min(0.85, s.heat + dt * 0.6);
        s.inAcc += dt * (calm ? 12 : 40);
        const c = plusGlow(o.from + 1) ?? [255, 236, 190];
        while (s.inAcc >= 1) {
          s.inAcc -= 1;
          const ang = rnd(0, Math.PI * 2);
          const r = rnd(32, 44);
          add({ x: L.wx + Math.cos(ang) * r, y: L.wy - 3 + Math.sin(ang) * r * 0.6, vx: -Math.cos(ang) * 50, vy: -Math.sin(ang) * 30, life: 0.5, kind: "in", rgb: c, size: 1 });
        }
      }
      if (!striking && s.heat > 0) s.heat = Math.max(0, s.heat - dt * 2.2);

      // embers off the fire, and motes off a weapon struck high
      s.emberAcc += dt * (calm ? 2 : 7);
      while (s.emberAcc >= 1) {
        s.emberAcc -= 1;
        add({ x: L.hx + rnd(10, 32), y: 52, vx: rnd(-3, 3), vy: rnd(-24, -12), life: rnd(1.2, 2.2), kind: "ember", rgb: Math.random() < 0.5 ? [255, 180, 80] : [255, 110, 40], size: rnd(0.6, 1.1) });
      }
      const lv = striking ? (o?.from ?? s.level) : s.level;
      const glow = plusGlow(lv);
      if (glow && !striking) {
        s.moteAcc += dt * (calm ? 1 : lv >= 10 ? 12 : lv >= 7 ? 6 : 3);
        while (s.moteAcc >= 1) {
          s.moteAcc -= 1;
          add({ x: L.wx + rnd(-16, 16), y: L.wy - rnd(0, 8), vx: rnd(-2, 2), vy: rnd(-14, -6), life: rnd(0.9, 1.6), kind: "mote", rgb: Math.random() < 0.3 ? WHITE : glow, size: rnd(0.6, 1.2) });
        }
      }

      // the bits move
      for (const b of s.bits) {
        b.age += dt;
        if (b.kind === "spark" || b.kind === "shard") {
          b.vy += 260 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y > L.floor + 1 && b.vy > 0) {
            b.y = L.floor + 1;
            b.vy *= -0.38;
            b.vx *= 0.6;
          }
        } else if (b.kind === "star") {
          b.vx *= 1 - dt * 2.2;
          b.vy = b.vy * (1 - dt * 2.2) + 18 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        } else if (b.kind === "in") {
          b.x += b.vx * dt * (1 + b.age * 3);
          b.y += b.vy * dt * (1 + b.age * 3);
        } else {
          b.x += (b.vx + Math.sin((b.age + b.y) * 3) * 3) * dt;
          b.y += b.vy * dt;
          if (b.kind === "smoke") b.size += dt * 5;
        }
      }
      s.bits = s.bits.filter((b) => b.age < b.life);

      // ----- the picture -----
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const sk = Math.max(0, 1 - (now - s.shake.at) / 160) * s.shake.amp;
      const sx = sk ? rnd(-sk, sk) : 0;
      const sy = sk ? rnd(-sk, sk) * 0.6 : 0;
      ctx.setTransform(u, 0, 0, u, sx * u, sy * u);
      ctx.drawImage(still, 0, 0, W, H);

      // the fire: tongues of flame over glowing coals, and its light on the room
      const fx = L.hx + 21;
      const flick = 0.85 + 0.15 * Math.sin(now / 90) * Math.sin(now / 37);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const room = ctx.createRadialGradient(fx, 56, 2, fx, 56, 110);
      room.addColorStop(0, rgba([255, 140, 60], 0.32 * flick + s.heat * 0.1));
      room.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = room;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      for (const [c, k] of [
        ["#d9381e", 1],
        ["#ff8a1f", 0.75],
        ["#ffd23f", 0.5],
        ["#fff3b0", 0.25],
      ] as const) {
        ctx.fillStyle = c;
        for (let i = 0; i < 5; i++) {
          const bx = fx - 11 + i * 5.5;
          const hgt = (9 + 5 * Math.sin(now / (130 + i * 23) + i * 1.7) + 3 * Math.sin(now / 61 + i)) * k + 2;
          const wid = 4.2 * (0.55 + k * 0.45);
          ctx.beginPath();
          ctx.moveTo(bx - wid, L.floor - 1);
          ctx.quadraticCurveTo(bx - wid * 0.6, L.floor - 1 - hgt * 0.6, bx + Math.sin(now / 80 + i) * 1.2, L.floor - 1 - hgt);
          ctx.quadraticCurveTo(bx + wid * 0.6, L.floor - 1 - hgt * 0.6, bx + wid, L.floor - 1);
          ctx.closePath();
          ctx.fill();
        }
      }
      for (let i = 0; i < 7; i++) {
        const hot = 0.6 + 0.4 * Math.sin(now / (200 + i * 40) + i * 2);
        ctx.fillStyle = rgba([255, Math.round(90 + 110 * hot), 40], 1);
        ctx.fillRect(fx - 13 + i * 3.8, L.floor - 1.6, 3, 1.6);
      }
      // the anvil's face lit from the fire
      ctx.fillStyle = rgba([255, 150, 70], 0.18 * flick + s.heat * 0.25);
      ctx.fillRect(L.cx - 21, L.top, 42, 1.4);

      // the weapon: where it lies, how it leaps on a strike that lands, how it shakes on one that fails
      const img = weaponPic(s.id, s.tier);
      const floating = !striking && lv >= 4;
      const sinceBurst = (now - s.burst) / 1000;
      const sinceFail = (now - s.fail) / 1000;
      let wy = floating ? L.wy - 4 + Math.sin(now / 600) * 1.2 : L.wy;
      let scale = 1;
      if (sinceBurst >= 0 && sinceBurst < 0.6) {
        const p = sinceBurst / 0.6;
        scale = 1 + 0.35 * Math.sin(p * Math.PI) * (1 - p * 0.5);
        wy -= 8 * Math.sin(p * Math.PI);
      }
      let wx = L.wx;
      if (sinceFail >= 0 && sinceFail < 0.45) wx += Math.sin(sinceFail * 70) * 3 * (1 - sinceFail / 0.45);

      // behind it: rays turning, a halo, and at +10 a pillar of light
      if (glow && !striking) {
        ctx.save();
        if (lv >= 7) {
          const n = lv >= 10 ? 12 : 6;
          const long = lv >= 10 ? 62 : 46;
          const turn = calm ? 0 : now / 5000;
          ctx.globalCompositeOperation = "lighter";
          for (let k = 0; k < n; k++) {
            const a0 = turn + (k / n) * Math.PI * 2;
            const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, long);
            g.addColorStop(0, rgba(glow, lv >= 10 ? 0.34 : 0.24));
            g.addColorStop(1, rgba(glow, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + Math.cos(a0 - 0.09) * long, wy + Math.sin(a0 - 0.09) * long);
            ctx.lineTo(wx + Math.cos(a0 + 0.09) * long, wy + Math.sin(a0 + 0.09) * long);
            ctx.closePath();
            ctx.fill();
          }
        }
        if (lv >= 10) {
          const pulse = 0.75 + 0.25 * Math.sin(now / 300);
          const g = ctx.createLinearGradient(wx - 9, 0, wx + 9, 0);
          g.addColorStop(0, rgba(GOLD, 0));
          g.addColorStop(0.5, rgba(GOLD, 0.28 * pulse));
          g.addColorStop(1, rgba(GOLD, 0));
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = g;
          ctx.fillRect(wx - 9, 0, 18, L.top);
        }
        ctx.globalCompositeOperation = "source-over";
        const pulse = 0.8 + 0.2 * Math.sin(now / 420);
        const hr = (16 + lv * 1.3) * pulse;
        const halo = ctx.createRadialGradient(wx, wy, 0, wx, wy, hr);
        halo.addColorStop(0, rgba(glow, 0.55));
        halo.addColorStop(0.5, rgba(glow, 0.22));
        halo.addColorStop(1, rgba(glow, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(wx - hr, wy - hr, hr * 2, hr * 2);
        ctx.restore();
      }
      // the outcome's burst: rays flung out and a ring
      if (sinceBurst >= 0 && sinceBurst < 1.2 && o?.ok) {
        const c = plusGlow(o.to) ?? GOLD;
        const f = 1 - sinceBurst / 1.2;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let k = 0; k < 14; k++) {
          const a0 = (k / 14) * Math.PI * 2 + sinceBurst * 0.6;
          const long = 30 + 70 * easeOut(Math.min(1, sinceBurst * 3));
          const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, long);
          g.addColorStop(0, rgba(k % 2 ? c : WHITE, 0.55 * f));
          g.addColorStop(1, rgba(c, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + Math.cos(a0 - 0.07) * long, wy + Math.sin(a0 - 0.07) * long);
          ctx.lineTo(wx + Math.cos(a0 + 0.07) * long, wy + Math.sin(a0 + 0.07) * long);
          ctx.closePath();
          ctx.fill();
        }
        const ring = 4 + 80 * easeOut(Math.min(1, sinceBurst / 0.7));
        ctx.strokeStyle = rgba(c, f * 0.9);
        ctx.lineWidth = 3 * f;
        ctx.beginPath();
        ctx.ellipse(wx, wy, ring, ring * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (now - s.pillar < 2000) {
        const f = 1 - (now - s.pillar) / 2000;
        const g = ctx.createLinearGradient(wx - 14, 0, wx + 14, 0);
        g.addColorStop(0, rgba(GOLD, 0));
        g.addColorStop(0.5, rgba([255, 250, 220], 0.85 * f));
        g.addColorStop(1, rgba(GOLD, 0));
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = g;
        ctx.fillRect(wx - 14, 0, 28, H);
        ctx.restore();
      }

      if (img) {
        // drawn as its picture is, blade up and to the right: turning pixel art by anything but a right angle frays its edges
        const size = 44;
        const pic = crisp(img);
        // its shadow on the anvil's face, smaller the higher it hangs
        const lift = Math.max(0, L.wy - wy);
        ctx.fillStyle = rgba([8, 4, 8], 0.5 - lift * 0.03);
        ctx.beginPath();
        ctx.ellipse(wx, L.top + 0.6, 13 - lift * 0.6, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(scale, scale);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(pic, -size / 2, -size / 2, size, size);
        // hot from the blows
        const hot = s.heat;
        const red = hot > 0 ? tinted(img, [255, 90, 30]) : null;
        if (red) {
          ctx.globalAlpha = hot * 0.85;
          ctx.drawImage(red, -size / 2, -size / 2, size, size);
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = hot * 0.5;
          const ye = tinted(img, [255, 200, 80]);
          if (ye) ctx.drawImage(ye, -size / 2, -size / 2, size, size);
          ctx.globalCompositeOperation = "source-over";
        }
        // white in the outcome's flash
        if (sinceBurst >= 0 && sinceBurst < 0.5) {
          const wh = tinted(img, WHITE);
          ctx.globalAlpha = 1 - sinceBurst / 0.5;
          if (wh) ctx.drawImage(wh, -size / 2, -size / 2, size, size);
        }
        // grey as it cools after a failure
        if (sinceFail >= 0 && sinceFail < 1) {
          const gr = tinted(img, [70, 66, 76]);
          ctx.globalAlpha = 0.6 * (1 - sinceFail);
          if (gr) ctx.drawImage(gr, -size / 2, -size / 2, size, size);
        }
        ctx.globalAlpha = 1;
        // a gleam crossing it now and then, on a weapon struck from +4
        if (glow && !striking) {
          const every = lv >= 10 ? 1700 : lv >= 7 ? 2200 : 2800;
          const p = (now % every) / 700;
          const wh = tinted(img, WHITE);
          if (p < 1 && wh) {
            if (band.width !== wh.width || band.height !== wh.height) {
              band.width = wh.width;
              band.height = wh.height;
            }
            const bg = band.getContext("2d");
            if (bg) {
              bg.globalCompositeOperation = "copy";
              bg.drawImage(wh, 0, 0);
              bg.globalCompositeOperation = "destination-in";
              const gx = (p * 1.6 - 0.3) * band.width;
              const gr = bg.createLinearGradient(gx - band.width * 0.09, 0, gx + band.width * 0.09, band.height * 0.18);
              gr.addColorStop(0, "rgba(255,255,255,0)");
              gr.addColorStop(0.5, "rgba(255,255,255,0.95)");
              gr.addColorStop(1, "rgba(255,255,255,0)");
              bg.fillStyle = gr;
              bg.fillRect(0, 0, band.width, band.height);
              ctx.drawImage(band, -size / 2, -size / 2, size, size);
            }
          }
        }
        ctx.restore();
      }
      // sparkles going round a weapon struck from +7, in front when they pass in front
      if (glow && !striking && lv >= 7) {
        const n = lv >= 10 ? 4 : 2;
        for (let k = 0; k < n; k++) {
          const a0 = (calm ? 0 : now / 900) + (k / n) * Math.PI * 2;
          const front = Math.sin(a0) > 0;
          const x = wx + Math.cos(a0) * 22;
          const y = wy + Math.sin(a0) * 7;
          star(ctx, x, y, front ? 2.4 : 1.6, glow, front ? 0.95 : 0.45);
        }
      }

      // the hammer: a smith's magic hammer, hanging in the air at rest and swaying a little
      const idle = el < 0 || el > FORGE_T.blows[2] + 420;
      drawHammer(ctx, L.gx, L.gy + (idle && !calm ? Math.sin(now / 700) * 1.2 : 0), hammerAngle(el) + (idle && !calm ? Math.sin(now / 900) * 0.05 : 0));
      // each blow's flash where it lands: a white star, a ring of light
      const sinceHit = (now - s.hit) / 1000;
      if (sinceHit < 0.16) {
        const f = 1 - sinceHit / 0.16;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(L.wx, L.wy, 0, L.wx, L.wy, 16);
        g.addColorStop(0, rgba([255, 250, 220], 0.9 * f));
        g.addColorStop(1, rgba([255, 170, 60], 0));
        ctx.fillStyle = g;
        ctx.fillRect(L.wx - 16, L.wy - 16, 32, 32);
        star(ctx, L.wx, L.wy, 7 + 5 * (1 - f), [255, 230, 150], f);
        ctx.restore();
      }

      // the bits
      ctx.save();
      for (const b of s.bits) {
        const f = 1 - b.age / b.life;
        if (b.kind === "smoke") {
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = rgba(b.rgb, 0.45 * f);
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.kind === "shard") {
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = rgba(b.rgb, f);
          ctx.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size * 0.7);
        } else if (b.kind === "star") {
          ctx.globalCompositeOperation = "lighter";
          star(ctx, b.x, b.y, b.size * (0.6 + 0.4 * Math.sin(b.age * 18)), b.rgb, f);
        } else if (b.kind === "spark" || b.kind === "in") {
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = rgba(b.rgb, f);
          ctx.lineWidth = b.size;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
          ctx.stroke();
        } else {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = rgba(b.rgb, f * (b.kind === "mote" ? 0.9 : 0.8));
          ctx.fillRect(b.x, b.y, b.size, b.size);
        }
      }
      ctx.restore();

      // before the outcome the room darkens round the weapon; flashes over everything
      ctx.setTransform(u, 0, 0, u, 0, 0);
      if (charging) {
        const p = (el - FORGE_T.blows[2]) / (FORGE_T.reveal - FORGE_T.blows[2]);
        const d = ctx.createRadialGradient(L.wx, L.wy, 10, L.wx, L.wy, W * 0.7);
        d.addColorStop(0, "rgba(0,0,0,0)");
        d.addColorStop(1, rgba([0, 0, 0], 0.5 * p));
        ctx.fillStyle = d;
        ctx.fillRect(0, 0, W, H);
      }
      if (s.flash) {
        const p = (now - s.flash.at) / s.flash.dur;
        if (p < 1) {
          ctx.fillStyle = rgba(s.flash.c, s.flash.a * (1 - p));
          ctx.fillRect(0, 0, W, H);
        } else s.flash = null;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}
