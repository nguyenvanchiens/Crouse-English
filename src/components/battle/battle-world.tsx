"use client";

import { useEffect, useRef, useState } from "react";
import { DoorOpen, Maximize, Minimize, Pause, Play } from "lucide-react";
import { MONSTERS, RUNE_COINS, SKILLS, WAVES, runeById, type MonsterId, type RuneId, type SkillId } from "@/content/battle";
import { BOUNDS, newBattle, offerRunes, runeChoices, startWave, step, takeRune, type Battle, type Vec } from "@/lib/battle";
import type { Look } from "@/lib/farm";
import { play, type Sound } from "@/lib/farm-sfx";
import { POINTS } from "@/lib/points";
import { speak } from "@/lib/speech";
import { framesFor } from "../farm/farm-world";
import { INK, drawShadow } from "../farm/pixel-art";
import { onSheetArt, sizeOf } from "../farm/sheet-art";
import { WOODS, drawArena, drawCoin, drawPickup, mobArt } from "./battle-art";

/** the dice of the handlers and the loop (never called while rendering) */
const rand = () => Math.random();

type Ui =
  | null
  | { kind: "intro" }
  | { kind: "pause" }
  | { kind: "rune"; offers: RuneId[]; have: number[] }
  | { kind: "quiz"; rune: RuneId; choices: string[] }
  | { kind: "answer"; rune: RuneId; right: boolean; picked: string }
  | { kind: "end"; won: boolean; wave: number; coins: number; paid: number; kills: number; best: number; record: boolean };

export interface BattleResult {
  coins: number;
  waves: number;
  kills: number;
}

/* ---- the record, kept on the device */
/** Waves won so far: the one just cleared counts while its runes are on offer. */
const clearedOf = (b: Battle) => (b.phase === "rune" ? b.wave : b.wave - 1);

const KEY = "ce:battle:v1";
interface Record0 { best: number; kills: number; runs: number }
function readRecord(): Record0 {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return { best: Math.max(0, Number(v?.best) || 0), kills: Math.max(0, Number(v?.kills) || 0), runs: Math.max(0, Number(v?.runs) || 0) };
  } catch {
    return { best: 0, kills: 0, runs: 0 };
  }
}

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
const SKILL_KEYS: Record<string, SkillId> = { "1": "spin", "2": "fireball", "3": "frost", "4": "storm", " ": "dash", j: "spin", k: "fireball", l: "frost" };

/** screen pixels per map pixel: an even number of device pixels (crisp), showing about 300 by 200 of the wood */
function zoomFor(cssW: number, cssH: number, dpr: number) {
  const up = (x: number) => Math.max(2, Math.ceil(x / 2 - 0.005) * 2);
  const least = up(1.6 * dpr);
  const fit = Math.min(cssW / 300, cssH / 200) * dpr;
  const lower = Math.max(2, Math.floor(fit / 2) * 2);
  return Math.max(least, fit / lower > (lower + 2) / fit ? lower + 2 : lower) / dpr;
}

interface Fx { kind: "slash" | "spin" | "frost" | "boom" | "slam" | "zap" | "ghost"; x: number; y: number; age: number; life: number; ang?: number; r?: number; img?: HTMLCanvasElement }
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; color: string; size: number }
interface Float { x: number; y: number; age: number; text: string; color: string; big: boolean }

const DEATH_COLORS: Record<MonsterId, string[]> = {
  slime: ["#7ed957", "#3f9a34", "#ffffff"],
  kingslime: ["#7ed957", "#3f9a34", "#ffcf3a"],
  bat: ["#8a5cc4", "#4b2d73"],
  mushroom: ["#e0453a", "#f3e3c3", "#ffffff"],
  skeleton: ["#ece7da", "#b4ad9a"],
  wolf: ["#8f95a3", "#5b606d", "#ffffff"],
  ghost: ["#f4f6ff", "#c3c9e6"],
  golem: ["#a3a392", "#6b6b5e", "#6fa04a"],
};

/**
 * The Monster Wood: a clearing the farmer fights through in ten waves. Moving is the player's (keys, or a stick
 * on a touch screen), the plain attack is by itself, and four skills and a dash are on keys and buttons. Coins
 * dropped are paid into the wallet at the end; between waves, a rune is an English adjective to understand.
 */
