"use client";

import { useEffect, useRef, useState } from "react";
import { DoorOpen, Maximize, Minimize, Pause, Play } from "lucide-react";
import { DRAGON, KITS, skillById, FORGE, MONSTERS, PATCHES, STAGES, stageById, type StageId, POTIONS, RUNE_COINS, SKILLS, WAVES, WEAPONS, runeById, tierStars, weaponById, weaponName, PET_FIGHT, armorById, ringById, type ArmorId, type RingId, type MonsterId, type PotionId, type RuneId, type SkillId, type Tier, type WeaponId, TOWER, traitById, DAILY, RAGE_LINES } from "@/content/battle";
import { todayKey } from "@/lib/progress-core";
import { addArmor, addPotion, addRing, addWeapon, bestTier, choose, countOf, hasWeapon, levelUp, merge, parseKit, skillLevel, wearArmor, wearRing, withPotions, type Kit } from "@/lib/battle-gear";
import { ForgePanel, GearPanel, WeaponIcon } from "./battle-forge";
import { SkillsPanel, canRaiseAny, nextCost } from "./battle-skills";
import { BookPanel, MonsterPic, bookRewards } from "./battle-book";
import { heroBonus } from "@/lib/hero-gear";
import { addToBook, masteryOf, parseBook, type Book } from "@/lib/bestiary";
import { BOUNDS, dailyBoss, dailyCoins, dailyFloor, dailyStreak, equip, newBattle, offerRunes, runeChoices, startWave, step, takeRune, towerBonus, towerBosses, towerCall, towerChest, towerName, towerNameVi, towerStage, towerStarts, towerTraits, type Battle, type Vec } from "@/lib/battle";
import type { Look } from "@/lib/farm";
import { play, type Sound } from "@/lib/farm-sfx";
import { POINTS } from "@/lib/points";
import { speak } from "@/lib/speech";
import { safeInsets } from "@/lib/safe-area";
import { framesFor } from "../farm/farm-world";
import { INK, drawShadow } from "../farm/pixel-art";
import { inLook, onSheetArt, sheetArt, sizeOf, type Facing } from "../farm/sheet-art";
import { drawPet } from "../farm/pet-art";
import { petById } from "@/content/pets";
import { WOODS, codeMobs, drawArena, drawChest, drawCoin, drawPickup } from "./battle-art";
import { BLOW_MS, TRAIL, crisp, drawHeld, drawPlusAura, heldBehind, weaponPic } from "./held-weapon";
import { drawBasicShot, drawBigSword, drawFireAxe, drawFlySword, drawGhostAxe, drawSkillShot, drawTornado, glow, hasSkill, loadSkillArt, putSkill, shockwave, awakeCtx, type SkillFx } from "./skill-art";
import { battleArt, loadStageArt, onBattleArt, stageArt, type BattleArt, type Sprite } from "./battle-sheet-art";

/** a weapon's picture made ready to be turned without breaking up */
const crispPic = (id: Parameters<typeof weaponPic>[0], tier: number) => {
  const pic = weaponPic(id, tier);
  return pic && crisp(pic);
};

/** the dice of the handlers and the loop (never called while rendering) */
const rand = () => Math.random();

type Ui =
  | null
  | { kind: "intro" }
  | { kind: "pause" }
  | { kind: "rune"; offers: RuneId[]; have: number[]; bonus?: number }
  | { kind: "quiz"; rune: RuneId; choices: string[] }
  | { kind: "answer"; rune: RuneId; right: boolean; picked: string }
  | { kind: "end"; won: boolean; wave: number; coins: number; paid: number; kills: number; best: number; record: boolean; stage: StageId; unlocked: StageId | null; endless: boolean; tower: boolean; stars: { kind: MonsterId; star: number }[]; daily: { paid: number; streak: number; first: boolean } | null }
  | { kind: "chest"; weapon: WeaponId; coins: number; then: Ui };

export interface BattleResult {
  /** what went into the wallet */
  coins: number;
  /** what was picked up, more than went in once the day's wood pay is used up */
  picked: number;
  waves: number;
  kills: number;
}

/* ---- the record, kept on the device */
/** Waves won so far: the one just cleared counts while its runes are on offer. */
const clearedOf = (b: Battle) => (b.phase === "rune" ? b.wave : b.wave - 1);

const KEY = "ce:battle:v1";
/**
 * the best run (in the wood), all monsters felled, runs played; the gear (weapons at their tiers, the one taken,
 * potions), kept from run to run; the best run on each stage, the stages won, and the one last picked
 */