export function BattleWorld({ look, full, onFull, onEarn, onLeave }: { look: Look; full: boolean; onFull?: () => void; onEarn: (coins: number) => number; onLeave: (r: BattleResult) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ cssW: 0, cssH: 0, dpr: 1, devW: 0, devH: 0 });
  const [ui, setUi] = useState<Ui>({ kind: "intro" });
  const [toasts, setToasts] = useState<{ id: number; kind: MonsterId }[]>([]);
  const [wave, setWave] = useState(1);
  const battle = useRef<Battle | null>(null);
  const uiRef = useRef<Ui>(ui);
  const keys = useRef(new Set<string>());
  const castQ = useRef<SkillId | null>(null);
  const joy = useRef<{ id: number; ox: number; oy: number; x: number; y: number } | null>(null);
  const paidRef = useRef(false);
  const paidSum = useRef(0);
  // the HUD's moving parts, written each frame without re-rendering
  const hp = useRef<HTMLDivElement>(null);
  const hpText = useRef<HTMLSpanElement>(null);
  const mp = useRef<HTMLDivElement>(null);
  const coinText = useRef<HTMLSpanElement>(null);
  const bossBox = useRef<HTMLDivElement>(null);
  const bossBar = useRef<HTMLDivElement>(null);
  const bossName = useRef<HTMLSpanElement>(null);
  const skillEls = useRef<Partial<Record<SkillId, HTMLButtonElement | null>>>({});
  const live = useRef({ look, onEarn });
  useEffect(() => {
    live.current = { look, onEarn };
    uiRef.current = ui;
  });

  // ---- the canvas's size in real screen pixels (as on the farm: crisp at any screen scale)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let dev: { w: number; h: number } | null = null;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const next = {
        cssW: el.clientWidth,
        cssH: el.clientHeight,
        dpr,
        devW: dev && Math.abs(dev.w - el.clientWidth * dpr) <= 2 ? dev.w : Math.round(el.clientWidth * dpr),
        devH: dev && Math.abs(dev.h - el.clientHeight * dpr) <= 2 ? dev.h : Math.round(el.clientHeight * dpr),
      };
      setView((v) => (v.cssW === next.cssW && v.cssH === next.cssH && v.dpr === next.dpr && v.devW === next.devW && v.devH === next.devH ? v : next));
    };
    fit();
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const box = e.target === canvasRef.current ? e.devicePixelContentBoxSize?.[0] : undefined;
        if (box) dev = { w: box.inlineSize, h: box.blockSize };
      }
      fit();
    });
    ro.observe(el);
    if (canvasRef.current) {
      try {
        ro.observe(canvasRef.current, { box: "device-pixel-content-box" });
      } catch {
        // an older browser: the rounded size it is
      }
    }
    return () => ro.disconnect();
  }, []);

  // ---- the run: made once, played again from the end screen
  const begin = () => {
    battle.current = newBattle(rand);
    paidRef.current = false;
    paidSum.current = 0;
    setWave(1);
    setUi(null);
    canvasRef.current?.focus({ preventScroll: true });
  };
  /** pays the run's coins once (at the end, or on leaving midway), and keeps the record */
  const settle = (won: boolean) => {
    const b = battle.current;
    if (!b || paidRef.current) return null;
    paidRef.current = true;
    const paid = b.coins > 0 ? live.current.onEarn(b.coins) : 0;
    paidSum.current = paid;
    const cleared = won ? WAVES : clearedOf(b);
    const rec = readRecord();
    const record = cleared > rec.best;
    localStorage.setItem(KEY, JSON.stringify({ best: Math.max(rec.best, cleared), kills: rec.kills + b.kills, runs: rec.runs + 1 }));
    return { paid, cleared, record, best: Math.max(rec.best, cleared) };
  };
  const leave = () => {
    const b = battle.current;
    if (b && b.phase !== "over" && b.phase !== "won") settle(false);
    onLeave({ coins: paidSum.current, waves: b ? (b.phase === "won" ? WAVES : clearedOf(b)) : 0, kills: b?.kills ?? 0 });
  };

  // ---- keys: move, skills, pause
  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const u = uiRef.current;
      if (KEYS[k]) {
        e.preventDefault();
        keys.current.add(k);
      } else if (SKILL_KEYS[k] && !u) {
        e.preventDefault();
        castQ.current = SKILL_KEYS[k];
      } else if (k === "Escape" || k === "p") {
        if (!u) setUi({ kind: "pause" });
        else if (u.kind === "pause") setUi(null);
      }
    };
    const upKey = (e: KeyboardEvent) => keys.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const blur = () => {
      keys.current.clear();
      joy.current = null;
    };
    const hidden = () => {
      if (document.hidden && !uiRef.current && battle.current?.phase === "fight") setUi({ kind: "pause" });
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);

  // ---- the loop: step the fight, then draw it
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !view.cssW) return;
    canvas.width = view.devW;
    canvas.height = view.devH;
    const ctx = canvas.getContext("2d")!;
    const dpr = view.dpr;
    const zoom = zoomFor(view.cssW, view.cssH, dpr);
    const s = zoom * dpr;
    const viewW = view.cssW / zoom;
    const viewH = view.cssH / zoom;
    const arena = drawArena();
    const mobs = mobArt();
    let hero = framesFor(live.current.look);
    let lookNow = live.current.look;
    const stopArt = onSheetArt(() => (hero = framesFor(lookNow)));
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-baloo").trim() || "system-ui";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fx: Fx[] = [];
    const bits: Bit[] = [];
    const floats: Float[] = [];
    const lastSound = new Map<Sound, number>();
    const sound = (k: Sound, gap = 70) => {
      const now = performance.now();
      if (now - (lastSound.get(k) ?? 0) < gap) return;
      lastSound.set(k, now);
      play(k);
    };
    let shake = 0;
    let hurtFlash = 0;
    let stormFlash = 0;
    const cam = { x: 0, y: 0 };
    let last = performance.now();
    let raf = 0;
    let toastId = 0;
    const burst = (x: number, y: number, colors: string[], n: number, speed = 60) => {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.8);
        bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 160, life: 0.4 + Math.random() * 0.4, age: 0, color: colors[k % colors.length], size: Math.random() > 0.6 ? 2 : 1 });
      }
    };

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const b = battle.current;
      if (live.current.look !== lookNow) {
        lookNow = live.current.look;
        hero = framesFor(lookNow);
      }
      // ---- input: keys, or the stick
      let mx = 0;
      let my = 0;
      for (const k of keys.current) {
        const v = KEYS[k];
        if (v) {
          mx += v[0];
          my += v[1];
        }
      }
      const j = joy.current;
      if (j) {
        const dx = (j.x - j.ox) / 36;
        const dy = (j.y - j.oy) / 36;
        const l = Math.hypot(dx, dy);
        mx = l > 1 ? dx / l : dx;
        my = l > 1 ? dy / l : dy;
      }
      if (b && !uiRef.current && b.phase === "fight") {
        const was = b.phase;
        step(b, { move: { x: mx, y: my }, cast: castQ.current }, dt, rand);
        castQ.current = null;
        // ---- what happened: effects, sounds, and the next screen
        for (const e of b.events) {
          if (e.type === "hit") {
            floats.push({ x: e.x, y: e.y, age: 0, text: e.crit ? `${e.dmg}!` : String(e.dmg), color: e.crit ? "#ffd23f" : "#ffffff", big: e.crit });
            sound("pop", 90);
          } else if (e.type === "die") {
            burst(e.x, e.y - 5, DEATH_COLORS[e.kind], MONSTERS[e.kind].boss ? 60 : 14, MONSTERS[e.kind].boss ? 110 : 60);
            if (MONSTERS[e.kind].boss) shake = still ? 0 : 0.5;
          } else if (e.type === "cast") {
            if (e.skill === "spin") fx.push({ kind: "spin", x: e.x, y: e.y - 6, age: 0, life: 0.32 });
            if (e.skill === "frost") {
              fx.push({ kind: "frost", x: e.x, y: e.y - 4, age: 0, life: 0.5 });
              burst(e.x, e.y - 6, ["#ffffff", "#bfe6ff", "#8fd3ff"], 30, 90);
            }
            if (e.skill === "storm") stormFlash = 0.35;
            sound(e.skill === "frost" ? "water" : e.skill === "storm" ? "level" : "tap", 0);
          } else if (e.type === "hurt") {
            hurtFlash = 0.3;
            shake = still ? 0 : Math.max(shake, 0.18);
            const h = b.hero;
            floats.push({ x: h.x, y: h.y - 22, age: 0, text: `-${e.dmg}`, color: "#ff6b5e", big: false });
            sound("wrong", 200);
          } else if (e.type === "pick") {
            sound(e.kind === "coin" ? "coin" : "quest", 60);
            if (e.kind !== "coin") floats.push({ x: b.hero.x, y: b.hero.y - 22, age: 0, text: e.kind === "heart" ? "+18 ❤" : "+25 MP", color: e.kind === "heart" ? "#ff8fb1" : "#8fc1ff", big: false });
          } else if (e.type === "boom") {
            fx.push({ kind: "boom", x: e.x, y: e.y, age: 0, life: 0.3, r: e.r });
            burst(e.x, e.y, ["#ffd23f", "#f28a2e", "#e0453a", "#ffffff"], 22, 80);
            shake = still ? 0 : Math.max(shake, 0.08);
            sound("splash", 80);
          } else if (e.type === "slash") fx.push({ kind: "slash", x: e.x, y: e.y, age: 0, life: 0.16, ang: e.ang });
          else if (e.type === "slam") {
            fx.push({ kind: "slam", x: e.x, y: e.y, age: 0, life: 0.45, r: e.r });
            burst(e.x, e.y, ["#b99b68", "#8a6a40", "#ffffff"], 30, 100);
            shake = still ? 0 : Math.max(shake, 0.3);
            sound("buy", 0);
          } else if (e.type === "zap") fx.push({ kind: "zap", x: e.x, y: e.y, age: 0, life: 0.28, r: Math.random() * 1000 });
          else if (e.type === "new") {
            const id = ++toastId;
            setToasts((list) => [...list, { id, kind: e.kind }]);
            window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 3800);
            speak(MONSTERS[e.kind].en);
          } else if (e.type === "clear") sound("level", 0);
        }
        // dash afterimages
        if (b.hero.dashT > 0) fx.push({ kind: "ghost", x: b.hero.x, y: b.hero.y, age: 0, life: 0.2, img: heroImg(b) });
        const now = b.phase as Battle["phase"];
        if (was === "fight" && now === "rune") {
          const offers = offerRunes(b, rand);
          setUi({ kind: "rune", offers, have: offers.map((id) => b.hero.runes[id] ?? 0) });
        }
        if (now === "over" || now === "won") {
          const r = settle(now === "won");
          if (r) setUi({ kind: "end", won: now === "won", wave: b.wave, coins: b.coins, paid: r.paid, kills: b.kills, best: r.best, record: r.record });
        }
      }

      // ---- the camera follows the farmer, kept within the wood
      if (b) {
        const lo = { x: BOUNDS.x0 - 70, y: BOUNDS.y0 - 80 };
        const hi = { x: BOUNDS.x1 + 70 - viewW, y: BOUNDS.y1 + 50 - viewH };
        const axis = (want: number, a: number, c: number) => (a > c ? (a + c) / 2 : Math.min(Math.max(a, want), c));
        cam.x = axis(b.hero.x - viewW / 2, lo.x, hi.x);
        cam.y = axis(b.hero.y - 10 - viewH / 2, lo.y, hi.y);
      }
      shake = Math.max(0, shake - dt);
      const sx = shake > 0 ? (Math.random() - 0.5) * 6 * shake * 4 : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * 6 * shake * 4 : 0;
      const snap = (v: number) => Math.round(v * s) / s;
      const ox = snap(cam.x + sx);
      const oy = snap(cam.y + sy);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#2f5e2b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(s, 0, 0, s, Math.round(-ox * s), Math.round(-oy * s));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(arena, -WOODS, -WOODS);
      if (b) draw(b, t, dt);
      // ---- labels in screen pixels, so they read at any zoom
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      for (let k = floats.length - 1; k >= 0; k--) {
        const f = floats[k];
        f.age += dt;
        if (f.age > 0.9) {
          floats.splice(k, 1);
          continue;
        }
        const size = (f.big ? 20 : 15) * dpr * Math.max(1, zoom / 3);
        ctx.font = `800 ${size}px ${font}, sans-serif`;
        ctx.globalAlpha = f.age > 0.6 ? (0.9 - f.age) / 0.3 : 1;
        const x = (f.x - ox) * s;
        const y = (f.y - oy) * s - Math.min(1, f.age / 0.3) * 14 * zoom * dpr * 0.5;
        ctx.lineWidth = 4 * dpr;
        ctx.strokeStyle = INK;
        ctx.strokeText(f.text, x, y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, x, y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "start";
      // the stick, where the thumb went down
      if (j) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(j.ox * dpr, j.oy * dpr, 40 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = INK;
        const l = Math.min(36, Math.hypot(j.x - j.ox, j.y - j.oy));
        const a = Math.atan2(j.y - j.oy, j.x - j.ox);
        ctx.beginPath();
        ctx.arc((j.ox + Math.cos(a) * l) * dpr, (j.oy + Math.sin(a) * l) * dpr, 18 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // hurt: a red edge; the storm: a white flash
      if (hurtFlash > 0) {
        hurtFlash -= dt;
        const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.3, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.7);
        g.addColorStop(0, "rgba(224,69,58,0)");
        g.addColorStop(1, `rgba(224,69,58,${Math.max(0, hurtFlash) * 1.6})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (stormFlash > 0) {
        stormFlash -= dt;
        ctx.fillStyle = `rgba(255,255,230,${Math.max(0, stormFlash) * (still ? 0.6 : 1.4)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (b) hud(b);
      raf = requestAnimationFrame(frame);
    };

    const heroImg = (b: Battle) => {
      const h = b.hero;
      const facing = Math.abs(h.face.x) > Math.abs(h.face.y) ? (h.face.x > 0 ? "right" : "left") : h.face.y > 0 ? "down" : "up";
      const list = hero[facing];
      return h.moving ? list[1 + (Math.floor(h.walk * 10) % 4)] : list[0];
    };

    /** the wood's goings-on, in map pixels */
    const draw = (b: Battle, t: number, dt: number) => {
      const h = b.hero;
      // warnings on the ground: a red ring filling up until it goes off
      for (const mk of b.marks) {
        const k = Math.min(1, (b.t - mk.from) / (mk.until - mk.from));
        ctx.fillStyle = `rgba(224,69,58,${0.12 + 0.18 * k})`;
        ctx.beginPath();
        ctx.ellipse(mk.x, mk.y, mk.r, mk.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(224,69,58,0.35)";
        ctx.beginPath();
        ctx.ellipse(mk.x, mk.y, mk.r * k, mk.r * 0.55 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffdad5";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.ellipse(mk.x, mk.y, mk.r, mk.r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // where the next monsters come in: a dark swirl
      for (const q of b.queue) {
        const k = 1 - (q.at - b.t) / 0.8;
        if (k < 0 || k > 1) continue;
        ctx.fillStyle = `rgba(40,20,60,${0.25 + k * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, 3 + k * 7, (3 + k * 7) * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // drops
      for (const p of b.drops) {
        drawShadow(ctx, Math.round(p.x), Math.round(p.y), 5);
        const y = Math.round(p.y - p.z);
        if (p.kind === "coin") drawCoin(ctx, Math.round(p.x), y, t + p.id * 37);
        else drawPickup(ctx, p.kind, Math.round(p.x), y + Math.round(Math.sin(t / 200 + p.id)));
      }
      // everyone, back to front
      const items: { y: number; draw: () => void }[] = [];
      for (const m of b.mobs) {
        const art = mobs[m.kind];
        const def = MONSTERS[m.kind];
        items.push({
          y: m.y,
          draw: () => {
            const set = b.t - m.hitAt < 0.09 ? art.flash : m.slowUntil > b.t ? art.cold : art;
            const frames = m.face > 0 ? set.right : set.left;
            const speed = m.kind === "bat" ? 9 : m.kind === "golem" ? 2 : 4;
            const f = m.kind === "golem" ? (m.mode === "slam" ? 1 : 0) : m.frozenUntil > b.t ? 0 : Math.floor((b.t + m.seed) * speed) % 2;
            const img = frames[f];
            let x = Math.round(m.x - img.width / 2);
            let lift = m.kind === "bat" ? 8 + Math.round(Math.sin(b.t * 6 + m.seed) * 2) : 0;
            if (m.kind === "wolf" && m.mode === "wind") x += Math.round(Math.sin(t / 25));
            if (m.kind === "golem" && m.mode === "slam") lift = 3;
            if (m.kind === "kingslime" && m.mode === "leap") lift = Math.round(Math.sin(Math.min(1, 1 - m.modeT / 1.1) * Math.PI) * 34);
            drawShadow(ctx, Math.round(m.x), Math.round(m.y), Math.max(6, img.width - 4));
            ctx.globalAlpha = m.kind === "ghost" ? ((b.t + m.seed) % 3 > 2 ? 0.25 : 0.85) : 1;
            ctx.drawImage(img, x, Math.round(m.y - img.height - lift));
            ctx.globalAlpha = 1;
            // a little health bar once hurt (the bosses' is at the top of the screen)
            if (!def.boss && m.hp < m.maxHp) {
              const w = Math.max(10, img.width - 2);
              const bx = Math.round(m.x - w / 2);
              const by = Math.round(m.y - img.height - lift - 4);
              ctx.fillStyle = INK;
              ctx.fillRect(bx - 0.5, by - 0.5, w + 1, 2);
              ctx.fillStyle = "#e0453a";
              ctx.fillRect(bx, by, Math.max(0, (w * m.hp) / m.maxHp), 1);
            }
          },
        });
      }
      items.push({
        y: h.y,
        draw: () => {
          const img = heroImg(b);
          const { w, h: ih } = sizeOf(img);
          drawShadow(ctx, Math.round(h.x), Math.round(h.y) - 1, 12);
          if (h.invuln > 0 && h.dashT <= 0 && Math.floor(t / 70) % 2) ctx.globalAlpha = 0.35;
          ctx.drawImage(img, Math.round(h.x * 2) / 2 - w / 2, Math.round(h.y) - ih + 1, w, ih);
          ctx.globalAlpha = 1;
        },
      });
      items.sort((p, q) => p.y - q.y).forEach((it) => it.draw());
      // shots
      for (const sh of b.shots) {
        if (sh.kind === "fireball") {
          if (Math.random() < 0.8) bits.push({ x: sh.x, y: sh.y, vx: -sh.vx * 0.1 + (Math.random() - 0.5) * 10, vy: -sh.vy * 0.1 - 10, g: -20, life: 0.25, age: 0, color: Math.random() > 0.5 ? "#ffd23f" : "#f28a2e", size: 1 });
          ctx.fillStyle = "rgba(255,140,40,0.35)";
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, sh.r + 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f28a2e";
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff3b0";
          ctx.fillRect(Math.round(sh.x - 1), Math.round(sh.y - 1), 2, 2);
        } else {
          // a bone, turning
          ctx.save();
          ctx.translate(Math.round(sh.x), Math.round(sh.y));
          ctx.rotate(Math.floor(t / 60) * (Math.PI / 4));
          ctx.fillStyle = INK;
          ctx.fillRect(-3.5, -1.5, 7, 3);
          ctx.fillStyle = "#ece7da";
          ctx.fillRect(-3, -1, 6, 2);
          ctx.restore();
        }
      }
      // effects
      for (let k = fx.length - 1; k >= 0; k--) {
        const e = fx[k];
        e.age += dt;
        if (e.age >= e.life) {
          fx.splice(k, 1);
          continue;
        }
        const u = e.age / e.life;
        ctx.globalAlpha = 1 - u;
        if (e.kind === "slash") {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 7 + u * 3, e.ang! - 1.1 + u * 0.6, e.ang! + 1.1 + u * 0.6);
          ctx.stroke();
        } else if (e.kind === "spin") {
          ctx.strokeStyle = "#fff3b0";
          ctx.lineWidth = 3 * (1 - u) + 0.5;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + 4, 14 + u * 24, (14 + u * 24) * 0.6, 0, u * 7, u * 7 + Math.PI * 1.6);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + 4, 10 + u * 26, (10 + u * 26) * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (e.kind === "frost") {
          ctx.fillStyle = "rgba(143,211,255,0.25)";
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + 4, 76 * u, 76 * u * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#e6f6ff";
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (e.kind === "boom" || e.kind === "slam") {
          ctx.strokeStyle = e.kind === "boom" ? "#ffd23f" : "#efe2c4";
          ctx.lineWidth = 2 * (1 - u) + 0.5;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, e.r! * (0.4 + u * 0.8), e.r! * (0.4 + u * 0.8) * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (e.kind === "zap") {
          // a jagged bolt from the sky
          const top = cam.y - 10;
          let x = e.x + Math.sin(e.r!) * 12;
          ctx.strokeStyle = "rgba(255,230,120,0.6)";
          ctx.lineWidth = 3;
          const pts: Vec[] = [{ x, y: top }];
          const n = 8;
          for (let i = 1; i <= n; i++) {
            x = i === n ? e.x : e.x + Math.sin(e.r! + i * 2.3) * 6 * (1 - i / n);
            pts.push({ x, y: top + ((e.y - 8 - top) * i) / n });
          }
          for (const lw of [3, 1]) {
            ctx.strokeStyle = lw === 3 ? "rgba(255,230,120,0.6)" : "#ffffff";
            ctx.lineWidth = lw;
            ctx.beginPath();
            pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
            ctx.stroke();
          }
        } else if (e.kind === "ghost" && e.img) {
          const { w, h: ih } = sizeOf(e.img);
          ctx.globalAlpha = (1 - u) * 0.4;
          ctx.drawImage(e.img, Math.round(e.x * 2) / 2 - w / 2, Math.round(e.y) - ih + 1, w, ih);
        }
        ctx.globalAlpha = 1;
      }
      // bits
      for (let k = bits.length - 1; k >= 0; k--) {
        const p = bits[k];
        p.age += dt;
        if (p.age >= p.life) {
          bits.splice(k, 1);
          continue;
        }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, (p.life - p.age) * 4);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;
    };

    /** the HUD's bars, cooldowns and the boss's health, written straight into the page */
    const hud = (b: Battle) => {
      const h = b.hero;
      if (hp.current) hp.current.style.width = `${(100 * h.hp) / h.maxHp}%`;
      if (hpText.current) hpText.current.textContent = `${Math.ceil(h.hp)}/${h.maxHp}`;
      if (mp.current) mp.current.style.width = `${(100 * h.mp) / h.maxMp}%`;
      if (coinText.current) coinText.current.textContent = String(b.coins);
      for (const sk of SKILLS) {
        const el = skillEls.current[sk.id];
        if (!el) continue;
        const left = sk.id === "storm" ? 1 - h.charge / 100 : sk.cd ? h.cds[sk.id] / (sk.cd * (sk.id === "dash" ? 1 : h.stats.cdMul)) : 0;
        el.style.setProperty("--cd", String(Math.max(0, Math.min(1, left))));
        el.dataset.ready = String(left <= 0 && h.mp >= sk.mp);
      }
      const boss = b.mobs.find((m) => MONSTERS[m.kind].boss);
      if (bossBox.current) bossBox.current.style.display = boss ? "" : "none";
      if (boss && bossBar.current) bossBar.current.style.width = `${(100 * boss.hp) / boss.maxHp}%`;
      if (boss && bossName.current) bossName.current.textContent = `${MONSTERS[boss.kind].en} · ${MONSTERS[boss.kind].vi}`;
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopArt();
    };
  }, [view]);

  /* ---- between waves: a rune, then its word */
  const pickRune = (id: RuneId) => {
    speak(runeById(id).en);
    setUi({ kind: "quiz", rune: id, choices: runeChoices(id, rand) });
  };
  const answer = (choice: string) => {
    const b = battle.current;
    if (!b || ui?.kind !== "quiz") return;
    const rune = runeById(ui.rune);
    const right = choice === rune.vi;
    takeRune(b, ui.rune, right);
    if (right) b.coins += RUNE_COINS;
    play(right ? "right" : "wrong");
    setUi({ kind: "answer", rune: ui.rune, right, picked: choice });
  };
  const nextWave = () => {
    const b = battle.current;
    if (!b) return;
    startWave(b, rand);
    setWave(b.wave);
    setUi(null);
    canvasRef.current?.focus({ preventScroll: true });
  };
  // number keys pick on the rune screens
  useEffect(() => {
    if (!ui || (ui.kind !== "rune" && ui.kind !== "quiz" && ui.kind !== "answer")) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (ui.kind === "rune" && n >= 1 && n <= ui.offers.length) pickRune(ui.offers[n - 1]);
      else if (ui.kind === "quiz" && n >= 1 && n <= ui.choices.length) answer(ui.choices[n - 1]);
      else if (ui.kind === "answer" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        nextWave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const card = "pointer-events-auto w-full max-w-lg rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-[0_5px_0_0_var(--color-ink)]";
  return (
    <div ref={wrapRef} className={`relative h-full overflow-hidden bg-[#2f5e2b] ${full ? "" : "rounded-[1.25rem] border-[2.5px] border-ink shadow-[0_6px_0_0_var(--color-ink)]"}`}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Rừng quái vật. Phím mũi tên hoặc W A S D để đi, đánh thường là tự động, phím 1 2 3 4 dùng kỹ năng, phím cách để lướt, Esc để tạm dừng. Trên màn hình cảm ứng: kéo ngón tay ở nửa trái để đi, bấm các nút kỹ năng bên phải."
        className="block h-full w-full touch-none outline-none"
        style={{ imageRendering: "pixelated" }}
        onPointerDown={(e) => {
          canvasRef.current?.focus({ preventScroll: true });
          const r = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          if (x < r.width * 0.65) {
            joy.current = { id: e.pointerId, ox: x, oy: y, x, y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          const j = joy.current;
          if (!j || j.id !== e.pointerId) return;
          const r = e.currentTarget.getBoundingClientRect();
          j.x = e.clientX - r.left;
          j.y = e.clientY - r.top;
        }}
        onPointerUp={(e) => {
          if (joy.current?.id === e.pointerId) joy.current = null;
        }}
        onPointerCancel={() => (joy.current = null)}
      />

      {/* the display: health, mana, coins and the wave; leave, pause and full screen */}
      <div className="pointer-events-none absolute inset-x-2 top-2 z-30 flex items-start justify-between gap-2">
        <div className="pointer-events-auto w-48 rounded-2xl border-2 border-ink bg-card/95 p-2 shadow-[0_3px_0_0_var(--color-ink)] sm:w-60">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              Đợt {wave}/{WAVES}
            </span>
            <span className="flex items-center gap-1">
              <span aria-hidden>🪙</span> <span ref={coinText}>0</span> xu
            </span>
          </div>
          <div className="relative mt-1 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-ink/15" title="Máu">
            <div ref={hp} className="h-full bg-[#e0453a] transition-[width] duration-150" style={{ width: "100%" }} />
            <span ref={hpText} className="absolute inset-0 grid place-items-center text-[10px] font-extrabold leading-none text-white [text-shadow:0_1px_0_#1f1b2e]" />
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-ink/15" title="Năng lượng (mana)">
            <div ref={mp} className="h-full bg-[#4a90ff]" style={{ width: "100%" }} />
          </div>
        </div>
        <div ref={bossBox} className="pointer-events-none absolute left-1/2 top-20 w-[min(22rem,70%)] -translate-x-1/2 md:top-0 md:w-[min(22rem,45%)] rounded-2xl border-2 border-ink bg-card/95 px-3 py-1.5 shadow-[0_3px_0_0_var(--color-ink)] md:block" style={{ display: "none" }}>
          <span ref={bossName} lang="en" className="block text-center text-xs font-extrabold" />
          <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink bg-ink/15">
            <div ref={bossBar} className="h-full bg-[#8a5cc4]" style={{ width: "100%" }} />
          </div>
        </div>
        <div className="pointer-events-auto flex gap-1.5">
          <button type="button" onClick={() => setUi(ui?.kind === "pause" ? null : { kind: "pause" })} disabled={!!ui && ui.kind !== "pause"} aria-label={ui?.kind === "pause" ? "Chơi tiếp" : "Tạm dừng"} className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft disabled:opacity-50">
            {ui?.kind === "pause" ? <Play className="size-5" aria-hidden /> : <Pause className="size-5" aria-hidden />}
          </button>
          {onFull && (
            <button type="button" onClick={onFull} aria-label={full ? "Thoát toàn màn hình" : "Toàn màn hình"} className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft">
              {full ? <Minimize className="size-5" aria-hidden /> : <Maximize className="size-5" aria-hidden />}
            </button>
          )}
          <button type="button" onClick={leave} aria-label="Về nông trại" className="flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink bg-sun px-3 text-sm font-bold shadow-[0_2px_0_0_var(--color-ink)]">
            <DoorOpen className="size-4" aria-hidden /> <span className="hidden sm:inline">Về nông trại</span>
          </button>
        </div>
      </div>

      {/* a monster seen for the first time: its English name */}
      <div className="pointer-events-none absolute inset-x-2 top-24 z-10 flex flex-col items-center gap-1.5" role="status" aria-live="polite">
        {toasts.map((x) => (
          <p key={x.id} className="card-in rounded-full border-2 border-ink bg-card px-3 py-1 text-sm font-bold shadow-[0_2px_0_0_var(--color-ink)]">
            🆕 Quái mới: <span lang="en">{MONSTERS[x.kind].en}</span> · {MONSTERS[x.kind].vi}
          </p>
        ))}
      </div>

      {/* the skills: keys on a keyboard, buttons for a thumb */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-10 grid grid-cols-3 gap-2 sm:flex sm:items-end">
        {SKILLS.map((sk) => (
          <button
            key={sk.id}
            ref={(el) => {
              skillEls.current[sk.id] = el;
            }}
            type="button"
            title={`${sk.vi} (${sk.key === "Space" ? "phím cách" : `phím ${sk.key}`}): ${sk.say}${sk.mp ? ` · ${sk.mp} MP` : ""}`}
            aria-label={`${sk.vi}, phím ${sk.key === "Space" ? "cách" : sk.key}`}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!ui) castQ.current = sk.id;
            }}
            onClick={(e) => {
              // a keyboard's Enter on the button (a pointer already cast on pointerdown)
              if (e.detail === 0 && !ui) castQ.current = sk.id;
            }}
            className={`pointer-events-auto relative grid size-14 place-items-center overflow-hidden rounded-2xl border-[2.5px] border-ink bg-card text-2xl shadow-[0_3px_0_0_var(--color-ink)] data-[ready=false]:opacity-70 sm:size-16 ${sk.id === "storm" ? "bg-sun-soft" : ""} ${sk.id === "dash" ? "col-start-3 row-start-1" : ""}`}
          >
            <span aria-hidden>{sk.emoji}</span>
            <span aria-hidden className="absolute inset-0" style={{ background: "conic-gradient(rgba(31,27,46,0.6) calc(var(--cd, 0) * 360deg), transparent 0)" }} />
            <span aria-hidden className="absolute bottom-0.5 right-1 text-[10px] font-extrabold leading-none text-ink">
              {sk.key === "Space" ? "␣" : sk.key}
            </span>
            {sk.mp > 0 && (
              <span aria-hidden className="absolute left-1 top-0.5 text-[9px] font-extrabold leading-none text-[#2a6cb0]">
                {sk.mp}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* the screens over the wood */}
      {ui && (
        <div className="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-ink/45 p-3 pt-20">
          {ui.kind === "intro" && (
            <section aria-labelledby="battle-intro" className={card}>
              <h2 id="battle-intro" className="font-display text-2xl font-bold">
                ⚔️ Rừng Quái Vật
              </h2>
              <p className="mt-1 text-sm">Sống sót qua {WAVES} đợt quái, nhặt xu chúng rơi ra. Đợt 5 và đợt cuối có trùm. Xu nhặt được sẽ vào ví khi bạn rời rừng (tối đa {POINTS.woodDailyCap} xu từ rừng mỗi ngày).</p>
              <ul className="mt-3 grid gap-1.5 text-sm">
                <li>🕹️ <strong>Di chuyển:</strong> phím mũi tên / WASD, hoặc kéo ngón tay ở nửa trái màn hình.</li>
                <li>🗡️ <strong>Đánh thường:</strong> tự động chém con quái ở gần.</li>
                <li>✨ <strong>Kỹ năng:</strong> 1 🌀 chém xoáy · 2 🔥 cầu lửa · 3 ❄️ băng giá · 4 ⚡ sấm sét (nạp bằng cách hạ quái) · phím cách 💨 lướt né đòn.</li>
                <li>🔤 <strong>Giữa các đợt:</strong> chọn một ngọc là một tính từ tiếng Anh. Chọn đúng nghĩa thì được hồi máu và thêm {RUNE_COINS} xu.</li>
                <li>⚠️ Vòng đỏ dưới đất là đòn sắp đánh xuống: tránh ra ngay!</li>
              </ul>
              <button type="button" onClick={begin} className="btn btn-primary mt-4 w-full">
                ⚔️ Vào trận
              </button>
            </section>
          )}
          {ui.kind === "pause" && (
            <section aria-label="Tạm dừng" className={card}>
              <h2 className="font-display text-2xl font-bold">⏸️ Tạm dừng</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => setUi(null)} className="btn btn-primary">
                  <Play className="size-5" aria-hidden /> Chơi tiếp
                </button>
                <button type="button" onClick={leave} className="btn btn-ghost bg-card">
                  <DoorOpen className="size-5" aria-hidden /> Về nông trại (nhận xu)
                </button>
              </div>
            </section>
          )}
          {ui.kind === "rune" && (
            <section aria-labelledby="battle-rune" className={`${card} max-w-2xl`}>
              <h2 id="battle-rune" className="font-display text-xl font-bold">
                🎉 Qua đợt {wave}! Chọn một ngọc sức mạnh
              </h2>
              <p className="text-sm text-ink-soft">Mỗi ngọc là một tính từ tiếng Anh. Chọn xong sẽ phải đoán nghĩa của nó.</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-3">
                {ui.offers.map((id, k) => {
                  const r = runeById(id);
                  const n = ui.have[k];
                  return (
                    <li key={id}>
                      <button type="button" onClick={() => pickRune(id)} className="flex h-full w-full flex-col items-center gap-1 rounded-2xl border-2 border-ink bg-card p-3 text-center hover:bg-sun-soft">
                        <span aria-hidden className="text-3xl">{r.emoji}</span>
                        <span lang="en" className="font-display text-2xl font-bold">{r.en}</span>
                        <span lang="en" className="text-sm text-ink-soft">{r.does}</span>
                        <span className="mt-auto text-xs font-bold text-ink-soft">
                          {n ? `Đã có ${n}/${r.max}` : "Mới"} · phím {k + 1}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {ui.kind === "quiz" && (
            <section aria-labelledby="battle-quiz" className={card}>
              <h2 id="battle-quiz" className="font-display text-xl font-bold">
                <span lang="en">“{runeById(ui.rune).en}”</span> nghĩa là gì?
              </h2>
              <p className="text-sm text-ink-soft">
                Gợi ý: <span lang="en">{runeById(ui.rune).does}</span>. Đúng thì hồi 30% máu và +{RUNE_COINS} xu; sai vẫn nhận ngọc.
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {ui.choices.map((c, k) => (
                  <li key={c}>
                    <button type="button" onClick={() => answer(c)} className="flex min-h-12 w-full items-center gap-2 rounded-xl border-2 border-ink bg-card px-3 py-2 text-left font-bold hover:bg-sun-soft">
                      <kbd aria-hidden className="hidden size-6 shrink-0 place-items-center rounded-md border-2 border-ink/30 text-xs sm:grid">
                        {k + 1}
                      </kbd>
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {ui.kind === "answer" && (
            <section aria-live="polite" aria-label="Kết quả" className={card}>
              <p className="font-display text-xl font-bold">{ui.right ? "✅ Chính xác!" : "❌ Chưa đúng"}</p>
              <p className="mt-1">
                <span lang="en" className="font-bold">{runeById(ui.rune).en}</span> = {runeById(ui.rune).vi}
                {ui.right ? ` · hồi máu, +${RUNE_COINS} xu` : ` (bạn chọn: ${ui.picked})`}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                Đã nhận ngọc {runeById(ui.rune).emoji} <span lang="en">{runeById(ui.rune).does}</span>.
              </p>
              <button type="button" onClick={nextWave} className="btn btn-primary mt-3 w-full">
                ⚔️ Đợt {wave + 1}
              </button>
            </section>
          )}
          {ui.kind === "end" && (
            <section aria-labelledby="battle-end" className={card}>
              <h2 id="battle-end" className="font-display text-2xl font-bold">
                {ui.won ? "🏆 Bạn đã dọn sạch Rừng Quái Vật!" : `💀 Bạn đã gục ở đợt ${ui.wave}`}
              </h2>
              <ul className="mt-2 grid gap-1 text-sm">
                <li>
                  🪙 Nhặt được <strong>{ui.coins} xu</strong>
                  {ui.paid < ui.coins ? ` · vào ví ${ui.paid} xu (đã chạm giới hạn xu hôm nay)` : " · đã vào ví"}
                </li>
                <li>⚔️ Hạ {ui.kills} quái · qua {ui.won ? WAVES : ui.wave - 1} đợt</li>
                <li>
                  🏅 Kỷ lục: {ui.best} đợt {ui.record && <span className="ml-1 rounded-full bg-sun px-2 py-0.5 text-xs font-bold">Kỷ lục mới!</span>}
                </li>
              </ul>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={begin} className="btn btn-primary">
                  ⚔️ Chơi lại
                </button>
                <button type="button" onClick={() => onLeave({ coins: ui.paid, waves: ui.won ? WAVES : ui.wave - 1, kills: ui.kills })} className="btn btn-ghost bg-card">
                  <DoorOpen className="size-5" aria-hidden /> Về nông trại
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