interface Record0 { best: number; kills: number; runs: number; kit: Kit; bests: Record<StageId, number>; cleared: StageId[]; stage: StageId; endless: Record<StageId, number>; tower: number; book: Book; taken: string[]; daily: { last: string; streak: number } }
const isStage = (x: unknown): x is StageId => STAGES.some((s) => s.id === x);
/** whether a stage may be fought: the wood always, each after it the last one won */
const stageOpen = (r: Pick<Record0, "cleared">, id: StageId) => {
  const k = STAGES.findIndex((s) => s.id === id);
  return k <= 0 || r.cleared.includes(STAGES[k - 1].id);
};
function readRecord(): Record0 {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const best = Math.max(0, Number(v?.best) || 0);
    const wave = (x: unknown) => Math.max(0, Math.min(WAVES, Number(x) || 0));
    const bests = Object.fromEntries(STAGES.map((st) => [st.id, st.id === "wood" ? best : wave(v?.bests?.[st.id])])) as Record<StageId, number>;
    // before stages, all ten waves won in the wood was the best there is
    const cleared: StageId[] = Array.isArray(v?.cleared) ? v.cleared.filter(isStage) : best >= WAVES ? ["wood"] : [];
    const rec = {
      best,
      kills: Math.max(0, Number(v?.kills) || 0),
      runs: Math.max(0, Number(v?.runs) || 0),
      // an older record kept the weapons found as a list, at its top
      kit: parseKit(v?.kit ?? v),
      bests,
      cleared,
      stage: "wood" as StageId,
      // the most waves cleared in endless mode, on each stage
      endless: Object.fromEntries(STAGES.map((st) => [st.id, Math.max(0, Math.min(999, Math.floor(Number(v?.endless?.[st.id]) || 0)))])) as Record<StageId, number>,
      // the highest floor of the Boss Tower won
      tower: Math.max(0, Math.min(9999, Math.floor(Number(v?.tower) || 0))),
      // the Monster Book: monsters beaten by kind, and the rewards already taken from it
      book: parseBook(v?.book),
      // the Daily Boss: the last day it was beaten, and how many days running
      daily: { last: /^\d{4}-\d{2}-\d{2}$/.test(String(v?.daily?.last)) ? String(v.daily.last) : "", streak: Math.max(0, Math.min(9999, Math.floor(Number(v?.daily?.streak) || 0))) },
      taken: Array.isArray(v?.taken) ? v.taken.filter((x: unknown): x is string => typeof x === "string" && x.startsWith("book:")) : [],
    };
    if (isStage(v?.stage) && stageOpen(rec, v.stage)) rec.stage = v.stage;
    return rec;
  } catch {
    return { best: 0, kills: 0, runs: 0, kit: parseKit(null), bests: Object.fromEntries(STAGES.map((st) => [st.id, 0])) as Record<StageId, number>, cleared: [], stage: "wood", endless: Object.fromEntries(STAGES.map((st) => [st.id, 0])) as Record<StageId, number>, tower: 0, book: {}, taken: [], daily: { last: "", streak: 0 } };
  }
}
function writeRecord(change: Partial<Record0>): Record0 {
  const next = { ...readRecord(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // a full or blocked storage: the run still counts on screen
  }
  return next;
}

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
/** how long the farmer's draw and loose of the longbow shows, in milliseconds (three frames) */
const BOW_MS = 330;

/** points every `gap` along a path (from its start), at most `count`: a body evenly jointed whatever the frame rate */
function alongPath(path: Vec[], gap: number, count: number): Vec[] {
  const out: Vec[] = path.length ? [path[0]] : [];
  let want = gap;
  let run = 0;
  for (let i = 1; i < path.length && out.length < count; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    while (len > 0 && run + len >= want && out.length < count) {
      const k = (want - run) / len;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      want += gap;
    }
    run += len;
  }
  return out;
}

/** the dragon's colours: scales, their shade, the ink round it, its belly and horns, its eye */
const DRAGON_INK = "#0f2a33";
const DRAGON_SCALE = ["#3fd6c0", "#22a596", "#167a72"];
const DRAGON_GOLD = ["#fff1a8", "#ffd23f", "#e09a1c"];
/** the dragon's light, for its sparks */
const DRAGON_GLOW = ["#fff1a8", "#8ff5e4", "#ffd23f"];

/**
 * A dragon in flight, drawn in code: a body of scaled rings along where it has been (thinning to the tail, a golden
 * fin on every other ring), and a head with golden horns, a mane, an eye and whiskers, looking the way it flies.
 * Points are on the ground; the dragon flies `lift` above them, its shadow under the head.
 */
/**
 * A dragon in flight, drawn from its art: rings along where it has been, thinning to the tail (a golden fin on every
 * third), the tail turned to the last of them, the head turned the way it flies (never upside down, its jaw
 * snapping), and the pearl it chases just ahead, under a glow.
 */
function drawDragonArt(ctx: CanvasRenderingContext2D, art: BattleArt["dragon"], body: Vec[], lift: number, t: number, alpha: number) {
  if (body.length < 3) return;
  const n = body.length;
  const head = body[0];
  const ang = Math.atan2(head.y - body[2].y, head.x - body[2].x);
  ctx.save();
  ctx.globalAlpha = 0.28 * alpha;
  ctx.fillStyle = "#1b1030";
  ctx.beginPath();
  ctx.ellipse(head.x, head.y + 2, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  const turned = (sp: Sprite, x: number, y: number, a: number, k = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    if (Math.cos(a) < 0) ctx.scale(1, -1);
    ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.w * k, sp.h * k);
    ctx.restore();
  };
  const at = (i: number) => ({ x: body[i].x, y: body[i].y - lift - Math.sin(t / 90 - i * 0.7) * 1 });
  // the tail, joined to the ring before it
  const end = at(n - 1);
  const prev = at(n - 2);
  turned(art.tail, end.x, end.y, Math.atan2(prev.y - end.y, prev.x - end.x), 0.85);
  // the rings, tail to head
  for (let i = n - 2; i >= 1; i--) {
    const p = at(i);
    const k = 0.55 + 0.45 * (1 - i / n);
    const sp = i % 3 === 1 ? art.fin : art.body;
    ctx.drawImage(sp.img, p.x - sp.ax * k, p.y - sp.ay * k, sp.w * k, sp.h * k);
  }
  // the pearl ahead, then the head
  const h = at(0);
  const glow = 0.35 + Math.sin(t / 110) * 0.12;
  const px = h.x + Math.cos(ang) * 15;
  const py = h.y + Math.sin(ang) * 15 - 3 + Math.sin(t / 130) * 1.5;
  ctx.globalAlpha = glow * alpha;
  ctx.fillStyle = "#8ff5e4";
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.drawImage(art.pearl.img, px - art.pearl.ax * 0.6, py - art.pearl.ay * 0.6, art.pearl.w * 0.6, art.pearl.h * 0.6);
  turned(art.head[Math.floor(t / 110) % art.head.length], h.x, h.y, ang);
  ctx.restore();
}

function drawDragon(ctx: CanvasRenderingContext2D, body: Vec[], lift: number, t: number, alpha: number) {
  if (body.length < 2) return;
  const head = body[0];
  ctx.save();
  ctx.globalAlpha = 0.3 * alpha;
  ctx.fillStyle = "#1b1030";
  ctx.beginPath();
  ctx.ellipse(head.x, head.y + 2, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  const n = body.length;
  const size = (i: number) => 1.6 + 4.4 * Math.pow(1 - i / n, 0.8);
  // ink first, then the scales over it, tail to head
  for (const pass of [0, 1, 2])
    for (let i = n - 1; i >= 1; i--) {
      const p = body[i];
      const r = size(i);
      const y = p.y - lift - Math.sin(t / 90 - i * 0.7) * 0.8;
      if (pass === 0) {
        ctx.fillStyle = DRAGON_INK;
        ctx.beginPath();
        ctx.arc(p.x, y, r + 1, 0, Math.PI * 2);
        ctx.fill();
      } else if (pass === 1) {
        ctx.fillStyle = DRAGON_SCALE[i % 2 ? 1 : 0];
        ctx.beginPath();
        ctx.arc(p.x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = DRAGON_SCALE[2];
        ctx.fillRect(p.x - r * 0.6, y + r * 0.25, r * 1.2, r * 0.45);
        ctx.fillStyle = DRAGON_GOLD[0];
        ctx.fillRect(p.x - r * 0.35, y + r * 0.45, r * 0.7, r * 0.35);
      } else if (i % 2 === 0 && i < n - 1) {
        ctx.fillStyle = DRAGON_GOLD[1];
        ctx.beginPath();
        ctx.moveTo(p.x - r * 0.5, y - r * 0.6);
        ctx.lineTo(p.x, y - r - 3);
        ctx.lineTo(p.x + r * 0.5, y - r * 0.6);
        ctx.closePath();
        ctx.fill();
      }
    }
  // the head, looking from the ring behind it to where it is; never upside down
  const back = body[Math.min(2, n - 1)];
  const ang = Math.atan2(head.y - back.y, head.x - back.x);
  ctx.translate(head.x, head.y - lift);
  ctx.rotate(ang);
  if (Math.cos(ang) < 0) ctx.scale(1, -1);
  const jaw = Math.sin(t / 70) > 0.3 ? 1.2 : 0;
  // mane, flickering behind the head
  ctx.fillStyle = DRAGON_GOLD[2];
  for (let k = 0; k < 4; k++) {
    const flick = Math.sin(t / 60 + k) * 1.2;
    ctx.beginPath();
    ctx.moveTo(-2, -3 + k * 1.6);
    ctx.lineTo(-9 - k + flick, -6 + k * 2.6);
    ctx.lineTo(-3, -1 + k * 1.6);
    ctx.closePath();
    ctx.fill();
  }
  // horns
  ctx.fillStyle = DRAGON_INK;
  ctx.fillRect(-3, -9, 2.5, 6);
  ctx.fillRect(0, -10, 2.5, 7);
  ctx.fillStyle = DRAGON_GOLD[1];
  ctx.fillRect(-2.5, -8.5, 1.5, 5);
  ctx.fillRect(0.5, -9.5, 1.5, 6);
  // head and snout, with a jaw that snaps
  ctx.fillStyle = DRAGON_INK;
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(4, -5.5);
  ctx.lineTo(10, -2.5);
  ctx.lineTo(10, 0.5);
  ctx.lineTo(4, 1);
  ctx.lineTo(10, 1 + jaw);
  ctx.lineTo(9, 3.5 + jaw);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = DRAGON_SCALE[0];
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(4, -4.5);
  ctx.lineTo(9, -2);
  ctx.lineTo(9, 0);
  ctx.lineTo(-3, 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = DRAGON_GOLD[0];
  ctx.beginPath();
  ctx.moveTo(-3, 2);
  ctx.lineTo(8.5, 1.5 + jaw);
  ctx.lineTo(8, 2.8 + jaw);
  ctx.lineTo(-3, 4);
  ctx.closePath();
  ctx.fill();
  // eye, nostril
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(1, -3.5, 2.5, 2);
  ctx.fillStyle = "#e0453a";
  ctx.fillRect(2.2, -3.2, 1.2, 1.4);
  ctx.fillStyle = DRAGON_INK;
  ctx.fillRect(8, -2, 1, 1);
  // whiskers, trailing
  ctx.strokeStyle = DRAGON_GOLD[1];
  ctx.lineWidth = 0.8;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(7, -0.5);
    ctx.quadraticCurveTo(2, k * 4 + Math.sin(t / 80) * 2, -6, k * 5 + 1);
    ctx.stroke();
  }
  ctx.restore();
}

/** keys to skills: 1 to 4 the weapon's own (j, k, l the first three too), Space the dash */
const SKILL_KEYS: Record<string, number | "dash"> = { "1": 0, "2": 1, "3": 2, "4": 3, " ": "dash", j: 0, k: 1, l: 2 };

/**
 * The thumb stick at rest on a touch screen: low on the left, clear of the skill buttons on the right, so a
 * player sees where to put a thumb. A thumb down anywhere on the left still makes the stick there.
 */
const STICK = { x: 76, up: 100, rim: 44, reach: 36, knob: 18 };
/** where the stick rests, under the left thumb: on the full screen of a phone, clear of the notch and the home bar */
const stickHome = (cssH: number, full: boolean) => {
  const s = full ? safeInsets() : null;
  return { x: STICK.x + (s?.left ?? 0), y: cssH - STICK.up - (s?.bottom ?? 0) };
};
const coarseNow = () => window.matchMedia("(pointer: coarse)").matches;

/** screen pixels per map pixel: wide enough to see what comes, never so close the ground goes soft */
function zoomFor(cssW: number, cssH: number, dpr: number) {
  // an even number of device pixels to a map pixel: the ground and the sprites are drawn two pixels to a map pixel,
  // so each of their pixels lands on whole screen pixels; two (pixel for pixel, the sharpest) wherever the screen
  // can show about 560 by 340 of the clearing that way, more only on a small screen
  const even = (x: number) => Math.max(2, Math.round(x / 2) * 2);
  const least = even(1.3 * dpr);
  const fit = Math.min(cssW / 560, cssH / 340) * dpr;
  return Math.max(least, Math.max(2, Math.floor(fit / 2) * 2)) / dpr;
}

/** the sparks each weapon's skill gives off as it begins */
const ART_GLOW: Record<WeaponId, string[]> = {
  sword: ["#ffffff", "#bfe6ff", "#8fd3ff"],
  axe: ["#ffd23f", "#b99b68", "#ffffff"],
  spear: ["#fff3b0", "#8ff5e4", "#ffffff"],
  bow: ["#dff3ff", "#8fd3ff", "#ffffff"],
  staff: ["#c7a6ff", "#ffd23f", "#ffffff"],
};
/** each weapon's light: its big skills' magic circle and the colour it glows in */
const CIRCLE: Record<WeaponId, { sk: SkillFx; rgb: Rgb }> = {
  sword: { sk: "circle-sword", rgb: [255, 226, 130] },
  axe: { sk: "circle-fire", rgb: [255, 130, 40] },
  spear: { sk: "circle-dragon", rgb: [80, 240, 200] },
  bow: { sk: "circle-wind", rgb: [150, 255, 130] },
  staff: { sk: "circle-arcane", rgb: [190, 140, 255] },
};
type Rgb = readonly [number, number, number];
/** a raised skill's light: its weapon's colour once empowered (level 3), gold over it once awakened (level 5) */
const SKILL_RGB: Record<WeaponId, Rgb> = { sword: [140, 200, 255], axe: [255, 120, 40], spear: [80, 240, 200], bow: [150, 255, 130], staff: [190, 140, 255] };
const GOLD: Rgb = [255, 210, 80];
/** the light round what a raised skill sent out, and the sparks it sheds */
function aura(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, lv: number, rgb: Rgb, t: number, bits: Bit[]) {
  if (lv < 3) return;
  const pulse = 0.5 + 0.5 * Math.sin(t / 90 + x * 0.1);
  glow(ctx, x, y, size * (1.4 + 0.2 * pulse), rgb, 0.5);
  const shed = (color: string) => bits.push({ x: x + (Math.random() - 0.5) * size, y: y + (Math.random() - 0.5) * size, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 14, g: -6, life: 0.4, age: 0, color, size: 1 });
  if (Math.random() < 0.3) shed(`rgb(${rgb.join(",")})`);
  if (lv < 5) return;
  glow(ctx, x, y, size * (2 + 0.35 * pulse), GOLD, 0.42);
  if (Math.random() < 0.55) shed(Math.random() < 0.5 ? "#fff3b0" : "#ffd23f");
}
interface Fx { kind: "slash" | "summon" | "frost" | "boom" | "slam" | "zap" | "ghost" | "chest" | "whirl" | "quake" | "arrowfall" | "thrust" | "star" | "dust" | "circle" | "shock" | "spike" | "icicle"; x: number; y: number; age: number; life: number; ang?: number; r?: number; img?: Sprite; sk?: SkillFx; rgb?: Rgb }
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; color: string; size: number }
interface Float { x: number; y: number; age: number; text: string; color: string; big: boolean }

/** a later stage's ground still loading: the wood washed over in its colour */
const HAZE: Partial<Record<StageId, string>> = {
  ice: "rgba(214,236,255,0.55)",
  lava: "rgba(70,24,12,0.6)",
  desert: "rgba(230,190,120,0.6)",
  tomb: "rgba(150,120,70,0.6)",
  swamp: "rgba(40,70,40,0.6)",
  castle: "rgba(30,20,45,0.65)",
};
/** a colour written #rrggbb as its three parts */
const hexRgb = (c: string): Rgb => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** what the monsters throw that is drawn as a ball: its rim, its middle, its spark, the bits it trails */
const BALLS: Record<string, [string, string, string[] | null]> = {
  snow: ["#f4fbff", "#bfe0ff", null],
  fire: ["#f28a2e", "#fff3b0", ["#ffd23f", "#f28a2e"]],
  poison: ["#7ed957", "#e8ffb0", ["#c8ff6a", "#5a9a2a"]],
  curse: ["#9a5ad8", "#f0d8ff", ["#c77dff", "#5ee0d0"]],
};

const DEATH_COLORS: Record<MonsterId, string[]> = {
  slime: ["#7ed957", "#3f9a34", "#ffffff"],
  kingslime: ["#7ed957", "#3f9a34", "#ffcf3a"],
  bat: ["#8a5cc4", "#4b2d73"],
  mushroom: ["#e0453a", "#f3e3c3", "#ffffff"],
  skeleton: ["#ece7da", "#b4ad9a"],
  wolf: ["#8f95a3", "#5b606d", "#ffffff"],
  ghost: ["#f4f6ff", "#c3c9e6"],
  golem: ["#a3a392", "#6b6b5e", "#6fa04a"],
  iceslime: ["#bfe6ff", "#6fb7e8", "#ffffff"],
  icebat: ["#bfe6ff", "#6f9ad8"],
  icegolem: ["#dff3ff", "#8fc1e8", "#ffffff"],
  snowman: ["#ffffff", "#e8f4ff", "#f28a2e"],
  frostwolf: ["#8f95a3", "#bfe6ff", "#ffffff"],
  yeti: ["#ffffff", "#bfe6ff", "#5b8fd8"],
  frostgiant: ["#bfe6ff", "#6fb7e8", "#ffffff"],
  lavaslime: ["#f28a2e", "#e0453a", "#ffd23f"],
  firebat: ["#e0453a", "#5a2a20", "#ffd23f"],
  magmagolem: ["#3a2a24", "#f28a2e", "#ffd23f"],
  imp: ["#e0453a", "#f28a2e", "#ffd23f"],
  hellhound: ["#2a2a2e", "#f28a2e", "#ffd23f"],
  titan: ["#3a2a24", "#f28a2e", "#ffd23f"],
  phoenix: ["#ffd23f", "#f28a2e", "#e0453a", "#ffffff"],
  sandslime: ["#e8c27a", "#b98a3e", "#ffffff"],
  vulture: ["#8a5a32", "#e8d2a8", "#3a2a24"],
  sandgolem: ["#c9a46a", "#8a6a3e", "#5ee0d0"],
  cactus: ["#4f9a3a", "#2e6a2a", "#ffd23f"],
  fennec: ["#f0c890", "#c08a4a", "#ffffff"],
  sphinx: ["#e8c27a", "#b98a3e", "#5ee0d0"],
  djinn: ["#5b8fd8", "#ffd23f", "#bfe6ff"],
  scarab: ["#2fb5a0", "#d8a23a", "#ffd23f"],
  falcon: ["#a8743e", "#2fb5a0", "#e8d2a8"],
  guardian: ["#c9a46a", "#2fb5a0", "#ffd23f"],
  mummy: ["#e8dcc0", "#b8a888", "#5ee0d0"],
  jackal: ["#2a2a2e", "#ffd23f", "#f28a2e"],
  pharaoh: ["#ffd23f", "#2f6ad8", "#e8dcc0"],
  anubis: ["#2a2a2e", "#ffd23f", "#2fb5a0"],
  bogslime: ["#9a5ad8", "#5a2a8a", "#c8ff6a"],
  mosquito: ["#6a5a4a", "#c8ff6a", "#e0453a"],
  zombie: ["#6a9a5a", "#3a5a3a", "#8a6a4a"],
  shaman: ["#6aaa3a", "#c8ff6a", "#ece7da"],
  croc: ["#4f8a3a", "#2e5a2a", "#e8e0a0"],
  hydra: ["#3a8a5a", "#c8ff6a", "#9a5ad8"],
  witch: ["#5a2a8a", "#2a2a2e", "#c8ff6a"],
  shadowslime: ["#4a3a6a", "#2a1a3a", "#c77dff"],
  vampire: ["#3a1a2a", "#e0453a", "#8a2a3a"],
  darkknight: ["#3a3a4a", "#6a6a7a", "#c77dff"],
  wraith: ["#6a5a8a", "#c3b9e6", "#2a1a3a"],
  archer: ["#ece7da", "#b4ad9a", "#c77dff"],
  demonlord: ["#8a1a1a", "#2a1a1a", "#f28a2e"],
  blackdragon: ["#2a2a3a", "#c77dff", "#e0453a"],
  crab: ["#e0553a", "#ffb08a", "#ffffff"],
  jellyfish: ["#5ec8ff", "#c8f0ff", "#ffffff"],
  seagull: ["#ffffff", "#b8c0cc", "#ffcf3a"],
  seaturtle: ["#6aa83a", "#8a5a2a", "#d8c890"],
  pirate: ["#f3e3c3", "#c0392b", "#2a3550"],
  kingcrab: ["#c0392b", "#ffcf3a", "#ffb08a"],
  kraken: ["#1f7a6e", "#ffb02e", "#c8f0ff"],
};

/**
 * The Monster Wood: a clearing the farmer fights through in ten waves. Moving is the player's (keys, or a stick
 * on a touch screen), the plain attack is by itself, and four skills and a dash are on keys and buttons. Coins
 * dropped are paid into the wallet at the end; between waves, a rune is an English adjective to understand.
 */
/** what the wood may still pay today, of how much, and whether meeting the study goal doubled it */
export interface WoodPay {
  left: number;
  cap: number;
  boosted: boolean;
}

/** today's boss at the camp: its picture, its name with its traits, how strong, what it pays, and the days running */
function DailyCard({ tower, daily }: { tower: number; daily: { last: string; streak: number } }) {
  const day = todayKey();
  const boss = dailyBoss(day);
  const floor = dailyFloor(day, tower);
  const traits = towerTraits(floor);
  const done = daily.last === day;
  const next = dailyStreak(daily.last, daily.streak, day);
  // the streak still alive: beaten today or yesterday
  const alive = done || next > 1 ? daily.streak : 0;
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const mins = Math.max(1, Math.round((midnight.getTime() - Date.now()) / 60000));
  const st = stageById(towerStage(floor));
  return (
    <div className="mt-2 overflow-hidden rounded-2xl border-2 border-ink bg-[linear-gradient(160deg,#fff4c9,#ffd9a0)] shadow-[0_3px_0_0_var(--color-ink)]">
      <div className="flex items-center gap-3 p-3">
        <span className="relative grid size-[84px] shrink-0 place-items-center rounded-2xl border-2 border-ink bg-[radial-gradient(circle_at_50%_40%,#fff7d6,#f3b562)]">
          <MonsterPic kind={boss} size={74} />
          <span aria-hidden className="absolute -left-2 -top-2 text-xl">☀️</span>
        </span>
        <span className="min-w-0 flex-1">
          <span lang="en" className="block text-xs font-extrabold uppercase tracking-wide text-[#9a3412]">{"Today's boss"} · Trùm hôm nay</span>
          <span lang="en" className="block font-display text-xl font-bold capitalize leading-tight">{towerName(boss, traits)}</span>
          <span className="block text-xs text-ink-soft">{towerNameVi(boss, traits)}</span>
          <span className="mt-0.5 block text-xs font-semibold">
            {st.emoji} <span lang="en">{st.en}</span> · <span lang="en">Power: floor {floor}</span>
          </span>
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t-2 border-ink/15 bg-white/50 px-3 py-2 text-sm">
        {done ? (
          <span className="font-bold text-[#2f7a3a]">
            ✓ <span lang="en">Beaten today!</span> <span className="font-semibold text-ink-soft">· Trùm mới sau {Math.floor(mins / 60)} giờ {mins % 60} phút</span>
          </span>
        ) : (
          <span className="font-bold">
            🎁 <span lang="en">Reward</span>: +{dailyCoins(floor, next)} xu + <span lang="en">weapon chest</span>
          </span>
        )}
        <span className="font-extrabold text-[#c2410c]">
          🔥 <span lang="en">Streak {alive}</span> <span className="text-xs font-semibold text-ink-soft">(tối đa +{DAILY.streak * DAILY.streakMax} xu)</span>
        </span>
      </div>
    </div>
  );
}

export function BattleWorld({
  look,
  full,
  onFull,
  pay,
  onEarn,
  onLeave,
  coins = 0,
  spend = () => false,
  pet = null,
  prize = () => {},
  hunter = 1,
}: {
  /** the hunter's level out in the lands, for the stat points the character sheet gives */
  hunter?: number;
  /** a reward paid once under its key (the Monster Book's stars and pages) */
  prize?: (key: string, coins: number, reason: string) => void;
  /** the pet walking with the farmer, which comes into the wood: its kind, name and hearts */
  pet?: { kind: string; name: string; hearts: number } | null;
  /** the farm's coins, and paying the forge out of them */
  coins?: number;
  spend?: (n: number) => boolean;
  look: Look;
  full: boolean;
  onFull?: () => void;
  pay: WoodPay;
  onEarn: (coins: number) => number;
  onLeave: (r: BattleResult) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ cssW: 0, cssH: 0, dpr: 1, devW: 0, devH: 0 });
  const [ui, setUi] = useState<Ui>({ kind: "intro" });
  const [toasts, setToasts] = useState<{ id: number; kind: MonsterId }[]>([]);
  const [wave, setWave] = useState(1);
  // the weapons found so far and the one in hand (this component is only ever shown on the client, after a tap)
  const [armory, setArmory] = useState(() => readRecord());
  const [weapon, setWeapon] = useState<WeaponId>(armory.kit.weapon);
  const [tier, setTier] = useState<Tier>(armory.kit.tier);
  /** the weapon picked, for the keys before a run has begun */
  const weaponRef = useRef(weapon);
  useEffect(() => {
    weaponRef.current = weapon;
  }, [weapon]);
  /** the intro's two faces: into the fight, or the forge */
  const [camp, setCamp] = useState<"fight" | "forge" | "gear" | "skills" | "book">("fight");
  /** endless mode picked, on a stage already won */
  const [endless, setEndless] = useState(false);
  /** the run under way is endless (for the wave counter) */
  const [runEndless, setRunEndless] = useState(false);
  /** the stages, or the Boss Tower; the floor a climb starts from; whether the run under way is a climb */
  const [mode, setMode] = useState<"stage" | "tower" | "daily">("stage");
  /** the run under way is the Daily Boss */
  const [runDaily, setRunDaily] = useState(false);
  const [towerFrom, setTowerFrom] = useState(() => towerStarts(armory.tower).at(-1) ?? 1);
  const [runTower, setRunTower] = useState(false);
  /** the tower opens once the Monster Wood is won */
  const towerOpen = armory.cleared.includes("wood");
  /** a boss's shout in its rage, shown for a moment */
  const [rage, setRage] = useState<{ kind: MonsterId; line: number; at: number } | null>(null);
  useEffect(() => {
    if (!rage) return;
    const id = window.setTimeout(() => setRage(null), 3000);
    return () => window.clearTimeout(id);
  }, [rage]);
  /** the floor just begun, shown big for a moment */
  const [banner, setBanner] = useState<{ floor: number; at: number; daily?: boolean } | null>(null);
  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 2600);
    return () => window.clearTimeout(id);
  }, [banner]);
  /** a floor begins: its name said, shown over the wood, and the next floor's ground loaded ahead */
  const floorBegins = (floor: number) => {
    setBanner({ floor, at: Date.now() });
    speak(towerCall(floor).en);
    loadStageArt(towerStage(floor + 1));
  };
  /** the potions left in this run, for the buttons */
  const [pots, setPots] = useState<Record<PotionId, number>>(armory.kit.potions);
  /** the stage picked, and for the drawing before a run starts */
  const [stage, setStage] = useState<StageId>(armory.stage);
  const stageRef = useRef<StageId>(armory.stage);
  useEffect(() => {
    stageRef.current = stage;
    loadStageArt(stage);
  }, [stage]);
  const drinkQ = useRef<PotionId | null>(null);
  /** the kit changed and kept */
  const updateKit = (fn: (k: Kit) => Kit) => {
    const next = writeRecord({ kit: fn(readRecord().kit) });
    setArmory(next);
    return next.kit;
  };
  /* ---- the forge */
  const buyWeapon = (id: WeaponId) => {
    if (!spend(FORGE.buy[id])) return;
    updateKit((k) => addWeapon(k, id));
    play("buy");
  };
  const forgeWeapon = (id: WeaponId, t: 1 | 2) => {
    const k0 = readRecord().kit;
    if (countOf(k0.gear, id, t) < 2 || !spend(FORGE.merge[t])) return;
    const k = updateKit((k1) => merge(k1, id, t));
    setWeapon(k.weapon);
    setTier(k.tier);
    play("level");
  };
  /* ---- the skills */
  const levelSkill = (id: SkillId) => {
    const cost = nextCost(readRecord().kit, id);
    if (cost === null || !spend(cost)) return;
    updateKit((k) => levelUp(k, id));
    play("level");
  };
  /* ---- armour and rings */
  const buyArmor = (id: ArmorId) => {
    if (readRecord().kit.armors.includes(id) || !spend(armorById(id).price)) return;
    updateKit((k) => addArmor(k, id));
    play("buy");
    speak(armorById(id).en);
  };
  const buyRing = (id: RingId) => {
    if (readRecord().kit.rings.includes(id) || !spend(ringById(id).price)) return;
    updateKit((k) => addRing(k, id));
    play("buy");
    speak(ringById(id).en);
  };
  /** the Monster Book's waiting coins taken: each star and page paid once */
  const takeBook = () => {
    const rec = readRecord();
    const due = bookRewards(rec.book, rec.taken);
    if (!due.length) return;
    for (const r of due) prize(r.key, r.coins, `Monster Book: ${r.en}`);
    setArmory(writeRecord({ taken: [...rec.taken, ...due.map((r) => r.key)] }));
    play("coin");
  };
  const buyPotion = (id: PotionId) => {
    if (readRecord().kit.potions[id] >= 5 || !spend(POTIONS[id].price)) return;
    const k = updateKit((k1) => addPotion(k1, id));
    setPots(k.potions);
    play("buy");
  };
  /** chests opened and not yet shown */
  const chestQ = useRef<{ weapon: WeaponId; coins: number }[]>([]);
  const battle = useRef<Battle | null>(null);
  const uiRef = useRef<Ui>(ui);
  const fullRef = useRef(full);
  useEffect(() => {
    fullRef.current = full;
  }, [full]);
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
  const live = useRef({ look, onEarn, prize });
  useEffect(() => {
    live.current = { look, onEarn, prize };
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
    const kit = updateKit((k) => choose(k, weapon, tier));
    setArmory(writeRecord({ stage }));
    const endlessOn = endless && armory.cleared.includes(stage);
    const day = todayKey();
    const daily = mode === "daily" && towerOpen;
    const climb = (mode === "tower" || daily) && towerOpen;
    const from = daily ? dailyFloor(day, armory.tower) : towerStarts(armory.tower).includes(towerFrom) ? towerFrom : 1;
    if (climb) loadStageArt(towerStage(from));
    battle.current = newBattle(rand, {
      stage,
      weapon: kit.weapon,
      tier: kit.tier,
      plus: kit.plus,
      owned: WEAPONS.filter((w) => hasWeapon(kit.gear, w.id)).map((w) => w.id),
      potions: kit.potions,
      skills: kit.skills,
      armor: kit.armor,
      ring: kit.ring,
      bonus: heroBonus(kit, hunter),
      pet: pet && PET_FIGHT[pet.kind] ? { kind: pet.kind, hearts: pet.hearts } : null,
      endless: endlessOn,
      mastery: masteryOf(readRecord().book),
      ...(climb ? { tower: from, towerBest: armory.tower } : {}),
      ...(daily ? { daily: true, dailyChest: readRecord().daily.last !== day } : {}),
    });
    setRunEndless(endlessOn && !climb);
    setRunTower(climb && !daily);
    setRunDaily(daily);
    setBanner(null);
    if (daily) {
      setBanner({ floor: from, at: Date.now(), daily: true });
      speak(`Today's boss: ${towerCall(from).en.replace(/^Floor \d+: /, "")}`);
    } else if (climb) floorBegins(from);
    setPots(kit.potions);
    chestQ.current = [];
    paidRef.current = false;
    paidSum.current = 0;
    setWave(Math.max(1, battle.current.wave));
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
    const { book, stars } = addToBook(rec.book, b.killsBy);
    if (b.daily) {
      // the Daily Boss: its coins the first win of the day, and the days running
      const day = todayKey();
      const first = won && rec.daily.last !== day;
      const streak = first ? dailyStreak(rec.daily.last, rec.daily.streak, day) : rec.daily.streak;
      const bonus = first ? dailyCoins(b.wave, streak) : 0;
      if (first) live.current.prize(`daily:${day}`, bonus, "Daily Boss");
      const saved = writeRecord({ kills: rec.kills + b.kills, runs: rec.runs + 1, book, ...(first ? { daily: { last: day, streak } } : {}) });
      setArmory(saved);
      return { paid, cleared: won ? 1 : 0, record: false, best: 0, unlocked: null, stars, daily: { paid: bonus, streak, first } };
    }
    if (b.tower) {
      const was = rec.tower;
      const saved = writeRecord({ tower: Math.max(was, cleared), kills: rec.kills + b.kills, runs: rec.runs + 1, book });
      setArmory(saved);
      // the next climb starts from the highest floor it may
      setTowerFrom(towerStarts(saved.tower).at(-1) ?? 1);
      return { paid, cleared, record: cleared > was, best: saved.tower, unlocked: null, stars, daily: null };
    }
    if (b.endless) {
      const was = rec.endless[b.stage];
      const saved = writeRecord({ endless: { ...rec.endless, [b.stage]: Math.max(was, cleared) }, kills: rec.kills + b.kills, runs: rec.runs + 1, book });
      setArmory(saved);
      return { paid, cleared, record: cleared > was, best: saved.endless[b.stage], unlocked: null, stars, daily: null };
    }
    const was = rec.bests[b.stage];
    const record = cleared > was;
    const bests = { ...rec.bests, [b.stage]: Math.max(was, cleared) };
    // all ten waves won: the next stage opens
    const k = STAGES.findIndex((s) => s.id === b.stage);
    const next = won && !rec.cleared.includes(b.stage) ? (STAGES[k + 1]?.id ?? null) : null;
    const saved = writeRecord({ best: bests.wood, bests, cleared: won && !rec.cleared.includes(b.stage) ? [...rec.cleared, b.stage] : rec.cleared, kills: rec.kills + b.kills, runs: rec.runs + 1, book });
    setArmory(saved);
    return { paid, cleared, record, best: bests[b.stage], unlocked: next, stars, daily: null };
  };
  const leave = () => {
    const b = battle.current;
    if (b && b.phase !== "over" && b.phase !== "won") settle(false);
    onLeave({ coins: paidSum.current, picked: b?.coins ?? 0, waves: b ? (b.phase === "won" ? WAVES : clearedOf(b)) : 0, kills: b?.kills ?? 0 });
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
      } else if (SKILL_KEYS[k] !== undefined && !u) {
        e.preventDefault();
        const slot = SKILL_KEYS[k];
        const held = battle.current?.hero.weapon ?? weaponRef.current;
        castQ.current = slot === "dash" ? "dash" : KITS[held][slot];
      } else if ((k === "q" || k === "e") && !u) {
        e.preventDefault();
        drinkQ.current = k === "q" ? "hp" : "mp";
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
    const ctx0 = canvas.getContext("2d")!;
    /** the canvas drawn on: ctx0, or its golden face while an awakened skill is drawn */
    let ctx = ctx0;
    const dpr = view.dpr;
    const zoom = zoomFor(view.cssW, view.cssH, dpr);
    const s = zoom * dpr;
    const touch = coarseNow();
    const viewW = view.cssW / zoom;
    const viewH = view.cssH / zoom;
    // the drawn art once it has loaded; until then the code-drawn clearing and monsters
    let art = battleArt();
    loadSkillArt();
    let arena: HTMLCanvasElement | null = null;
    let mobs = art?.mobs ?? codeMobs();
    let hero = framesFor(live.current.look);
    let lookNow = live.current.look;
    let bowF = art ? inLook(art.bow, lookNow) : null;
    /** the farmer's last blow with the weapon in hand (when, which way, aimed where), and last draw of the bow */
    let swung: { t: number; facing: Facing; ang: number } | null = null;
    let aimed: { t: number; facing: Facing } | null = null;
    const stopArt = onSheetArt(() => (hero = framesFor(lookNow)));
    const stopBattleArt = onBattleArt(() => {
      art = battleArt();
      if (!art) return;
      mobs = art.mobs;
      bowF = inLook(art.bow, lookNow);
    });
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
    /** an ultimate's flash of its weapon's light over the screen */
    let ultFlash = 0;
    let ultRgb: Rgb = [255, 255, 255];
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
        if (art) {
          bowF = inLook(art.bow, lookNow);
        }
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
        const dx = (j.x - j.ox) / STICK.reach;
        const dy = (j.y - j.oy) / STICK.reach;
        const l = Math.hypot(dx, dy);
        mx = l > 1 ? dx / l : dx;
        my = l > 1 ? dy / l : dy;
      }
      if (b && !uiRef.current && b.phase === "fight") {
        const was = b.phase;
        step(b, { move: { x: mx, y: my }, cast: castQ.current, drink: drinkQ.current }, dt, rand);
        castQ.current = null;
        drinkQ.current = null;
        // ---- what happened: effects, sounds, and the next screen
        let zaps = 0;
        for (const e of b.events) {
          if (e.type === "hit") {
            floats.push({ x: e.x, y: e.y, age: 0, text: e.crit ? `${e.dmg}!` : String(e.dmg), color: e.crit ? "#ffd23f" : "#ffffff", big: e.crit });
            sound("pop", 90);
          } else if (e.type === "die") {
            burst(e.x, e.y - 5, DEATH_COLORS[e.kind], MONSTERS[e.kind].boss ? 60 : 14, MONSTERS[e.kind].boss ? 110 : 60);
            if (MONSTERS[e.kind].boss) shake = still ? 0 : 0.5;
          } else if (e.type === "cast") {
            if (e.skill === "dragon") {
              fx.push({ kind: "summon", x: e.x, y: e.y, age: 0, life: 0.6 });
              burst(e.x, e.y - 8, DRAGON_GLOW, 26, 80);
            }
            if (e.skill === "storm") stormFlash = 0.35;
            const sk = skillById(e.skill);
            if (e.skill !== "dash") burst(e.x, e.y - 8, ART_GLOW[b.hero.weapon], sk.ult ? 40 : 12, sk.ult ? 110 : 60);
            if (e.skill !== "dash" && b.hero.weapon !== "bow") {
              const f = b.hero.face;
              swung = { t, facing: facingOf(f.x, f.y), ang: Math.atan2(f.y, f.x) };
            }
            if (e.skill === "dragonfury") fx.push({ kind: "summon", x: e.x, y: e.y, age: 0, life: 0.8 });
            // a big skill opens its weapon's magic circle under the farmer; an ultimate a wide one, with a flash
            if (sk.ult || sk.cd >= 4) {
              const c = CIRCLE[b.hero.weapon];
              fx.push({ kind: "circle", x: e.x, y: e.y, age: 0, life: sk.ult ? 1.2 : 0.75, r: sk.ult ? 120 : 64, sk: c.sk, rgb: c.rgb });
              if (sk.ult) {
                fx.push({ kind: "shock", x: e.x, y: e.y, age: 0, life: 0.6, r: 90, rgb: c.rgb });
                ultFlash = still ? 0.12 : 0.32;
                ultRgb = c.rgb;
                shake = still ? 0 : Math.max(shake, 0.2);
              }
            }
            // a raised skill: its magic circle every time (empowered), and a golden shockwave once awakened
            if (e.skill !== "dash" && e.lv >= 3 && !(sk.ult || sk.cd >= 4)) {
              const c = CIRCLE[b.hero.weapon];
              fx.push({ kind: "circle", x: e.x, y: e.y, age: 0, life: 0.6, r: 48, sk: c.sk, rgb: SKILL_RGB[b.hero.weapon] });
            }
            if (e.skill !== "dash" && e.lv >= 5) {
              fx.push({ kind: "shock", x: e.x, y: e.y, age: 0, life: 0.5, r: 70, rgb: GOLD });
              burst(e.x, e.y - 10, ["#ffd23f", "#fff3b0", "#ffffff"], 22, 90);
            }
            // a big skill says its English name
            if (sk.ult || sk.cd >= 4) speak(sk.en);
            sound(e.skill === "frost" || e.skill === "icearrow" ? "water" : sk.ult ? "level" : e.skill === "dash" ? "tap" : "buy", 0);
          } else if (e.type === "hurt") {
            hurtFlash = 0.3;
            shake = still ? 0 : Math.max(shake, 0.18);
            const h = b.hero;
            floats.push({ x: h.x, y: h.y - 22, age: 0, text: `-${e.dmg}`, color: "#ff6b5e", big: false });
            sound("wrong", 200);
          } else if (e.type === "bite") {
            burst(e.x, e.y, ["#ffffff", "#ffd23f"], 5, 40);
          } else if (e.type === "pick") {
            sound(e.kind === "coin" ? "coin" : "quest", 60);
            if (e.kind !== "coin") floats.push({ x: b.hero.x, y: b.hero.y - 22, age: 0, text: e.kind === "heart" ? "+18 ❤" : "+25 MP", color: e.kind === "heart" ? "#ff8fb1" : "#8fc1ff", big: false });
          } else if (e.type === "boom") {
            fx.push({ kind: "boom", x: e.x, y: e.y, age: 0, life: 0.3, r: e.r });
            burst(e.x, e.y, ["#ffd23f", "#f28a2e", "#e0453a", "#ffffff"], 22, 80);
            shake = still ? 0 : Math.max(shake, 0.08);
            sound("splash", 80);
          } else if (e.type === "slash") {
            // with a longbow in hand, a blow up close is the bow's draw too; any other weapon swings in the hand
            const w = b.hero.weapon;
            if (w === "bow") {
              fx.push({ kind: "slash", x: e.x, y: e.y, age: 0, life: 0.16, ang: e.ang });
              aimed = { t, facing: facingOf(Math.cos(e.ang), Math.sin(e.ang)) };
            } else {
              swung = { t, facing: facingOf(Math.cos(e.ang), Math.sin(e.ang)), ang: e.ang };
              // where the blow lands, when it lands: each weapon's own flash
              const rgb = TRAIL[w][b.hero.tier - 1];
              const hex = `rgb(${rgb.join(",")})`;
              const at = { sword: -0.05, axe: -0.15, spear: -0.08, staff: -0.12, bow: 0 }[w];
              const ix = e.x + Math.cos(e.ang) * 6;
              const iy = e.y + Math.sin(e.ang) * 4;
              fx.push({ kind: "star", x: ix, y: iy, age: at, life: 0.2, r: w === "axe" ? 26 : w === "staff" ? 18 : 16 });
              if (w === "axe") {
                fx.push({ kind: "quake", x: ix, y: iy + 6, age: at, life: 0.45, r: 12 });
                fx.push({ kind: "dust", x: ix, y: iy + 4, age: at, life: 0.4, r: 14 });
              }
              if (w === "staff") fx.push({ kind: "shock", x: ix, y: iy + 6, age: at, life: 0.35, r: 22, rgb });
              burst(ix, iy, [hex, "#ffffff"], w === "axe" ? 10 : 6, 60);
            }
          }
          else if (e.type === "slam") {
            fx.push({ kind: "slam", x: e.x, y: e.y, age: 0, life: 0.45, r: e.r });
            burst(e.x, e.y, ["#b99b68", "#8a6a40", "#ffffff"], 30, 100);
            shake = still ? 0 : Math.max(shake, 0.3);
            sound("buy", 0);
          } else if (e.type === "zap") {
            // one strike after another, a moment apart; the drawn storm takes longer (cloud, pillar, strike)
            fx.push({ kind: "zap", x: e.x, y: e.y, age: -0.035 * zaps++, life: art ? 0.62 : 0.28, r: Math.random() * 1000 });
          }
          else if (e.type === "new") {
            const id = ++toastId;
            setToasts((list) => [...list, { id, kind: e.kind }]);
            window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 3800);
            speak(MONSTERS[e.kind].en);
          } else if (e.type === "clear") sound("level", 0);
          else if (e.type === "upgrade") speak("Level up! Two dragons.");
          else if (e.type === "rage") {
            // the boss's shout, over the wood for a moment, and said aloud
            setRage({ kind: e.kind, line: e.line, at: Date.now() });
            speak(RAGE_LINES[e.line].en);
            sound("chop", 0);
            burst(e.x, e.y - 20, ["#ff3b2f", "#ff9b3d", "#ffd23f"], 34, 110);
          }
          else if (e.type === "strike") {
            if (e.kind === "thrust") {
              fx.push({ kind: "thrust", x: e.x, y: e.y, age: 0, life: 0.22, r: e.r, ang: e.ang });
              sound("pop", 60);
            } else if (e.kind === "flysword") {
              fx.push({ kind: "star", x: e.x, y: e.y, age: 0, life: 0.22, r: 22 });
              burst(e.x, e.y, ["#ffffff", "#bfe6ff", "#8fd3ff"], 10, 70);
              sound("pop", 70);
            } else if (e.kind === "spike") {
              // a spike of rock bursting up, the ground cracked under it, dust thrown out
              fx.push({ kind: "quake", x: e.x, y: e.y, age: 0, life: 0.6, r: e.r * 1.2 });
              fx.push({ kind: "spike", x: e.x, y: e.y, age: 0, life: 0.7, r: e.r });
              fx.push({ kind: "dust", x: e.x - 8, y: e.y + 2, age: 0, life: 0.45, r: 16 });
              fx.push({ kind: "dust", x: e.x + 8, y: e.y + 2, age: 0.05, life: 0.5, r: 14 });
              burst(e.x, e.y - 6, ["#b99b68", "#8a6a40", "#efe2c4"], 10, 90);
              shake = still ? 0 : Math.max(shake, 0.12);
              sound("tap", 40);
            } else if (e.kind === "blizzard") {
              // icicles coming down over the ring
              for (let i = 0; i < 5; i++) {
                const a = Math.random() * Math.PI * 2;
                const d = Math.sqrt(Math.random()) * e.r;
                fx.push({ kind: "icicle", x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * 0.55, age: -i * 0.035, life: 0.34, ang: 0 });
              }
              sound("water", 80);
            } else if (e.kind === "sword") {
              fx.push({ kind: "quake", x: e.x, y: e.y, age: 0, life: 0.5, r: e.r * 1.4 });
              fx.push({ kind: "star", x: e.x, y: e.y - 6, age: 0, life: 0.25, r: e.r * 2.4 });
              fx.push({ kind: "shock", x: e.x, y: e.y, age: 0, life: 0.45, r: e.r * 2.2, rgb: [255, 236, 170] });
              burst(e.x, e.y - 4, ["#ffffff", "#bfe6ff", "#ffd23f"], 14, 80);
              shake = still ? 0 : Math.max(shake, 0.12);
              sound("pop", 40);
            } else if (e.kind === "chop") {
              // the ground split along the axe's line, a flash where it bit hardest
              const a = e.ang ?? 0;
              const len = e.len ?? 120;
              for (let i = 0; i < 4; i++) {
                const d = (len * (i + 0.5)) / 4;
                fx.push({ kind: "quake", x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, age: -i * 0.04, life: 0.7, r: e.r });
                fx.push({ kind: "shock", x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, age: -i * 0.04, life: 0.5, r: e.r * 1.6, rgb: [255, 210, 80] });
              }
              fx.push({ kind: "star", x: e.x + Math.cos(a) * len * 0.75, y: e.y + Math.sin(a) * len * 0.75 - 6, age: 0, life: 0.3, r: e.r * 3 });
              burst(e.x, e.y, ["#ffd23f", "#fff3b0", "#b99b68", "#ffffff"], 50, 140);
              shake = still ? 0 : Math.max(shake, 0.45);
              sound("splash", 0);
            } else if (e.kind === "rain") {
              for (let i = 0; i < 7; i++) fx.push({ kind: "arrowfall", x: e.x + (Math.random() - 0.5) * e.r * 1.6, y: e.y + (Math.random() - 0.5) * e.r * 0.9, age: -Math.random() * 0.12, life: 0.4 });
              sound("tap", 60);
            } else {
              fx.push({ kind: "boom", x: e.x, y: e.y, age: 0, life: 0.45, r: e.r });
              fx.push({ kind: "shock", x: e.x, y: e.y, age: 0, life: 0.6, r: e.r * 1.8, rgb: [255, 150, 50] });
              fx.push({ kind: "quake", x: e.x, y: e.y, age: 0, life: 0.6, r: e.r * 1.1 });
              burst(e.x, e.y - 6, ["#ffd23f", "#f28a2e", "#e0453a", "#c7a6ff", "#ffffff"], 50, 130);
              shake = still ? 0 : Math.max(shake, 0.4);
              sound("splash", 0);
            }
          } else if (e.type === "drink") {
            const left = { ...b.potions };
            updateKit((k) => withPotions(k, left));
            setPots(left);
            sound("water", 0);
            burst(e.x, e.y - 12, e.potion === "hp" ? ["#ff6b6b", "#ffd0d0", "#ffffff"] : ["#4a90ff", "#bfe0ff", "#ffffff"], 18, 50);
          }
          else if (e.type === "chest") {
            chestQ.current.push({ weapon: e.weapon, coins: e.coins });
            fx.push({ kind: "chest", x: e.x, y: e.y, age: 0, life: 1.4 });
            updateKit((k) => addWeapon(k, e.weapon));
            sound("level", 0);
            burst(b.hero.x, b.hero.y - 10, ["#ffd23f", "#fff3b0", "#ffffff"], 26, 90);
          } else if (e.type === "shoot") {
            sound("tap", 160);
            if (b.hero.weapon === "bow") aimed = { t, facing: facingOf(Math.cos(e.ang), Math.sin(e.ang)) };
            else swung = { t, facing: facingOf(Math.cos(e.ang), Math.sin(e.ang)), ang: e.ang };
          }
        }
        // dash afterimages
        if (b.hero.dashT > 0 || b.hero.charge2) fx.push({ kind: "ghost", x: b.hero.x, y: b.hero.y, age: 0, life: 0.2, img: heroSprite(b, t) });
        const now = b.phase as Battle["phase"];
        let next: Ui = null;
        if (was === "fight" && now === "rune") {
          const offers = offerRunes(b, rand);
          const won = b.events.find((e) => e.type === "floor");
          const bonus = won?.type === "floor" ? won.bonus : 0;
          if (won) sound("level", 0);
          // every rune taken (a long endless run or climb): straight on to the next wave
          if (offers.length) next = { kind: "rune", offers, have: offers.map((id) => b.hero.runes[id] ?? 0), bonus };
          else {
            startWave(b, rand);
            setWave(b.wave);
            if (b.tower) floorBegins(b.wave);
          }
        }
        if (now === "over" || now === "won") {
          const r = settle(now === "won");
          if (r) next = { kind: "end", won: now === "won", wave: b.wave, coins: b.coins, paid: r.paid, kills: b.kills, best: r.best, record: r.record, stage: b.stage, unlocked: r.unlocked, endless: b.endless, tower: b.tower && !b.daily, stars: r.stars, daily: r.daily };
        }
        // a chest opened comes first; what was to follow waits behind it
        const box = chestQ.current.shift();
        if (box) {
          speak(weaponById(box.weapon).en);
          setUi({ kind: "chest", ...box, then: next });
        } else if (next) setUi(next);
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
      const where = b?.stage ?? stageRef.current;
      const ground = where === "wood" ? null : stageArt(where)?.arena;
      if (ground) ctx.drawImage(ground.img, ground.x, ground.y, ground.w, ground.h);
      else if (art) {
        const a = art.arena;
        ctx.drawImage(a.img, a.x, a.y, a.w, a.h);
      } else {
        arena ??= drawArena();
        ctx.drawImage(arena, -WOODS, -WOODS);
      }
      if (where !== "wood" && !ground) {
        // the stage's ground still loading: the wood, frozen over or scorched
        ctx.fillStyle = HAZE[where] ?? "rgba(70,24,12,0.6)";
        ctx.fillRect(-WOODS - 400, -WOODS - 400, 2400, 1800);
      }
      // the swamp's poison pools: a sickly green over them, bubbles rising and popping
      if (stageById(where).ground === "poison") {
        ctx.save();
        for (const [k, p] of PATCHES.entries()) {
          // the pools are drawn in the picture: only a soft breathing sheen over them, fading out to their rims
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(1, p.ry / p.rx);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.rx);
          g.addColorStop(0, `rgba(170,255,90,${0.12 + 0.05 * Math.sin(t / 600 + k)})`);
          g.addColorStop(1, "rgba(170,255,90,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          for (let n = 0; n < Math.ceil(p.rx / 8); n++) {
            const u = ((t / 1000) * 0.6 + n * 0.37 + k * 0.21) % 1;
            const a = n * 2.4 + k;
            const bx = p.x + Math.cos(a) * p.rx * 0.6 * ((n % 3) / 3 + 0.2);
            const by = p.y + Math.sin(a) * p.ry * 0.6 * ((n % 3) / 3 + 0.2);
            ctx.strokeStyle = `rgba(210,255,140,${0.8 * (1 - u)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.arc(bx, by, 0.8 + u * 2.2, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      // the tomb's cursed sand: a violet glow breathing over each patch, motes of the curse drifting up out of it
      if (stageById(where).ground === "curse") {
        ctx.save();
        for (const [k, p] of PATCHES.entries()) {
          const pulse = 0.5 + 0.5 * Math.sin(t / 700 + k * 1.3);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(1, p.ry / p.rx);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.rx);
          g.addColorStop(0, `rgba(170,90,255,${0.32 + 0.12 * pulse})`);
          g.addColorStop(0.7, `rgba(140,60,230,${0.18 + 0.08 * pulse})`);
          g.addColorStop(1, "rgba(120,40,200,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          for (let n = 0; n < Math.ceil(p.rx / 7); n++) {
            const u = ((t / 1000) * 0.45 + n * 0.29 + k * 0.17) % 1;
            const a = n * 2.4 + k;
            const mx = p.x + Math.cos(a) * p.rx * 0.75 * ((n % 4) / 4 + 0.15);
            const my = p.y + Math.sin(a) * p.ry * 0.75 * ((n % 4) / 4 + 0.15) - u * 14;
            ctx.fillStyle = `rgba(225,180,255,${0.85 * Math.sin(u * Math.PI)})`;
            ctx.fillRect(mx - 0.8, my - 0.8, 1.6, 1.6);
          }
        }
        ctx.restore();
      }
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
      // the stick, where the thumb went down; on a touch screen, waiting at home (fainter) while no thumb is on it
      const home = stickHome(view.cssH, fullRef.current);
      const st = j ?? (touch && !uiRef.current ? { ox: home.x, oy: home.y, x: home.x, y: home.y } : null);
      if (st) {
        ctx.globalAlpha = j ? 0.5 : 0.3;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(st.ox * dpr, st.oy * dpr, STICK.rim * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2 * dpr;
        ctx.stroke();
        ctx.globalAlpha = j ? 0.85 : 0.55;
        ctx.fillStyle = INK;
        const l = Math.min(STICK.reach, Math.hypot(st.x - st.ox, st.y - st.oy));
        const a = Math.atan2(st.y - st.oy, st.x - st.ox);
        ctx.beginPath();
        ctx.arc((st.ox + Math.cos(a) * l) * dpr, (st.oy + Math.sin(a) * l) * dpr, STICK.knob * dpr, 0, Math.PI * 2);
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
      if (ultFlash > 0) {
        // an ultimate: its weapon's light bursting from the middle of the screen
        ultFlash -= dt;
        const [R, G, B] = ultRgb;
        const a = Math.max(0, ultFlash) * 2;
        const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75);
        g.addColorStop(0, `rgba(255,255,255,${a * 0.5})`);
        g.addColorStop(0.35, `rgba(${R},${G},${B},${a * 0.35})`);
        g.addColorStop(1, `rgba(${R},${G},${B},${a * 0.12})`);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      if (b) hud(b);
      raf = requestAnimationFrame(frame);
    };

    const facingOf = (x: number, y: number): Facing => (Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up");
    /** the farmer: drawing the bow for a moment after each shot (once its frames have loaded), else walking or standing (the weapon in hand is drawn over) */
    const heroSprite = (b: Battle, t: number): Sprite => {
      const h = b.hero;
      if (h.weapon === "bow" && bowF && art && aimed && t - aimed.t < BOW_MS) {
        const k = Math.min(2, Math.floor(((t - aimed.t) / BOW_MS) * 3));
        const img = bowF[aimed.facing][k];
        const at = art.bowAt[aimed.facing][k];
        return { img, w: img.width / 2, h: img.height / 2, ax: at.ax, ay: at.ay };
      }
      const list = hero[facingOf(h.face.x, h.face.y)];
      const img = h.moving ? list[1 + (Math.floor(h.walk * 10) % 4)] : list[0];
      const { w, h: ih } = sizeOf(img);
      return { img, w, h: ih, ax: w / 2, ay: ih - 1 };
    };
    /** a sprite standing on (x, y), on whole sprite pixels */
    const put = (sp: Sprite, x: number, y: number) => ctx.drawImage(sp.img, Math.round((x - sp.ax) * 2) / 2, Math.round((y - sp.ay) * 2) / 2, sp.w, sp.h);
    /** an effect's frame at u (0 to 1) of its life: sized so its widest frame is w map pixels, turned by ang, squashed onto the ground */
    const fxPut = (list: Sprite[], u: number, x: number, y: number, w: number, ang = 0, squash = 1) => {
      const sp = list[Math.min(list.length - 1, Math.floor(u * list.length))];
      const k = w / Math.max(...list.map((f) => f.w));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, squash);
      if (ang) ctx.rotate(ang);
      ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.w * k, sp.h * k);
      ctx.restore();
    };
    /** which of a monster's two frames: its action where the drawing has one, else a step or a flap */
    const frameOf = (b: Battle, m: Battle["mobs"][number]) => {
      if (m.frozenUntil > b.t) return 0;
      const beat = (hz: number) => Math.floor((b.t + m.seed) * hz) % 2;
      const act = MONSTERS[m.kind].act;
      if (act === "slam") return m.mode === "slam" ? 1 : 0;
      if (act === "king") return m.mode === "leap" ? 1 : 0;
      // the wood's wolf crouches in its second frame; the later ones lunge in theirs
      if (act === "charge") return m.mode === "wind" || (m.kind !== "wolf" && m.mode === "charge") ? 1 : 0;
      if (act === "throw") return m.shootCd < 0.35 ? 1 : 0;
      if (act === "giant" || act === "flyer") return m.mode === "walk" ? (act === "flyer" ? beat(3) : 0) : 1;
      return beat(act === "weave" ? 9 : act === "fade" ? 2 : 4);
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
      // where a weapon skill will land: the rain's ring, the meteor's ring filling up
      for (const z of b.zones) {
        const k = Math.max(0, Math.min(1, (b.t - z.from) / Math.max(0.01, z.at - z.from)));
        if (z.kind === "chop") {
          // the giant axe's line, lighting up as it comes
          ctx.save();
          ctx.translate(z.x, z.y);
          ctx.rotate(Math.atan2(z.dir!.y, z.dir!.x));
          ctx.fillStyle = `rgba(255,210,63,${0.12 + 0.25 * k})`;
          ctx.fillRect(0, -z.r * 0.6, z.len!, z.r * 1.2);
          ctx.fillStyle = "rgba(255,243,176,0.45)";
          ctx.fillRect(0, -z.r * 0.6, z.len! * k, z.r * 1.2);
          ctx.restore();
          continue;
        }
        if (z.kind === "spike") continue;
        if (z.kind === "blizzard") {
          // frost spreading on the ground, snow blowing over it
          glow(ctx, z.x, z.y, z.r * 1.2, [150, 210, 255], 0.35, 0.55);
          if (art) {
            ctx.globalAlpha = 0.55;
            fxPut(art.fx.frost, 0.35 + (((t / 110) % 4) / 4) * 0.5, z.x, z.y + 2, z.r * 2.6, 0, 0.6);
            ctx.globalAlpha = 1;
          }
          for (let i = 0; i < 2; i++) bits.push({ x: z.x + (Math.random() - 0.3) * z.r * 2, y: z.y - 50 - Math.random() * 30, vx: -30, vy: 70, g: 0, life: 0.75, age: 0, color: Math.random() > 0.3 ? "#ffffff" : "#bfe6ff", size: Math.random() > 0.7 ? 2 : 1 });
        }
        const gold = z.kind === "meteor" || z.kind === "sword";
        ctx.fillStyle = gold ? `rgba(255,160,60,${0.1 + 0.2 * k})` : "rgba(143,211,255,0.16)";
        ctx.beginPath();
        ctx.ellipse(z.x, z.y, z.r, z.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = gold ? "#ffd23f" : "#dff3ff";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2]);
        ctx.lineDashOffset = -t / 60;
        ctx.stroke();
        ctx.setLineDash([]);
        if (gold) {
          ctx.fillStyle = "rgba(255,210,63,0.35)";
          ctx.beginPath();
          ctx.ellipse(z.x, z.y, z.r * k, z.r * 0.55 * k, 0, 0, Math.PI * 2);
          ctx.fill();
        }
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
        const bob = Math.round(Math.sin(t / 200 + p.id));
        if (p.kind === "chest") drawChest(ctx, Math.round(p.x), y, t, art?.chest[0]);
        else if (art) put(art.pick[p.kind], p.x, y + (p.kind === "coin" ? 0 : bob));
        else if (p.kind === "coin") drawCoin(ctx, Math.round(p.x), y, t + p.id * 37);
        else drawPickup(ctx, p.kind, Math.round(p.x), y + bob);
      }
      // the ground cracking (the quake, a giant sword's or axe's blow) and the rage's ring of fire, under everyone
      for (const e of fx) {
        if (e.age < 0) continue;
        const u = Math.min(1, e.age / e.life);
        if (e.kind === "circle") {
          // the magic circle: opening out, turning, bright, then fading
          const open = Math.min(1, u / 0.18);
          const fade = u < 0.65 ? 1 : (1 - u) / 0.35;
          glow(ctx, e.x, e.y, e.r! * 0.75 * open, e.rgb!, 0.35 * fade, 0.55);
          ctx.globalAlpha = fade;
          if (!putSkill(ctx, e.sk!, e.x, e.y, e.r! * (0.7 + 0.3 * open) * open, t / 900, 0.55)) shockwave(ctx, e.x, e.y, e.r! * 0.5, 0.4, e.rgb!);
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = fade * (0.35 + 0.25 * Math.sin(t / 60));
          putSkill(ctx, e.sk!, e.x, e.y, e.r! * open * 0.98, t / 900, 0.55);
          ctx.restore();
        } else if (e.kind === "quake") {
          ctx.globalAlpha = 0.9 * (u < 0.45 ? 1 : (1 - u) / 0.55);
          putSkill(ctx, "crack", e.x, e.y, e.r! * 1.7 * Math.min(1, 0.5 + u * 4), 0, 0.55);
        } else if (e.kind === "shock") {
          shockwave(ctx, e.x, e.y, e.r!, u, e.rgb!);
          glow(ctx, e.x, e.y, e.r! * 0.6, e.rgb!, 0.5 * (1 - u), 0.55);
        }
      }
      ctx.globalAlpha = 1;
      // the drawn effects that lie on the ground (the whirl, the frost), under everyone
      if (art) {
        for (const e of fx) {
          if ((e.kind !== "frost" && e.kind !== "summon" && e.kind !== "zap") || e.age < 0) continue;
          const u = Math.min(1, e.age / e.life);
          ctx.globalAlpha = Math.min(1, (1 - u) * 2);
          if (e.kind === "zap") {
            if (u > 0.3) fxPut(art.storm.impact, (u - 0.3) / 0.7, e.x, e.y + 2, 56);
          } else if (e.kind === "summon") fxPut(art.dragon.summon, u, e.x, e.y + 2, 74);
          else fxPut(art.fx.frost, u, e.x, e.y + 4, 176, 0, 0.6);
        }
        ctx.globalAlpha = 1;
      }
      // everyone, back to front
      const items: { y: number; draw: () => void }[] = [];
      for (const m of b.mobs) {
        const def = MONSTERS[m.kind];
        // the stage's own drawing, else the wood's monster it moves like (drawn, or in code)
        const art = stageArt(b.stage)?.mobs[m.kind] ?? mobs[m.kind] ?? mobs[def.base];
        items.push({
          y: m.y,
          draw: () => {
            const set = b.t - m.hitAt < 0.09 ? art.flash : m.slowUntil > b.t ? art.cold : art;
            const frames = m.face > 0 ? set.right : set.left;
            const sp = frames[frameOf(b, m)];
            let x = m.x;
            const act = def.act;
            let lift = act === "weave" ? 8 + Math.round(Math.sin(b.t * 6 + m.seed) * 2) : act === "flyer" ? 18 + Math.round(Math.sin(b.t * 3 + m.seed) * 3) : 0;
            // the drawn walkers bob a pixel as they go
            if ((act === "walk" || act === "throw" || act === "charge" || act === "giant") && m.frozenUntil <= b.t) lift += Math.round(Math.abs(Math.sin((b.t + m.seed) * 9)));
            if (act === "charge" && m.mode === "wind") x += Math.round(Math.sin(t / 25));
            if (act === "slam" && m.mode === "slam") lift = 3;
            if (act === "king" && m.mode === "leap") lift = Math.round(Math.sin(Math.min(1, 1 - m.modeT / 1.1) * Math.PI) * 34);
            const big = m.elite ? 1.3 : 1;
            // a boss in its rage: a red glow beating fast round it
            if (m.rage) {
              const beat = 0.5 + 0.5 * Math.sin(b.t * 11 + m.seed);
              const cy = m.y - lift - sp.ay * 0.5;
              glow(ctx, m.x, cy, sp.w * 0.8, [255, 50, 30], 0.35 + 0.25 * beat);
            }
            drawShadow(ctx, Math.round(m.x), Math.round(m.y), Math.max(6, Math.round(sp.w * 0.7 * big)));
            // an elite: a red glow pulsing round it, and drawn a size up
            if (m.elite) {
              const pulse = 0.5 + 0.5 * Math.sin(b.t * 5 + m.seed);
              // drawn over, not added, so it shows on bright sand and snow too
              const cy = m.y - lift - sp.ay * 0.5;
              const aura = ctx.createRadialGradient(m.x, cy, 0, m.x, cy, sp.w * 0.85);
              aura.addColorStop(0, `rgba(230,30,20,${0.3 + 0.2 * pulse})`);
              aura.addColorStop(1, "rgba(230,30,20,0)");
              ctx.fillStyle = aura;
              ctx.fillRect(m.x - sp.w, cy - sp.w, sp.w * 2, sp.w * 2);
              glow(ctx, m.x, cy, sp.w * 0.9, [255, 90, 40], 0.3 + 0.2 * pulse);
              ctx.strokeStyle = `rgba(255,80,40,${0.55 + 0.35 * pulse})`;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.ellipse(m.x, m.y, sp.w * 0.55, sp.w * 0.2, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.globalAlpha = act === "fade" ? ((b.t + m.seed) % 3 > 2 ? 0.25 : 0.85) : 1;
            if (big !== 1) ctx.drawImage(sp.img, x - sp.ax * big, m.y - lift - sp.ay * big, sp.w * big, sp.h * big);
            else put(sp, x, m.y - lift);
            ctx.globalAlpha = 1;
            // a little health bar once hurt (the bosses' is at the top of the screen)
            if (!def.boss && (m.hp < m.maxHp || m.elite)) {
              const w = Math.max(10, Math.min(m.elite ? 28 : 22, Math.round(sp.w * big) - 2));
              const bx = Math.round(m.x - w / 2);
              const by = Math.round(m.y - sp.ay * big - lift - 3);
              ctx.fillStyle = m.elite ? "#ffd23f" : INK;
              ctx.fillRect(bx - 0.5, by - 0.5, w + 1, 2);
              ctx.fillStyle = "#e0453a";
              ctx.fillRect(bx, by, Math.max(0, (w * m.hp) / m.maxHp), 1);
            }
          },
        });
      }
      const pal = b.pal;
      if (pal) {
        items.push({
          y: pal.y,
          draw: () => drawPet(ctx, pal.kind, Math.round(pal.x), Math.round(pal.y), { left: pal.left, moving: pal.moving, walk: pal.walk, trick: null }, sheetArt()?.pets ?? null),
        });
      }
      items.push({
        y: h.y,
        draw: () => {
          const sp = heroSprite(b, t);
          drawShadow(ctx, Math.round(h.x), Math.round(h.y) - 1, 12);
          drawPlusAura(ctx, Math.round(h.x), Math.round(h.y), h.plus, t);
          // the weapon in hand (not the bow, which is in the drawing): behind the farmer when they face away
          const facing = facingOf(h.face.x, h.face.y);
          const blowP = swung ? (t - swung.t) / BLOW_MS[h.weapon] : 1;
          const held = () => drawHeld(ctx, h.weapon, h.tier, h.x, h.y, facing, t, h.moving, swung && blowP < 1 ? { p: blowP, ang: swung.ang } : null, h.plus);
          if (h.invuln > 0 && h.dashT <= 0 && Math.floor(t / 70) % 2) ctx.globalAlpha = 0.35;
          if (heldBehind(facing)) held();
          put(sp, h.x, h.y);
          if (!heldBehind(facing)) held();
          ctx.globalAlpha = 1;
        },
      });
      items.sort((p, q) => p.y - q.y).forEach((it) => it.draw());
      // the spear's charge: a gust of wind and dust before the farmer, dust left behind
      if (h.charge2) {
        const d = h.charge2.dir;
        if (putSkill(ctx, "gust", h.x + d.x * 16, h.y - 8 + d.y * 16, 46, Math.atan2(d.y, d.x)) && Math.random() < 0.5)
          fx.push({ kind: "dust", x: h.x - d.x * 6 + (Math.random() - 0.5) * 8, y: h.y + (Math.random() - 0.5) * 4, age: 0, life: 0.45, r: 12 + Math.random() * 6 });
      }
      // the meteor falling onto its ring
      const drawZoneTop = (z: Battle["zones"][number]) => {
        const k0 = Math.max(0, Math.min(1, (b.t - z.from) / Math.max(0.01, z.at - z.from)));
        if (z.kind === "sword") {
          // a giant sword coming down point first
          const y = z.y - (1 - k0 * k0) * 150;
          // a streak of light behind it, and light gathering where it will strike
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const tr = ctx.createLinearGradient(0, y - 110, 0, y - 20);
          tr.addColorStop(0, "rgba(180,220,255,0)");
          tr.addColorStop(1, "rgba(220,240,255,0.55)");
          ctx.fillStyle = tr;
          ctx.fillRect(z.x - 6, y - 110, 12, 90);
          ctx.restore();
          glow(ctx, z.x, z.y, z.r * 1.6, [255, 236, 170], 0.25 + 0.45 * k0, 0.55);
          glow(ctx, z.x, y - 20, 18, [220, 240, 255], 0.5);
          drawBigSword(ctx, z.x, y, 1);
          return;
        }
        if (z.kind === "chop") {
          // a golden ghost of an axe, raised, then brought down along its line
          const ang = Math.atan2(z.dir!.y, z.dir!.x);
          ctx.save();
          ctx.translate(z.x, z.y - 8);
          ctx.rotate(ang);
          ctx.globalAlpha = 0.55 + 0.4 * k0;
          drawGhostAxe(ctx, z.len!, z.r, 1 - k0);
          ctx.restore();
          ctx.globalAlpha = 1;
          return;
        }
        if (z.kind !== "meteor") return;
        const k = Math.max(0, Math.min(1, (b.t - z.from) / Math.max(0.01, z.at - z.from)));
        const mx = z.x + (1 - k) * 70;
        const my = z.y - 6 - (1 - k) * 170;
        if (Math.random() < 0.9) bits.push({ x: mx + (Math.random() - 0.5) * 6, y: my, vx: 30 + Math.random() * 20, vy: -60 - Math.random() * 30, g: 0, life: 0.3, age: 0, color: ["#ffd23f", "#f28a2e", "#e0453a"][Math.floor(Math.random() * 3)], size: 2 });
        const size = 5 + z.r / 12;
        glow(ctx, z.x, z.y, z.r * (0.6 + k * 0.8), [255, 120, 30], 0.2 + 0.4 * k, 0.55);
        glow(ctx, mx, my, size * 5, [255, 140, 40], 0.7);
        if (putSkill(ctx, "meteor", mx, my, size * 9)) return;
        if (art) fxPut(art.fx.fireball.slice(1), ((t / 70) % 3) / 3, mx, my, size * 8, Math.atan2(170, -70));
        else {
          ctx.fillStyle = "rgba(255,140,40,0.4)";
          ctx.beginPath();
          ctx.arc(mx, my, size + 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f28a2e";
          ctx.beginPath();
          ctx.arc(mx, my, size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff3b0";
          ctx.fillRect(Math.round(mx - 2), Math.round(my - 2), 3, 3);
        }
      };
      for (const z of b.zones) {
        const zlv = z.lv ?? 1;
        if (zlv >= 3) aura(ctx, z.x, z.y, z.r * 0.8, zlv, SKILL_RGB[b.hero.weapon], t, bits);
        if (zlv >= 5) {
          ctx = awakeCtx(ctx0);
        }
        drawZoneTop(z);
        ctx = ctx0;
      }
      // the dragons, over everyone: a body along where each has been, fading in and out
      for (const d of b.dragons) {
        const body = alongPath([{ x: d.x, y: d.y }, ...d.trail], 5, 15);
        const alpha = Math.min(1, d.age / 0.08, (DRAGON.life - d.age) / 0.25);
        const lv = d.lv ?? 1;
        aura(ctx, d.x, d.y - 8, 16, lv, SKILL_RGB.spear, t, bits);
        if (lv >= 5) {
          ctx = awakeCtx(ctx0);
        }
        if (art) drawDragonArt(ctx, art.dragon, body, 12, t, alpha);
        else drawDragon(ctx, body, 10, t, alpha);
        ctx = ctx0;
        if (Math.random() < 0.6) bits.push({ x: d.x + (Math.random() - 0.5) * 6, y: d.y - 10, vx: (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 10, g: 10, life: 0.35, age: 0, color: DRAGON_GLOW[Math.floor(Math.random() * 3)], size: 1 });
      }
      // shots
      const drawShot = (sh: Battle["shots"][number]) => {
        const spark = (x: number, y: number, color: string, vx = 0, vy = 0) => bits.push({ x, y, vx, vy, g: 0, life: 0.3, age: 0, color, size: 1 });
        if (sh.kind === "tornado") {
          drawTornado(ctx, sh, t, spark);
          return;
        }
        if (sh.kind === "flysword") {
          drawFlySword(ctx, sh, t, spark);
          return;
        }
        if (sh.kind === "fireaxe") {
          drawFireAxe(ctx, sh, t, spark);
          return;
        }
        if (sh.kind === "arrow" && sh.from === "hero" && sh.style && sh.style !== "bow") {
          const tier = b.hero.tier;
          if (drawBasicShot(ctx, sh, t, TRAIL[sh.style][tier - 1], crispPic(sh.style, tier), spark)) return;
        }
        if (sh.kind === "wave" || sh.kind === "axe" || sh.kind === "ice" || sh.kind === "phoenix") {
          drawSkillShot(ctx, sh, t, (x, y, color, vx = 0, vy = 0) => bits.push({ x, y, vx, vy, g: 0, life: 0.3, age: 0, color, size: 1 }));
          return;
        }
        if (sh.kind === "fireball" && art) {
          if (Math.random() < 0.5) bits.push({ x: sh.x, y: sh.y, vx: -sh.vx * 0.1 + (Math.random() - 0.5) * 10, vy: -sh.vy * 0.1 - 10, g: -20, life: 0.25, age: 0, color: Math.random() > 0.5 ? "#ffd23f" : "#f28a2e", size: 1 });
          // the flying frames (the first is the spark it starts from), flickering
          fxPut(art.fx.fireball.slice(1), ((t / 70) % 3) / 3, sh.x, sh.y, 6 * sh.r + 6, Math.atan2(sh.vy, sh.vx));
        } else if (sh.kind === "arrow" && art) {
          const sp = sh.style === "bow" ? art.shots.arrow : sh.style === "staff" ? art.shots.orb : art.shots.dart;
          fxPut([sp], 0, sh.x, sh.y, sp.w, Math.atan2(sh.vy, sh.vx));
          if (sh.style !== "bow" && Math.random() < 0.4) bits.push({ x: sh.x, y: sh.y, vx: -sh.vx * 0.05, vy: -sh.vy * 0.05, g: 0, life: 0.2, age: 0, color: sh.style === "staff" ? "#c7a6ff" : "#bfe6ff", size: 1 });
        } else if (BALLS[sh.kind]) {
          // a snowball, or a ball of fire, poison or a curse trailing sparks
          const [rim, mid, trail] = BALLS[sh.kind];
          if (trail && Math.random() < 0.7) bits.push({ x: sh.x, y: sh.y, vx: -sh.vx * 0.1 + (Math.random() - 0.5) * 10, vy: -sh.vy * 0.1 - 10, g: -20, life: 0.25, age: 0, color: trail[Math.random() > 0.5 ? 0 : 1], size: 1 });
          if (trail) glow(ctx, sh.x, sh.y, sh.r * 3.5, hexRgb(rim), 0.45);
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, sh.r + 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = rim;
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mid;
          ctx.fillRect(Math.round(sh.x - 1), Math.round(sh.y - 1), 2, 2);
        } else if (sh.kind === "bone" && art) {
          fxPut([art.shots.bone], 0, sh.x, sh.y, art.shots.bone.w, Math.floor(t / 60) * (Math.PI / 4));
        } else if (sh.kind === "arrow") {
          ctx.save();
          ctx.translate(Math.round(sh.x), Math.round(sh.y));
          ctx.rotate(Math.atan2(sh.vy, sh.vx));
          if (sh.style === "bow") {
            // an arrow: shaft, head, feathers
            ctx.fillStyle = INK;
            ctx.fillRect(-7, -1, 12, 2);
            ctx.fillStyle = "#c08a4a";
            ctx.fillRect(-6, -0.5, 9, 1);
            ctx.fillStyle = "#ecf0f8";
            ctx.fillRect(3, -1, 2, 2);
            ctx.fillStyle = "#e0453a";
            ctx.fillRect(-7, -1.5, 2, 1);
            ctx.fillRect(-7, 0.5, 2, 1);
          } else if (sh.style === "staff") {
            // a bolt of violet light
            ctx.fillStyle = "rgba(180,120,255,0.35)";
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#e9d8ff";
            ctx.fillRect(-1.5, -1.5, 3, 3);
          } else {
            // a dart of blue light
            ctx.fillStyle = "rgba(143,211,255,0.5)";
            ctx.fillRect(-7, -1.5, 11, 3);
            ctx.fillStyle = "#f4fbff";
            ctx.fillRect(-5, -0.5, 9, 1);
          }
          ctx.restore();
          if (sh.style !== "bow" && Math.random() < 0.5) bits.push({ x: sh.x, y: sh.y, vx: -sh.vx * 0.05, vy: -sh.vy * 0.05, g: 0, life: 0.2, age: 0, color: sh.style === "staff" ? "#c7a6ff" : "#bfe6ff", size: 1 });
        } else if (sh.kind === "fireball") {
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
      };
      for (const sh of b.shots) {
        const lv = sh.from === "hero" ? (sh.lv ?? 1) : 1;
        aura(ctx, sh.x, sh.y, Math.max(8, sh.r * 1.6), lv, SKILL_RGB[b.hero.weapon], t, bits);
        if (lv >= 5) {
          ctx = awakeCtx(ctx0);
        }
        drawShot(sh);
        ctx = ctx0;
      }
      // effects
      for (let k = fx.length - 1; k >= 0; k--) {
        const e = fx[k];
        e.age += dt;
        if (e.age >= e.life) {
          fx.splice(k, 1);
          continue;
        }
        // not begun yet (a strike waiting its turn)
        if (e.age < 0) continue;
        const u = e.age / e.life;
        ctx.globalAlpha = 1 - u;
        if ((e.kind === "quake" && hasSkill("crack")) || e.kind === "circle" || e.kind === "shock") {
          // drawn on the ground, under everyone
        } else if (e.kind === "spike") {
          // bursting up, standing, then sinking back into the ground
          const rise = u < 0.12 ? u / 0.12 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
          ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
          if (!putSkill(ctx, "spikes", e.x, e.y + 4, e.r! * (1.15 + ((e.x * 7) % 3) * 0.08), 0, Math.max(0.05, rise * (rise > 0.95 && u < 0.2 ? 1.12 : 1)))) {
            ctx.fillStyle = "#8a6a40";
            ctx.beginPath();
            ctx.moveTo(e.x - 6, e.y + 3);
            ctx.lineTo(e.x, e.y + 3 - 22 * rise);
            ctx.lineTo(e.x + 6, e.y + 3);
            ctx.fill();
          }
        } else if (e.kind === "icicle") {
          // falling at a slant, then shattering where it lands
          const fall = Math.min(1, u / 0.55);
          ctx.globalAlpha = 1;
          if (fall < 1) {
            const x = e.x + 36 * (1 - fall);
            const y = e.y - 80 * (1 - fall);
            glow(ctx, x, y - 6, 10, [150, 210, 255], 0.5);
            if (!putSkill(ctx, "icicle", x, y, 13)) {
              ctx.fillStyle = "#bfe6ff";
              ctx.fillRect(Math.round(x) - 1, Math.round(y) - 10, 2, 10);
            }
          } else {
            if (!e.ang) {
              e.ang = 1;
              burst(e.x, e.y - 2, ["#ffffff", "#bfe6ff", "#8fd3ff"], 8, 60);
            }
            const v = (u - 0.55) / 0.45;
            glow(ctx, e.x, e.y, 14 * (1 - v) + 4, [170, 220, 255], 0.7 * (1 - v), 0.6);
            ctx.globalAlpha = 1 - v;
            putSkill(ctx, "star", e.x, e.y - 2, 14 * (0.6 + v * 0.5), v);
          }
        } else if (e.kind === "star") {
          // the flash of a heavy blow: quick to open, quick to go
          glow(ctx, e.x, e.y, e.r! * 0.8, [255, 230, 150], 0.8 * (1 - u));
          ctx.globalAlpha = u < 0.3 ? 1 : (1 - u) / 0.7;
          putSkill(ctx, "star", e.x, e.y, e.r! * (0.5 + Math.min(1, u * 3) * 0.6), u * 0.6);
        } else if (e.kind === "dust") {
          ctx.globalAlpha = (1 - u) * 0.85;
          putSkill(ctx, "dust", e.x, e.y - u * 6, e.r! * (0.6 + u * 0.6));
        } else if (e.kind === "thrust" && hasSkill("beam")) {
          for (let i = 1; i <= 3; i++) glow(ctx, e.x + Math.cos(e.ang!) * e.r! * i * 0.3, e.y + Math.sin(e.ang!) * e.r! * i * 0.3, 20, [255, 220, 120], 0.45 * (1 - u));
          ctx.globalAlpha = u < 0.4 ? 1 : (1 - u) / 0.6;
          putSkill(ctx, "beam", e.x + Math.cos(e.ang!) * 4, e.y + Math.sin(e.ang!) * 4, e.r! * (0.75 + Math.min(1, u * 4) * 0.4), e.ang!);
        } else if (e.kind === "arrowfall" && hasSkill("arrowdown")) {
          // an arrow coming straight down, sticking in the ground, a puff where it lands
          const land = Math.min(1, u * 1.6);
          ctx.globalAlpha = u < 0.8 ? 1 : (1 - u) / 0.2;
          putSkill(ctx, "arrowdown", e.x, e.y - 60 * (1 - land), 14);
          if (land >= 1) {
            ctx.globalAlpha = (1 - u) * 1.5;
            putSkill(ctx, "dust", e.x, e.y, 10 + (u - 0.6) * 20, 0, 0.6);
          }
        } else if (e.kind === "thrust") {
          // the spear's streak of light along its thrust
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.rotate(e.ang!);
          ctx.globalAlpha = 1 - u;
          ctx.fillStyle = "rgba(255,243,176,0.6)";
          ctx.fillRect(4, -3, e.r! * (0.6 + u * 0.4), 6);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(4, -1, e.r! * (0.6 + u * 0.4), 2);
          ctx.beginPath();
          ctx.moveTo(e.r! * (0.6 + u * 0.4) + 4, -4);
          ctx.lineTo(e.r! * (0.6 + u * 0.4) + 12, 0);
          ctx.lineTo(e.r! * (0.6 + u * 0.4) + 4, 4);
          ctx.fill();
          ctx.restore();
        } else if (e.kind === "whirl") {
          // a cut of the whirlwind: a bright arc round the farmer
          ctx.globalAlpha = 1 - u;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.5 * (1 - u) + 0.5;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, e.r! * (0.8 + u * 0.3), e.r! * 0.55 * (0.8 + u * 0.3), 0, e.ang!, e.ang! + 2.4);
          ctx.stroke();
        } else if (e.kind === "quake") {
          // the ground cracking out in rings
          for (const s of [1, 0.65]) {
            ctx.globalAlpha = (1 - u) * s;
            ctx.strokeStyle = s === 1 ? "#efe2c4" : "#ffd23f";
            ctx.lineWidth = 3 * (1 - u) + 0.5;
            const rr = e.r! * (0.2 + u * 0.9) * s;
            ctx.beginPath();
            ctx.ellipse(e.x, e.y, rr, rr * 0.55, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = INK;
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + 0.3;
            const l = e.r! * Math.min(1, u * 2.5) * 0.8;
            ctx.globalAlpha = 1 - u;
            ctx.beginPath();
            ctx.moveTo(e.x, e.y);
            ctx.lineTo(e.x + Math.cos(a) * l, e.y + Math.sin(a) * l * 0.55);
            ctx.strokeStyle = "rgba(60,40,20,0.7)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        } else if (e.kind === "arrowfall") {
          // an arrow coming straight down, sticking in the ground
          const y = e.y - 60 * (1 - Math.min(1, u * 1.6));
          ctx.globalAlpha = 1;
          ctx.fillStyle = INK;
          ctx.fillRect(Math.round(e.x) - 1, Math.round(y) - 11, 2, 11);
          ctx.fillStyle = "#c08a4a";
          ctx.fillRect(Math.round(e.x) - 0.5, Math.round(y) - 10, 1, 9);
          ctx.fillStyle = "#e0453a";
          ctx.fillRect(Math.round(e.x) - 1.5, Math.round(y) - 11, 3, 2);
          ctx.fillStyle = "#ecf0f8";
          ctx.fillRect(Math.round(e.x) - 1, Math.round(y) - 1, 2, 2);
        } else if (art && e.kind !== "ghost" && e.kind !== "slam") {
          // the drawn effects carry their own fading, so only a little more here
          ctx.globalAlpha = Math.min(1, (1 - u) * 2);
          if (e.kind === "slash") {
            // a blow up close with the bow in hand
            fxPut(art.fx.slash, u, e.x, e.y, 22, e.ang);
          } else if (e.kind === "boom") fxPut(art.fx.boom, u, e.x, e.y - 4, e.r! * 2.8);
          else if (e.kind === "chest") {
            // the lid opens on its gold, then the open chest fades away
            ctx.globalAlpha = u < 0.7 ? 1 : (1 - u) / 0.3;
            put(art.chest[u < 0.25 ? 1 : 2], e.x, e.y);
          }
          else if (e.kind === "zap") {
            // the cloud gathers over the monster, the pillar comes down from it in the middle of its time
            ctx.globalAlpha = Math.min(1, (1 - u) * 3);
            fxPut(art.storm.cloud, u, e.x, e.y - 84, 58);
            if (u > 0.22 && u < 0.8) {
              const v = (u - 0.22) / 0.58;
              // the first crack briefly, the blazing pillar longest, then its branches and its fading
              const sp = art.storm.pillar[v < 0.12 ? 0 : v < 0.5 ? 1 : v < 0.8 ? 2 : 3];
              const k = 84 / Math.max(...art.storm.pillar.map((p) => p.h));
              ctx.globalAlpha = 1;
              ctx.drawImage(sp.img, e.x - sp.ax * k, e.y + 2 - sp.ay * k, sp.w * k, sp.h * k);
            }
          }
        } else if (e.kind === "slash") {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 7 + u * 3, e.ang! - 1.1 + u * 0.6, e.ang! + 1.1 + u * 0.6);
          ctx.stroke();
        } else if (e.kind === "summon") {
          // a ring of light on the ground, opening out, with marks of runes turning on it
          const r = 8 + u * 30;
          ctx.globalAlpha = 1 - u;
          ctx.strokeStyle = "#8ff5e4";
          ctx.lineWidth = 2.5 * (1 - u) + 0.5;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, r, r * 0.7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#ffd23f";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, r * 0.72, r * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#e8fbff";
          for (let k = 0; k < 8; k++) {
            const a = u * 3 + (k * Math.PI) / 4;
            ctx.fillRect(Math.round(e.x + Math.cos(a) * r * 0.86) - 1, Math.round(e.y + Math.sin(a) * r * 0.6) - 1, 2, 2);
          }
          ctx.globalAlpha = 1;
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
          ctx.globalAlpha = (1 - u) * 0.4;
          put(e.img, e.x, e.y);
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
        const left = sk.ult ? 1 - h.charge / 100 : sk.cd ? h.cds[sk.id] / (sk.cd * (sk.id === "dash" ? 1 : h.stats.cdMul)) : 0;
        el.style.setProperty("--cd", String(Math.max(0, Math.min(1, left))));
        el.dataset.ready = String(left <= 0 && h.mp >= sk.mp);
        if (sk.id === "dragon") el.dataset.lv = String(h.dragonLv);
      }
      const boss = b.mobs.find((m) => MONSTERS[m.kind].boss);
      if (bossBox.current) bossBox.current.style.display = boss ? "" : "none";
      if (boss && bossBar.current) bossBar.current.style.width = `${(100 * boss.hp) / boss.maxHp}%`;
      if (boss && bossName.current) {
        // in the tower, with its traits: "Swift, furious frost giant"
        const traits = b?.tower ? b.traits : [];
        const en = towerName(boss.kind, traits);
        bossName.current.textContent = `${boss.rage ? "😡 " : ""}${en[0].toUpperCase()}${en.slice(1)} · ${towerNameVi(boss.kind, traits)}`;
      }
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      stopArt();
      stopBattleArt();
    };
  }, [view]);

  /* ---- between waves: a rune, then its word */
  /** a chest's weapon taken in hand, or left (it is kept in the armory either way); then what was waiting */
  const closeChest = (take: boolean) => {
    const b = battle.current;
    if (!b || ui?.kind !== "chest") return;
    if (take) {
      // the best of that weapon there is
      const t = bestTier(readRecord().kit.gear, ui.weapon) || 1;
      equip(b, ui.weapon, t);
      setWeapon(ui.weapon);
      setTier(t);
      updateKit((k) => choose(k, ui.weapon, t));
      play("buy");
    }
    const box = chestQ.current.shift();
    if (box) {
      speak(weaponById(box.weapon).en);
      setUi({ kind: "chest", ...box, then: ui.then });
    } else setUi(ui.then);
    if (!ui.then) canvasRef.current?.focus({ preventScroll: true });
  };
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
    if (b.tower) floorBegins(b.wave);
    canvasRef.current?.focus({ preventScroll: true });
  };
  // number keys pick on the rune screens
  useEffect(() => {
    if (!ui || (ui.kind !== "rune" && ui.kind !== "quiz" && ui.kind !== "answer" && ui.kind !== "chest")) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (ui.kind === "chest" && (n === 1 || n === 2)) closeChest(n === 1);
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

  // my-auto: centred in the screen when there is room, from the top when there is not (nothing cut off above)
  const card = "pointer-events-auto my-auto w-full max-w-lg rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-[0_5px_0_0_var(--color-ink)]";
  return (
    <div ref={wrapRef} className={`relative h-full overflow-hidden bg-[#2f5e2b] ${full ? "safe-full" : "rounded-[1.25rem] border-[2.5px] border-ink shadow-[0_6px_0_0_var(--color-ink)]"}`}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Rừng quái vật. Phím mũi tên hoặc W A S D để đi, đánh thường là tự động, phím 1 2 3 4 dùng kỹ năng, phím cách để lướt, Esc để tạm dừng. Trên màn hình cảm ứng: kéo nút tròn ở góc trái dưới (hoặc kéo ngón tay ở bất cứ đâu bên trái) để đi, bấm các nút kỹ năng bên phải."
        className="block h-full w-full touch-none outline-none"
        style={{ imageRendering: "pixelated" }}
        onPointerDown={(e) => {
          canvasRef.current?.focus({ preventScroll: true });
          const r = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          if (x < r.width * 0.65) {
            // a thumb on the stick at home moves it from its middle; anywhere else on the left, a stick is made there
            const home = stickHome(r.height, full);
            const atHome = Math.hypot(x - home.x, y - home.y) <= STICK.rim + 12;
            joy.current = atHome ? { id: e.pointerId, ox: home.x, oy: home.y, x, y } : { id: e.pointerId, ox: x, oy: y, x, y };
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
      <div className="pointer-events-none absolute left-[calc(0.5rem+var(--sl))] right-[calc(0.5rem+var(--sr))] top-[calc(0.5rem+var(--st))] z-30 flex items-start justify-between gap-2">
        <div className="pointer-events-auto w-48 rounded-2xl border-2 border-ink bg-card/95 p-2 shadow-[0_3px_0_0_var(--color-ink)] sm:w-60">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              {runDaily ? "☀️ Daily Boss" : runTower ? `🗼 Tầng ${wave}` : `Đợt ${wave}${runEndless ? " ♾️" : `/${WAVES}`}`}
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
          <p className="mt-1 truncate text-[11px] font-bold text-ink-soft">
            <WeaponIcon id={weapon} tier={tier} size={16} className="mr-0.5 inline-block align-[-3px] [image-rendering:auto]" /> <span lang="en">{weaponName(weapon, tier).en}</span> {tier > 1 && <span className="text-[#c98a00]">{tierStars(tier)}</span>} · {weaponName(weapon, tier).vi}
          </p>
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
      <div className="pointer-events-none absolute bottom-[calc(0.75rem+var(--sb))] right-[calc(0.75rem+var(--sr))] z-10 grid grid-cols-3 gap-2 sm:flex sm:items-end">
        {[...KITS[weapon], "dash" as SkillId].map((id, slot) => {
          const sk = skillById(id);
          const key = id === "dash" ? "Space" : String(slot + 1);
          return (
          <button
            key={sk.id}
            ref={(el) => {
              skillEls.current[sk.id] = el;
            }}
            type="button"
            title={`${sk.vi} (${key === "Space" ? "phím cách" : `phím ${key}`}): ${sk.say}${sk.mp ? ` · ${sk.mp} MP` : ""}`}
            aria-label={`${sk.vi}, phím ${key === "Space" ? "cách" : key}`}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!ui) castQ.current = sk.id;
            }}
            onClick={(e) => {
              // a keyboard's Enter on the button (a pointer already cast on pointerdown)
              if (e.detail === 0 && !ui) castQ.current = sk.id;
            }}
            className={`group pointer-events-auto relative grid size-14 place-items-center overflow-hidden rounded-2xl border-[2.5px] bg-card text-2xl shadow-[0_3px_0_0_var(--color-ink)] data-[ready=false]:opacity-70 sm:size-16 ${sk.id !== "dash" && skillLevel(armory.kit, sk.id) >= 5 ? "border-[#e0a800] shadow-[0_3px_0_0_var(--color-ink),0_0_10px_2px_#ffd23f]" : "border-ink"} ${sk.ult ? "bg-sun-soft" : ""} ${sk.id === "dash" ? "col-start-3 row-start-1" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- an 80-pixel sprite shown at half, nothing to optimise */}
            <img src={`/battle/skill-${sk.id}.png`} alt="" aria-hidden width={40} height={40} className="size-9 sm:size-10" />
            {sk.id === "dragon" && (
              <span aria-hidden className="absolute left-1 top-0.5 hidden text-[10px] font-extrabold leading-none text-ink group-data-[lv=2]:block">×2</span>
            )}
            <span aria-hidden className="absolute inset-0" style={{ background: "conic-gradient(rgba(31,27,46,0.6) calc(var(--cd, 0) * 360deg), transparent 0)" }} />
            <span aria-hidden className="absolute bottom-0.5 right-1 text-[10px] font-extrabold leading-none text-ink">
              {key === "Space" ? "␣" : key}
            </span>
            {id !== "dash" && skillLevel(armory.kit, id) > 1 && (
              <span
                aria-hidden
                className={`absolute right-0.5 top-0.5 rounded-full px-1 text-[9px] font-extrabold leading-tight ${skillLevel(armory.kit, id) >= 5 ? "bg-[#ffd23f] text-ink shadow-[0_0_6px_#ffd23f]" : skillLevel(armory.kit, id) >= 3 ? "bg-tangerine text-white" : "bg-sun text-ink"}`}
              >
                {skillLevel(armory.kit, id) >= 5 ? "★" : skillLevel(armory.kit, id)}
              </span>
            )}
            {sk.mp > 0 && (
              <span aria-hidden className="absolute left-1 top-0.5 text-[9px] font-extrabold leading-none text-[#2a6cb0]">
                {sk.mp}
              </span>
            )}
          </button>
          );
        })}
        {(Object.keys(POTIONS) as PotionId[]).map((id) => (
          <button
            key={id}
            type="button"
            title={`${POTIONS[id].vi} (phím ${POTIONS[id].key}): ${POTIONS[id].does}`}
            aria-label={`${POTIONS[id].vi}, phím ${POTIONS[id].key}, còn ${pots[id]}`}
            disabled={pots[id] <= 0}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!ui) drinkQ.current = id;
            }}
            onClick={(e) => {
              if (e.detail === 0 && !ui) drinkQ.current = id;
            }}
            className="pointer-events-auto relative grid size-11 place-items-center self-end rounded-2xl border-[2.5px] border-ink bg-card text-xl shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-40 sm:size-12"
          >
            <span aria-hidden>{POTIONS[id].emoji}</span>
            <span aria-hidden className="absolute bottom-0.5 right-1 text-[10px] font-extrabold leading-none">{POTIONS[id].key}</span>
            <span aria-hidden className="absolute left-1 top-0.5 text-[10px] font-extrabold leading-none">{pots[id]}</span>
          </button>
        ))}
      </div>

      {/* a floor of the tower begins: its number and its bosses, big for a moment */}
      {banner && (runTower || runDaily) && (
        <div key={banner.at} className="card-in pointer-events-none absolute inset-x-0 top-[22%] z-20 flex justify-center px-4" role="status">
          <div
            className="rounded-2xl border-[3px] border-ink bg-[#231a3a] bg-cover bg-[center_30%] px-6 py-3 text-center text-white shadow-[0_4px_0_0_var(--color-ink)]"
            style={{ backgroundImage: "linear-gradient(rgb(35 26 58 / 0.5), rgb(35 26 58 / 0.9)), url(/battle/tower.webp)" }}
          >
            <p className="font-display text-3xl font-extrabold tracking-wide text-[#ffd23f]">
              {banner.daily ? (
                <>
                  ☀️ <span lang="en">Daily Boss</span>
                </>
              ) : (
                <>
                  🗼 <span lang="en">Floor {banner.floor}</span>
                </>
              )}
            </p>
            <p lang="en" className="text-sm font-bold">{towerCall(banner.floor).en.replace(/^Floor \d+: /, "")}</p>
            <p className="text-xs text-[#d8cff5]">{banner.daily ? towerCall(banner.floor).vi.replace(/^Tầng \d+: /, "Trùm hôm nay: ") : towerCall(banner.floor).vi}</p>
          </div>
        </div>
      )}

      {/* a boss's shout in its rage */}
      {rage && !ui && (
        <div key={rage.at} className="card-in pointer-events-none absolute inset-x-0 top-[24%] z-20 flex justify-center px-4" role="status">
          <div className="flex max-w-md items-center gap-2 rounded-2xl border-[3px] border-ink bg-[#3a0d0d]/95 px-4 py-2 text-white shadow-[0_4px_0_0_var(--color-ink)]">
            <MonsterPic kind={rage.kind} size={44} />
            <span className="min-w-0">
              <span lang="en" className="block font-display text-xl font-extrabold leading-tight text-[#ffb3a7]">“{RAGE_LINES[rage.line].en}”</span>
              <span className="block text-xs text-[#ffd8d2]">
                😡 <span lang="en" className="capitalize">{MONSTERS[rage.kind].en}</span>: {RAGE_LINES[rage.line].vi}
              </span>
            </span>
          </div>
        </div>
      )}

      {/* the screens over the wood */}
      {ui && (
        <div className="absolute inset-0 z-20 flex flex-col items-center overflow-y-auto bg-ink/45 p-3 pt-28">
          {/* the camp: its name and tabs stay at the top and Fight! at the bottom; what is between scrolls */}
          {ui.kind === "intro" && (
            <section aria-labelledby="battle-intro" className={`${card} flex max-h-full min-h-0 flex-col`}>
              <h2 id="battle-intro" className="font-display text-2xl font-bold">
                ⚔️ <span lang="en">Monster Wood</span> <span className="block text-sm font-semibold text-ink-soft sm:inline sm:text-base"><span className="hidden sm:inline">· </span>Rừng Quái Vật</span>
              </h2>
              <div role="tablist" aria-label="Trại ở bìa rừng" className="mt-2 grid grid-cols-5 gap-1">
                {([["fight", "⚔️", "Fight", "Vào trận"], ["forge", "🔨", "Forge", "Lò rèn"], ["gear", "🛡️", "Gear", "Trang bị"], ["skills", "🌀", "Skills", "Chiêu"], ["book", "📖", "Book", "Sổ quái"]] as const).map(([id, icon, en, vi]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={camp === id}
                    onClick={() => setCamp(id)}
                    className="relative min-h-10 rounded-xl border-2 border-ink/30 bg-card px-0.5 text-[13px] font-bold leading-tight aria-selected:border-ink aria-selected:bg-sun sm:text-sm"
                  >
                    {icon} <span lang="en">{en}</span>
                    <span className="block text-xs font-semibold text-ink-soft">{vi}</span>
                    {id === "book" && camp !== "book" && bookRewards(armory.book, armory.taken).length > 0 && (
                      <span aria-hidden className="absolute -right-1 -top-1 size-3 rounded-full border border-ink bg-[#ff6b5e]" />
                    )}
                    {id === "skills" && camp !== "skills" && canRaiseAny(armory.kit, coins, weapon) && (
                      <span aria-hidden className="absolute -right-1 -top-1 size-3 rounded-full border border-ink bg-[#ff6b5e]" />
                    )}
                  </button>
                ))}
              </div>
              <div className="-mx-4 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-1">
              {camp === "forge" ? (
                <ForgePanel kit={armory.kit} coins={coins} onBuy={buyWeapon} onMerge={forgeWeapon} onPotion={buyPotion} />
              ) : camp === "gear" ? (
                <GearPanel
                  kit={armory.kit}
                  coins={coins}
                  onBuyArmor={buyArmor}
                  onBuyRing={buyRing}
                  onWearArmor={(id) => updateKit((k) => wearArmor(k, id))}
                  onWearRing={(id) => updateKit((k) => wearRing(k, id))}
                />
              ) : camp === "book" ? (
                <BookPanel book={armory.book} taken={armory.taken} opened={(id) => stageOpen(armory, id)} onTake={takeBook} />
              ) : camp === "skills" ? (
                <SkillsPanel kit={armory.kit} coins={coins} weapon={weapon} onLevel={levelSkill} />
              ) : (
              <>
              {/* the stages one after another, or the Boss Tower */}
              <div role="radiogroup" aria-label="Chế độ" className="mt-3 grid grid-cols-3 gap-1.5">
                {([["stage", "🗺️", "Stages", "Các màn"], ["tower", "🗼", "Tower", "Tháp Boss"], ["daily", "☀️", "Daily Boss", "Trùm ngày"]] as const).map(([id, icon, en, vi]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={mode === id}
                    onClick={() => setMode(id)}
                    className="relative min-h-11 rounded-xl border-2 border-ink/30 bg-card px-1 text-[13px] font-bold leading-tight aria-checked:border-ink aria-checked:bg-sun-soft sm:text-sm"
                  >
                    {icon} <span lang="en">{en}</span> <span className="block text-xs font-semibold text-ink-soft">{vi}</span>
                    {id === "daily" && towerOpen && (armory.daily.last === todayKey() ? <span lang="en" className="block text-[11px] font-extrabold text-[#2f7a3a]">✓ Done today</span> : mode !== "daily" && <span aria-hidden className="absolute -right-1 -top-1 size-3 rounded-full border border-ink bg-[#ff6b5e]" />)}
                    {id === "tower" && armory.tower > 0 && <span lang="en" className="block text-[11px] font-extrabold text-[#5a2fd0]">Best: floor {armory.tower}</span>}
                  </button>
                ))}
              </div>
              {mode === "stage" ? (
              <>
              <fieldset className="mt-3">
                <legend className="text-sm font-bold"><span lang="en">Choose a stage</span> <span className="font-semibold text-ink-soft">· Chọn màn</span></legend>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {STAGES.map((st) => {
                    const open = stageOpen(armory, st.id);
                    const won = armory.cleared.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={stage === st.id}
                        disabled={!open}
                        onClick={() => setStage(st.id)}
                        className="flex min-h-14 min-w-0 flex-col justify-center rounded-xl border-2 border-ink/25 bg-card px-2 py-1 text-left aria-pressed:border-ink aria-pressed:bg-sun-soft disabled:opacity-60"
                      >
                        <span className="flex items-start gap-1">
                          <span aria-hidden>{open ? st.emoji : "🔒"}</span>
                          <span lang="en" className="text-[13px] font-bold leading-tight">{st.en}</span>
                        </span>
                        <span className="text-xs leading-tight text-ink-soft">{st.vi}</span>
                        <span lang="en" className="text-[11px] font-bold leading-tight text-ink-soft">
                          {!open ? "Locked" : won ? (armory.endless[st.id] ? `🏆 ♾️ ${armory.endless[st.id]}` : "🏆 Cleared") : `Best ${armory.bests[st.id]}/${WAVES}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              {armory.cleared.includes(stage) ? (
                <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-ink/25 bg-card px-3 py-1.5 has-[:checked]:border-ink has-[:checked]:bg-sun-soft">
                  <input type="checkbox" checked={endless} onChange={(e) => setEndless(e.target.checked)} className="size-5 accent-[#7c4dff]" />
                  <span className="text-sm">
                    <span className="font-bold">♾️ <span lang="en">Endless mode</span></span> <span className="text-ink-soft">· Vô tận: quái đến mãi, mỗi 5 đợt một trùm.</span>
                    <span lang="en" className="block text-xs font-semibold text-ink-soft">Best {armory.endless[stage]} waves</span>
                  </span>
                </label>
              ) : (
                <p className="mt-2 text-xs text-ink-soft">♾️ <span lang="en">Endless mode</span> mở khi bạn thắng màn này.</p>
              )}
              </>
              ) : !towerOpen ? (
                <p className="mt-2 rounded-xl border-2 border-ink/25 bg-card px-3 py-2 text-sm">
                  🔒 Thắng <strong>{stageById("wood").vi}</strong> (<span lang="en">{stageById("wood").en}</span>) để mở {mode === "daily" ? "Trùm ngày: mỗi ngày một trùm, hạ nó được xu và rương vũ khí." : "Tháp Boss: mỗi tầng một trùm, leo càng cao thưởng càng lớn."}
                </p>
              ) : mode === "daily" ? (
                <DailyCard tower={armory.tower} daily={armory.daily} />
              ) : (
                <div className="mt-2 overflow-hidden rounded-2xl border-2 border-ink bg-[#231a3a] p-3 text-white shadow-[0_3px_0_0_var(--color-ink)]">
                  {/* the tower itself, over the misty wood at night */}
                  <div
                    role="img"
                    aria-label="Tháp Boss: tòa tháp đá cao trong đêm, lửa tím trên đỉnh"
                    className="relative -mx-3 -mt-3 mb-2 h-28 bg-cover bg-[center_42%] sm:h-36 short:h-20"
                    style={{ backgroundImage: "url(/battle/tower.webp)" }}
                  >
                    <div aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#231a3a] to-transparent" />
                    <p aria-hidden className="absolute bottom-1 left-3 font-display text-xl font-extrabold text-[#ffd23f] [text-shadow:0_2px_0_#231a3a]">
                      🗼 <span lang="en">Boss Tower</span>
                    </p>
                  </div>
                  <p className="text-sm">
                    Mỗi tầng một trùm, càng lên càng mạnh. Qua tầng lần đầu được xu, cứ 5 tầng có 🎁 rương vũ khí. Từ tầng {TOWER.traitFrom} trùm có <span lang="en">trait</span> (đặc tính).
                  </p>
                  <p className="mt-2 text-xs font-bold text-[#c7b6ff]">
                    <span lang="en">Start from</span> · Bắt đầu từ tầng
                  </p>
                  <div role="radiogroup" aria-label="Bắt đầu từ tầng" className="mt-1 flex flex-wrap gap-1.5">
                    {towerStarts(armory.tower).map((f) => (
                      <button
                        key={f}
                        type="button"
                        role="radio"
                        aria-checked={towerFrom === f}
                        onClick={() => setTowerFrom(f)}
                        className="min-h-9 min-w-11 rounded-full border-2 border-white/40 px-2.5 text-sm font-extrabold aria-checked:border-[#ffd23f] aria-checked:bg-[#ffd23f] aria-checked:text-ink"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  {/* the floors ahead, the highest at the top as in a tower */}
                  <ol aria-label="Các tầng phía trước" className="mt-3 flex flex-col-reverse gap-1">
                    {Array.from({ length: 5 }, (_, k) => towerFrom + k).map((f) => {
                      const traits = towerTraits(f);
                      const done = f <= armory.tower;
                      return (
                        <li key={f} className={`flex items-center gap-2 rounded-xl border px-2 py-1 ${f === towerFrom ? "border-[#ffd23f] bg-white/15" : "border-white/20 bg-white/5"}`}>
                          <span className="w-9 shrink-0 text-center font-display text-lg font-extrabold text-[#ffd23f]">{f}</span>
                          <span aria-hidden className="shrink-0">{stageById(towerStage(f)).emoji}</span>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span lang="en" className="block truncate text-sm font-bold">
                              {towerBosses(f).map((k) => MONSTERS[k].en).join(" + ")}
                            </span>
                            <span className="block truncate text-[11px] text-[#d8cff5]">
                              {towerBosses(f).map((k) => MONSTERS[k].vi).join(" + ")}
                              {traits.length > 0 && <> · <span lang="en" className="font-bold text-[#ffb3a7]">{traits.map((t) => traitById(t).en).join(", ")}</span></>}
                            </span>
                          </span>
                          <span className="shrink-0 text-right text-xs font-extrabold">
                            {done ? (
                              <span className="text-[#9be3a9]">✓</span>
                            ) : (
                              <>
                                +{towerBonus(f)} xu{towerChest(f) && " 🎁"}
                              </>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
              <p className="mt-2 rounded-xl border-2 border-ink/25 bg-card px-3 py-1.5 text-sm">
                {pet && PET_FIGHT[pet.kind] ? (
                  <>
                    {petById(pet.kind)?.emoji} <strong>{pet.name}</strong> <span lang="en">comes along: {PET_FIGHT[pet.kind].does}</span>
                    <span className="text-ink-soft"> · đi cùng: {PET_FIGHT[pet.kind].vi}{pet.hearts ? ` (+${pet.hearts * 10}% nhờ ${pet.hearts} tim)` : ""}</span>
                  </>
                ) : (
                  <span className="text-ink-soft">🐾 Mua thú cưng ở Pet shop rồi dắt nó đi dạo: nó sẽ theo vào rừng đánh cùng bạn.</span>
                )}
              </p>
              {(armory.kit.armor || armory.kit.ring) && (
                <p className="mt-1.5 text-xs text-ink-soft">
                  <span lang="en">Wearing</span>: {[armory.kit.armor && `${armorById(armory.kit.armor).emoji} ${armorById(armory.kit.armor).en}`, armory.kit.ring && `${ringById(armory.kit.ring).emoji} ${ringById(armory.kit.ring).en}`].filter(Boolean).join(" · ")}
                </p>
              )}
              <fieldset className="mt-3">
                <legend className="text-sm font-bold"><span lang="en">Weapons</span> <span className="font-semibold text-ink-soft">· Vũ khí</span></legend>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {WEAPONS.map((w) => {
                    const have = hasWeapon(armory.kit.gear, w.id);
                    const tiers = ([1, 2, 3] as Tier[]).filter((t) => countOf(armory.kit.gear, w.id, t) > 0);
                    const shown = weapon === w.id ? tier : tiers[tiers.length - 1] ?? 1;
                    return (
                      <div key={w.id} className={`flex flex-col items-center rounded-xl border-2 px-1 py-1.5 text-center ${weapon === w.id ? "border-ink bg-sun-soft" : "border-ink/25 bg-card"} ${have ? "" : "opacity-60"}`}>
                        {have ? <WeaponIcon id={w.id} tier={shown} /> : <span aria-hidden className="grid size-8 place-items-center text-2xl">❔</span>}
                        <span lang="en" className="text-xs font-bold leading-tight">{have ? weaponName(w.id, shown).en : "???"}</span>
                        {have && <span className="text-[11px] leading-tight text-ink-soft">{weaponName(w.id, shown).vi}</span>}
                        {have && (
                          <span className="mt-1 flex flex-wrap justify-center gap-1">
                            {tiers.map((t) => (
                              <button
                                key={t}
                                type="button"
                                aria-pressed={weapon === w.id && tier === t}
                                aria-label={`Mang ${weaponName(w.id, t).en} (${weaponName(w.id, t).vi}), bậc ${t}`}
                                title={`${weaponName(w.id, t).vi}: ${w.does}`}
                                onClick={() => {
                                  setWeapon(w.id);
                                  setTier(t);
                                }}
                                className="min-h-7 rounded-full border-2 border-ink/30 bg-card px-1.5 text-[11px] font-extrabold leading-none text-[#b07800] aria-pressed:border-ink aria-pressed:bg-sun"
                              >
                                {tierStars(t)}
                              </button>
                            ))}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
              <div className="mt-3">
                <p className="text-sm font-bold"><span lang="en">Skills</span> <span className="font-semibold text-ink-soft">· Chiêu</span></p>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {KITS[weapon].map((id, k) => (
                    <span key={id} title={`${skillById(id).vi}: ${skillById(id).say}`} className="flex flex-col items-center rounded-lg border-2 border-ink/20 bg-card px-1 py-1 text-center">
                      {/* eslint-disable-next-line @next/next/no-img-element -- an 80-pixel sprite shown small, nothing to optimise */}
                      <img src={`/battle/skill-${id}.png`} alt="" aria-hidden width={32} height={32} className="size-8" />
                      <span className="text-[11px] font-bold leading-tight">
                        {k + 1} · <span lang="en">{skillById(id).en}</span>
                      </span>
                      <span className="text-[10px] leading-tight text-ink-soft">{skillById(id).vi}</span>
                      <span className="text-[10px] font-extrabold leading-tight" lang="en">Lv {skillLevel(armory.kit, id)}</span>
                    </span>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-soft">
                <span lang="en">Move: WASD · Skills: 1–4 · Dash: Space · Potions: Q/E</span>
                <span className="block">Đi: WASD hoặc kéo · tự đánh · chiêu 4 nạp bằng hạ quái</span>
              </p>
              <p className="mt-1 text-xs text-ink-soft" data-testid="wood-pay">
                🪙 <span lang="en">{pay.left > 0 ? `Coins left today: ${pay.left}/${pay.cap}` : `Today's coins: all ${pay.cap} earned`}</span>{" "}
                ({pay.left > 0 ? "xu còn nhận hôm nay" : "đã nhận đủ xu hôm nay"})
                {pay.boosted ? " (đã nhân đôi)" : ""}
              </p>
              </>
              )}
              </div>
              <button type="button" onClick={begin} disabled={camp === "fight" && mode !== "stage" && !towerOpen} className="btn btn-primary mt-3 w-full shrink-0 disabled:opacity-60">
                {mode === "daily" && towerOpen ? (
                  <>
                    ☀️ <span lang="en">Fight the boss!</span> · Đánh trùm
                  </>
                ) : mode === "tower" && towerOpen ? (
                  <>
                    🗼 <span lang="en">Climb!</span> · Leo từ tầng {towerFrom}
                  </>
                ) : (
                  <>
                    ⚔️ <span lang="en">Fight!</span> · Vào trận
                  </>
                )}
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
          {ui.kind === "chest" && (() => {
            const w = weaponById(ui.weapon);
            const now = { ...weaponById(weapon), ...weaponName(weapon, tier) };
            const owned = countOf(armory.kit.gear, ui.weapon, 1);
            return (
              <section aria-labelledby="battle-chest" className={card}>
                <h2 id="battle-chest" className="font-display text-xl font-bold">
                  📦 Rương báu! <span className="text-base">+{ui.coins} xu</span>
                </h2>
                <div className="mt-2 flex items-center gap-3 rounded-2xl border-2 border-ink bg-sun-soft p-3">
                  <WeaponIcon id={w.id} size={64} />
                  <div>
                    <p lang="en" className="font-display text-2xl font-bold leading-tight">{w.en}</p>
                    <p className="text-sm">
                      nghĩa là <strong>{w.vi}</strong>
                    </p>
                    <p lang="en" className="text-sm text-ink-soft">{w.does}</p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-ink-soft">
                  Đánh gần {w.atk} sát thương mỗi {w.every}s, tầm {w.reach} · bắn xa tới {w.shot}
                  {w.pierces ? ", xuyên qua quái" : ""}. Đang cầm: <span lang="en">{now.en}</span>. Đã cất vào kho: bạn có {owned} cây <span lang="en">{w.en}</span>
                  {owned >= 2 ? <>, đủ để rèn thành <strong lang="en">{weaponName(ui.weapon, 2).en}</strong> ở Lò rèn!</> : " (2 cây thì rèn được bậc ★★ ở Lò rèn)."}
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => closeChest(true)} className="btn btn-primary">
                    <span>
                      Trang bị <span lang="en">{w.en}</span>
                    </span>
                  </button>
                  <button type="button" onClick={() => closeChest(false)} className="btn btn-ghost bg-card">
                    <span>
                      Giữ <span lang="en">{now.en}</span>
                    </span>
                  </button>
                </div>
              </section>
            );
          })()}
          {ui.kind === "rune" && (
            <section aria-labelledby="battle-rune" className={`${card} max-w-2xl`}>
              <h2 id="battle-rune" className="font-display text-xl font-bold">
                🎉 Qua {runTower ? "tầng" : "đợt"} {wave}! Chọn một ngọc sức mạnh
              </h2>
              {runTower && (
                <p className="mt-1 text-sm font-semibold">
                  {ui.bonus ? <>🪙 +{ui.bonus} xu thưởng lần đầu qua tầng {wave} · </> : null}❤️ hồi {Math.round(TOWER.heal * 100)}% máu, đầy mana
                </p>
              )}
              {wave === DRAGON.upgrade && KITS[weapon].includes("dragon") && (
                <p className="mt-2 rounded-xl border-2 border-ink bg-sun-soft px-3 py-2 font-semibold">
                  🐉 Hạ được trùm! Kỹ năng Rồng thần lên cấp 2: từ giờ mỗi lần gọi ra <span lang="en">two dragons</span> (hai con rồng).
                </p>
              )}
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
                {runTower ? `🗼 Tầng ${wave + 1}` : `⚔️ Đợt ${wave + 1}`}
              </button>
            </section>
          )}
          {ui.kind === "end" && (
            <section aria-labelledby="battle-end" className={card}>
              <h2 id="battle-end" className="font-display text-2xl font-bold">
                {ui.daily ? (ui.won ? "☀️ Bạn đã hạ trùm hôm nay!" : "☀️ Trùm hôm nay thắng rồi. Thử lại nhé!") : ui.tower ? `🗼 Bạn đã gục ở tầng ${ui.wave} của Tháp Boss` : ui.won ? `🏆 Bạn đã dọn sạch ${stageById(ui.stage).vi}!` : `💀 Bạn đã gục ở đợt ${ui.wave} · ${ui.endless ? "♾️ Vô tận · " : ""}${stageById(ui.stage).vi}`}
              </h2>
              {ui.unlocked && (
                <p className="mt-2 rounded-xl border-2 border-ink bg-sun-soft px-3 py-2 font-semibold">
                  🔓 Mở màn mới: {stageById(ui.unlocked).emoji} {stageById(ui.unlocked).vi} (<span lang="en">{stageById(ui.unlocked).en}</span>). Chọn nó ở màn hình vào trận.
                </p>
              )}
              {ui.daily && ui.won && (
                <p className="mt-2 rounded-xl border-2 border-ink bg-[#fff1c2] px-3 py-2 text-sm font-semibold">
                  {ui.daily.first ? (
                    <>
                      🎁 Thưởng trùm ngày: <strong>+{ui.daily.paid} xu</strong> và một rương vũ khí · 🔥 <span lang="en">{ui.daily.streak}-day streak</span> ({ui.daily.streak} ngày liền)
                    </>
                  ) : (
                    <>Hôm nay bạn đã nhận thưởng rồi. Mai có trùm mới!</>
                  )}
                </p>
              )}
              <ul className="mt-2 grid gap-1 text-sm">
                <li>
                  🪙 Nhặt được <strong>{ui.coins} xu</strong>
                  {ui.paid < ui.coins
                    ? ` · vào ví ${ui.paid} xu: đã nhận đủ ${pay.cap} xu từ rừng hôm nay${pay.boosted ? "" : `, học đủ mục tiêu để nâng lên ${pay.cap * POINTS.studyBoost}`}`
                    : " · đã vào ví"}
                </li>
                <li>⚔️ Hạ {ui.kills} quái{ui.daily ? "" : ` · ${ui.tower ? `tới tầng ${ui.wave}` : `qua ${ui.won ? WAVES : ui.wave - 1} đợt`}`}</li>
                {!ui.daily && <li>
                  🏅 {ui.tower ? <>Tầng cao nhất đã qua: {ui.best}</> : <>Kỷ lục{ui.endless ? " Vô tận" : ""}: {ui.best} đợt</>} {ui.record && <span className="ml-1 rounded-full bg-sun px-2 py-0.5 text-xs font-bold">Kỷ lục mới!</span>}
                </li>}
              </ul>
              {ui.stars.length > 0 && (
                <div className="mt-2 rounded-xl border-2 border-[#e0a400] bg-[#fff6d6] px-2 py-1.5">
                  <p className="text-sm font-bold">
                    📖 <span lang="en">New stars in the Monster Book!</span> <span className="font-semibold text-ink-soft">· Sao mới</span>
                  </p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {ui.stars.slice(0, 6).map((s) => (
                      <li key={`${s.kind}${s.star}`} className="flex items-center gap-1 rounded-lg bg-card px-1.5 py-0.5 text-xs font-bold">
                        <MonsterPic kind={s.kind} size={22} />
                        <span lang="en" className="capitalize">{MONSTERS[s.kind].en}</span>
                        <span className="text-[#e0a400]">{"★".repeat(s.star)}</span>
                      </li>
                    ))}
                    {ui.stars.length > 6 && <li className="self-center text-xs font-bold">+{ui.stars.length - 6}</li>}
                  </ul>
                  <p className="mt-1 text-xs text-ink-soft">Mở tab 📖 <span lang="en">Book</span> ở trại để nhận xu.</p>
                </div>
              )}
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={begin} className="btn btn-primary">
                  ⚔️ Chơi lại
                </button>
                <button type="button" onClick={() => onLeave({ coins: ui.paid, picked: ui.coins, waves: ui.won ? WAVES : ui.wave - 1, kills: ui.kills })} className="btn btn-ghost bg-card">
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
