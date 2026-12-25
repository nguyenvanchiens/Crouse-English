"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { DoorOpen, Footprints, Map as MapIcon, Minus, Plus, X } from "lucide-react";
import { VILLAGERS, animalById, cropById, fruitOfTree } from "@/content/farm";
import { SKY_WORDS } from "@/content/farm-talk";
import { canDeliver, debrisKind, growth, nextPenPrice, nextPlotPrice, nextPondPrice, penStage, plotStage, treeStage, type FarmState, type Look, type Pen } from "@/lib/farm";
import { onFx, type FxEvent } from "@/lib/farm-fx";
import { CAST_MS, REEL_MS, SHADOW_MS, type FishTrip } from "@/lib/farm-fishing";
import type { Hint } from "@/lib/farm-hint";
import { builtHouses, isBuilt, jobOf, nextHouse, onDuty, workKey, type Work } from "@/lib/farm-village";
import { NIGHT, darkness, phaseAt, skyWord, weatherAt } from "@/lib/farm-sky";
import { petOut } from "@/lib/farm-pets";
import type { TrickMove } from "@/content/pets";
import { drawPet, drawPetShop, drawPuzzled } from "./pet-art";
import {
  PET_SHOP,
  OFFICE,
  petObject,
  DEBRIS_SPOTS,
  signposts,
  type Signpost,
  GARDEN_LOT,
  WOODPILE,
  liveDebris,
  weedSpots,
  giftSpots,
  BOTTLE,
  TREASURE_PLACES,
  BARN,
  BARN_DOOR_OUT,
  BASKET,
  BASKETS,
  BOARD,
  MAILBOX,
  ORCHARD_TREES,
  DECOR_SPOTS,
  FARM_H,
  FARM_W,
  FX,
  FY,
  FISH_SPOT,
  GATE,
  GATE_FOOT,
  SMITHY,
  SMITHY_PROPS,
  SMITHY_SIGN,
  GATE_SPOT,
  HOME,
  HOUSE_LOTS,
  JETTY,
  LAKE,
  NPC_ENTRY,
  NPC_SPEED,
  NPC_SPOTS,
  PEN,
  PLOT,
  ROOM,
  CASINO,
  CASINO_ROOM,
  CASINO_START,
  CASINO_DOOR_OUT,
  CASINO_TABLES,
  BLACKJACK_TABLE,
  CUPS_TABLE,
  SICBO_TABLE,
  FLIGHT_CABINET,
  CASINO_VIEW,
  atCasinoDoor,
  casinoObjects,
  casinoWalls,
  ROOM_DOOR,
  ROOM_START,
  SCENERY,
  CRATES,
  ICEBOX,
  ICE_FROM,
  pondsForSale,
  POND,
  SHELF_ITEMS,
  WALL_SHELVES,
  SHOP,
  SPEED,
  TRACK,
  TRACK_SPOT,
  START,
  WORLD_H,
  WORLD_W,
  atRoomDoor,
  findPath,
  houseDoor,
  landForSale,
  moveFeet,
  freeSpot,
  nearest,
  npcObject,
  objectAt,
  penRect,
  pensForSale,
  plotRect,
  roomObjects,
  roomWalls,
  shelfRect,
  solids,
  villagerObject,
  worldObjects,
  type Target,
  type WorldObject,
} from "@/lib/farm-world";
import { dishesReady } from "@/lib/farm-kitchen";
import { flyingNow, ridingNow } from "@/lib/farm-mounts";
import { exitObjects, exitsOf, exitAt, findObjects, findsLeft, isRegion, nearSpring, regionMap, regionWalls, sizeOf as placeSize, wayInto, type Exit } from "@/lib/farm-regions";
import { PLACES, placeOf, type Place, type RegionId } from "@/content/regions";
import { drawDecks, drawFind, drawRegionGround, drawRegionLife, propArt, regionArt } from "./region-art";
import { KITS, MONSTERS, POTIONS, STAGES, skillById, type MonsterId, type PotionId, type Skill } from "@/content/battle";
import { RARITY, SLOT_INFO } from "@/content/hero-gear";
import { pieceName } from "@/lib/hero-gear";
import { STYLE } from "@/content/hunt";
import { startKit, type Kit } from "@/lib/battle-gear";
import { play } from "@/lib/farm-sfx";
import { plusOf } from "@/lib/forge-plus";
import { PlusWeaponIcon, plusLabel } from "./forge-icons";
import { attack, attackReady, drink, fighterOf, skillOpen, skillWait as skillWaitOf, SKILL_LEVEL, hunterLevel, revive, skillReady, spawnMobs, startHunt, stepHunt, threat, fireSkill, type Drop, type Fighter, type Hunt, type HuntEvent } from "@/lib/farm-hunt";
import { campObjects } from "@/lib/farm-regions";
import { battleArt, loadStageArt, onBattleArt, stageArt, type MobSet } from "../battle/battle-sheet-art";
import { codeMobs } from "../battle/battle-art";
import { BLOW_MS, drawHeld, drawPlusAura, heldBehind } from "../battle/held-weapon";
import { drawBowHeld, drawHuntDrops, drawHuntGround, drawHuntOver, drawHuntShots, loadHuntArt, type Cast } from "./hunt-draw";
import { mountById } from "@/content/mounts";
import { dayOf, festivalOn } from "@/lib/farm-festival";
import { bottleWaiting } from "@/lib/farm-treasure";
import { clueById } from "@/content/treasure";
import {
  INK,
  debrisLook,
  drawWoodpile,
  coinIcon,
  drawBarn,
  drawBarnRoom,
  drawBoard,
  drawMailbox,
  drawDishBubble,
  drawGiftBox,
  drawBottle,
  drawDugTreasure,
  drawPineLights,
  drawSnow,
  drawBubble,
  drawCloudShadows,
  drawCottage,
  drawCount,
  fruitTree,
  tintedCottage,
  drawDarkness,
  drawFarmhouse,
  drawFog,
  drawForSale,
  drawGateSign,
  drawGround,
  drawHome,
  drawLake,
  drawLakeLife,
  drawLot,
  drawPen,
  drawPlot,
  drawPond,
  drawRain,
  drawRainbow,
  drawShadow,
  drawDigits,
  drawFocus,
  drawShop,
  drawRaceHouse,
  drawWilds,
  drawWindmill,
  farmerSprites,
  fillPx,
  fishSprites,
  putScenic,
  sceneryOf,
  type Scenic,
  sprites,
  type Facing,
  type Sprites,
} from "./pixel-art";
import { SIGN_SHEET } from "./sign-sheet";
import { hoofAt, kneeOf } from "./mount-legs";
import { BUILDING, farmerFrames, onSheetArt, personFrames, sheetArt, scaleOf, sizeOf, type Land, type SheetArt } from "./sheet-art";

export interface TargetInfo { title: string; action: string | null }

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};
const same = (a: Target | null, b: Target | null) => a?.kind === b?.kind && a?.i === b?.i;
type Scene = "farm" | "barn" | "casino" | RegionId;

/** how fast health and mana come back by the hot spring up the peaks: this much of the whole a second */
const SPRING_HEAL = 0.25;
/** where each place sits on the world map (in % of its width and height), and the roads between them */
const MAP_AT: Record<Place, { x: number; y: number }> = { forest: { x: 22, y: 64 }, farm: { x: 64, y: 42 }, beach: { x: 70, y: 84 }, peaks: { x: 17, y: 22 } };
/** the map's trees (and the odd snowflake up on the peaks), in % */
const MAP_TREES: [number, number, string][] = [[5, 44, "🌲"], [34, 44, "🌲"], [7, 86, "🌲"], [33, 84, "🌲"], [86, 14, "🌳"], [92, 52, "🌳"], [44, 62, "🌳"], [37, 9, "❄️"], [4, 6, "❄️"]];
/**
 * The world map: the farm with the pine forest to the west, the snowy peaks north of it and the beach to the south,
 * roads between them; each
 * place a button that goes straight there, with what is left to find there today. Where the farmer is, a pin.
 */
function WorldMap({ here, left, onGo, onClose }: { here: Place; left: (id: RegionId) => number; onGo: (p: Place) => void; onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-map-title"
      className="absolute inset-0 z-40 flex items-center justify-center bg-ink/45 p-[calc(0.75rem+var(--st))_calc(0.75rem+var(--sr))_calc(0.75rem+var(--sb))_calc(0.75rem+var(--sl))]"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "m" || e.key === "M") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex max-h-full w-full max-w-xl flex-col rounded-[1.25rem] border-[2.5px] border-ink bg-[#f6e7c1] p-3 shadow-[0_6px_0_0_var(--color-ink)]">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <h2 id="world-map-title" className="font-display text-lg font-extrabold leading-tight">
            🗺️ World map <span className="text-sm font-semibold text-ink-soft">· Bản đồ</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Close · Đóng" className="grid size-9 place-items-center rounded-full border-2 border-ink bg-card hover:bg-sun-soft">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="relative aspect-[4/5] min-h-0 w-full overflow-hidden rounded-xl border-2 border-ink/70 bg-[#8fcf6a] sm:aspect-[16/9]">
          {/* the land: the forest's dark green to the west, the snow above it, the sea along the bottom, sand above it */}
          <div aria-hidden className="absolute inset-y-0 left-0 w-[38%] bg-[radial-gradient(circle_at_30%_60%,#3f8a3c,#2f6e31)]" />
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <polygon points="0,0 46,0 46,14 41,22 35,19 29,30 21,27 13,35 6,31 0,36" fill="#eaf2fb" />
            <polygon points="0,36 6,31 13,35 21,27 29,30 35,19 41,22 46,14 46,17 41,25 35,22 29,33 21,30 13,38 6,34 0,39" fill="#b9cde2" />
            {/* the mountains along the top, with snow on their caps */}
            {[[8, 15, 10], [28, 13, 12], [40, 9, 8]].map(([x, h, w]) => (
              <g key={x}>
                <polygon points={`${x - w / 2},${h + 2} ${x},0 ${x + w / 2},${h + 2}`} fill="#8fa8c4" />
                <polygon points={`${x - w / 5},${h * 0.4} ${x},0 ${x + w / 5},${h * 0.4}`} fill="#fff" />
              </g>
            ))}
          </svg>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[24%] bg-[#e9d39a]" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[11%] bg-[#3b9bd0]" />
          {/* a few trees in the wood and on the farm, snow on the peaks, waves on the sea */}
          {MAP_TREES.map(([x, y, t], k) => (
            <span key={k} aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2 text-lg opacity-90 sm:text-xl" style={{ left: `${x}%`, top: `${y}%` }}>
              {t}
            </span>
          ))}
          {[12, 34, 88].map((x) => (
            <span key={x} aria-hidden className="absolute bottom-[3%] -translate-x-1/2 text-xs font-black text-white/80" style={{ left: `${x}%` }}>
              〰
            </span>
          ))}
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d={`M${MAP_AT.peaks.x} ${MAP_AT.peaks.y} L${MAP_AT.forest.x} ${MAP_AT.forest.y} L${MAP_AT.farm.x} ${MAP_AT.farm.y} L${MAP_AT.beach.x} ${MAP_AT.beach.y}`} fill="none" stroke="#c9a46a" strokeWidth="2.4" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
          </svg>
          {PLACES.map((pl, k) => {
            const at = MAP_AT[pl.id];
            const n = pl.id === "farm" ? null : left(pl.id);
            const me = pl.id === here;
            return (
              <button
                key={pl.id}
                ref={k === 0 ? first : undefined}
                type="button"
                onClick={() => onGo(pl.id)}
                aria-current={me ? "location" : undefined}
                className={`absolute flex flex-col items-center whitespace-nowrap rounded-xl border-2 border-ink px-1.5 py-1 text-center shadow-[0_2px_0_0_var(--color-ink)] sm:px-2 ${me ? "bg-sun" : "bg-card hover:bg-sun-soft"}`}
                // its own point as far along it as its place is along the map, so a place near an edge stays inside
                style={{ left: `${at.x}%`, top: `${at.y}%`, transform: `translate(-${at.x}%, -50%)` }}
              >
                {me && <span className="absolute -top-5 text-lg" aria-hidden>📍</span>}
                <span className="text-lg leading-none sm:text-2xl" aria-hidden>{pl.emoji}</span>
                <span className="text-xs font-extrabold leading-tight sm:text-sm">{pl.en}</span>
                <span className="text-[0.625rem] font-semibold leading-tight text-ink-soft sm:text-[0.6875rem]">
                  {me ? "You are here · Bạn ở đây" : n === null ? pl.vi : n ? `${pl.vi} · ✨${n}` : `${pl.vi} · hết đồ`}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 shrink-0 text-center text-xs font-semibold text-ink-soft">Tap a place to go · Chạm để đến. Or walk: the road west, the trail south of the lake, north through the wood.</p>
      </div>
    </div>
  );
}
/** inside a building (the barn, the casino), not out on the farm or in one of the lands beyond it */
const isIndoors = (s: Scene) => s === "barn" || s === "casino";
/** a room's size, or null outdoors */
const roomOf = (s: Scene): { w: number; h: number } | null => (s === "barn" ? ROOM : s === "casino" ? CASINO_ROOM : null);
/** what of a room the view is fitted to: all of the barn, a part of the roomy casino (the camera follows the farmer) */
const fitOf = (s: Scene): { w: number; h: number } | null => (s === "casino" ? CASINO_VIEW : roomOf(s));
/** the view in CSS pixels, the screen's pixel ratio, and the canvas's exact size in screen pixels */
interface View { cssW: number; cssH: number; dpr: number; devW: number; devH: number }
/**
 * The zoom for a scene, in whole device pixels so the pixel art stays crisp: on the farm, just enough for the
 * map to fill the view (the camera follows the farmer over the rest); in the barn, as big as the room fits.
 */
/** how much of the land round the farm the full screen shows at first, each side, in map pixels */
const FULL_MARGIN = { x: 200, y: 110 };
/** how far the wild land runs round the farm, in map pixels */
const WILD = 200;
/**
 * The zoom for a scene, in CSS pixels per map pixel. Screen pixels per map pixel are always even, so a map
 * pixel is whole screen pixels and so is half of one (the drawn sprites' pixels); never under one CSS pixel (two
 * screen pixels on a plain screen). On the farm: as near as can be to the whole farm in view (the wild land round
 * it fills the rest of a wide screen), or on the full screen all of it with the land round it, then `step`
 * notches in or out as the player likes. In the barn: as big as the room fits.
 */
function zoomFor(room: { w: number; h: number } | null, v: View, covered = 0, step = 0, full = false): number {
  const up = (x: number) => Math.max(2, Math.ceil(x / 2 - 0.005) * 2);
  const down = (x: number) => Math.max(2, Math.floor(x / 2 + 0.005) * 2);
  const least = up(v.dpr);
  // the room fits in what the display and the bar leave uncovered
  if (room) return Math.max(least, down(Math.min(4, v.cssW / room.w, (v.cssH - covered) / room.h) * v.dpr)) / v.dpr;
  // the farm itself (not the whole world round it) is what the view is fitted to
  // (on the full screen, the farm with the orchard, the village and the wood round it, all of it in view)
  const fit = (full ? Math.min(v.cssW / (FARM_W + FULL_MARGIN.x * 2), (v.cssH - covered) / (FARM_H + FULL_MARGIN.y * 2)) : Math.min(v.cssW / FARM_W, v.cssH / FARM_H)) * v.dpr;
  // the even zoom nearest to fitting, measured as a ratio (so 2.9 goes up to 4 rather than down to 2); on the full screen the one below
  const lower = Math.max(2, Math.floor(fit / 2) * 2);
  const base = Math.max(least, !full && fit / lower > (lower + 2) / fit ? lower + 2 : lower);
  // never so far out that the view runs past the wild land, nor further in than about 6 CSS pixels
  const lo = Math.max(least, up(Math.max(v.cssW / (WORLD_W + WILD * 2), v.cssH / (WORLD_H + WILD * 2)) * v.dpr));
  const hi = Math.max(base, up(6 * v.dpr));
  return Math.min(hi, Math.max(lo, base + step * 2)) / v.dpr;
}
/** What the game tells the map about the village: what a villager should do next, and doing it. */
export interface VillageHooks {
  plan: (i: number, taken: Set<string>, at: { x: number; y: number }) => Work | null;
  work: (i: number, w: Work) => void;
}
/** a villager on the map: where they are going, and the work they are on */
interface Townie { x: number; y: number; facing: Facing; walk: number; moving: boolean; way: { x: number; y: number }[]; task: Work | null; until: number; next: number }
const NO_ASKS: number[] = [];
const NO_BOSSES: string[] = [];
/** villagers walk a little slower than the farmer */
const VILLAGER_SPEED = 46;
/** the middle of the thumb stick that does nothing, so a resting thumb does not creep */
const STICK_DEAD = 0.18;
/** a phone or a tablet: a finger, not a mouse, is the main way to point */
const COARSE = "(pointer: coarse)";
const isCoarse = () => window.matchMedia(COARSE).matches;
const onCoarseChange = (done: () => void) => {
  const m = window.matchMedia(COARSE);
  m.addEventListener("change", done);
  return () => m.removeEventListener("change", done);
};
/** a trick shown by the walking pet: since when (performance.now), the move (null: puzzled) and whether it pleased it */
export interface PetShow { at: number; move: TrickMove | null; hearts: boolean }
const TRICK_MS = 1400;
/** where the pet appears by the farmer, how far it wanders from them before it runs after them, and its trot */
const HEEL = 15;
const LEASH = 46;
const PET_TROT = 30;
/** how long a piece of work takes a villager once there, in ms: clearing the garden, a while for each chop */
const WORK_MS = 1100;
const CHOP_MS = 650;
const workMs = (w: Work, f: FarmState, now: number) => {
  if (w.kind !== "clear") return WORK_MS;
  const d = f.debris.find((x) => x.spot === w.spot);
  const kind = d ? debrisKind(d, now) : "weed";
  return CHOP_MS * (kind === "tree" ? 4 : kind === "rock" || kind === "stump" ? 2 : 1) + 300;
};
/** where a villager stands to work: at the foot of a plot, inside the front of a pen, below a tree */
function workSpot(w: Work, pens: readonly Pen[]): { x: number; y: number } {
  if (w.kind === "pick") return { x: ORCHARD_TREES[w.tree].x, y: ORCHARD_TREES[w.tree].y + 8 };
  if (w.kind === "clear") return { x: DEBRIS_SPOTS[w.spot].x, y: DEBRIS_SPOTS[w.spot].y + 7 };
  if ("plot" in w) {
    const r = plotRect(w.plot);
    return { x: r.x + r.w / 2, y: r.y + r.h - 3 };
  }
  const r = penRect(pens, w.pen);
  return { x: r.x + r.w / 2, y: r.y + r.h - 6 };
}

/** a customer on the map, for the order with this id */
interface Walker { slot: number; x: number; y: number; look: Look; who: string | null; leaving: boolean; facing: Facing; walk: number; moving: boolean }
/** each customer dresses their own way, the same every visit */
const lookFor = (template: number): Look => ({ skin: template % 4, hair: (template * 5 + 1) % 6, shirt: (template * 3 + 2) % 8, pants: (template + 1) % 5 });
/** the customers drawn on their own; the rest come as a farmer in their own colours */
const CUSTOMERS = ["elder", "lady", "teen", "suit", null, null] as const;
/** a customer's look by their order, but never one already standing on the farm */
const customerOf = (template: number, taken: Iterable<string | null>): string | null => {
  const busy = new Set(taken);
  for (let k = 0; k < CUSTOMERS.length; k++) {
    const who = CUSTOMERS[(template + k) % CUSTOMERS.length];
    if (who === null || !busy.has(who)) return who;
  }
  return null;
};
const FADE_MS = 360;

/** the farmer's frames in a look, standing then four walking: the drawn ones once loaded, else drawn in code */
export function framesFor(look: Look): Record<Facing, HTMLCanvasElement[]> {
  const drawn = farmerFrames(look);
  if (drawn) return drawn;
  const f = farmerSprites(look);
  const withStand = (list: HTMLCanvasElement[]) => [list[0], ...list];
  return { down: withStand(f.down), up: withStand(f.up), left: withStand(f.left), right: withStand(f.right) };
}
const lookKey = (l: Look) => `${l.skin}.${l.hair}.${l.shirt}.${l.pants}`;
/** the code-drawn sprites, with the drawn crop icons once they have loaded */
function withSheet(base: Sprites): Sprites {
  const sheet = sheetArt();
  return sheet ? { ...base, crops: { ...base.crops, ...sheet.icons, ...sheet.goods }, icons: { ...base.icons, ...sheet.goods } } : base;
}
/** where a drawn building sits: centred on its spot (or with its door at doorX), standing on the spot's floor */
function placeOn(img: { width: number; height: number }, r: { x: number; y: number; w: number; h: number }, dy: number, doorX?: number) {
  const { w, h } = sizeOf(img);
  const x = doorX === undefined ? r.x + r.w / 2 - w / 2 : r.x + r.w / 2 - doorX;
  return { x: Math.round(x), y: Math.round(r.y + r.h + dy - h), w, h };
}

interface StaticArt {
  land: Land | null;
  wilds: HTMLCanvasElement;
  ground: HTMLCanvasElement;
  lake: HTMLCanvasElement | null;
  scenery: ((typeof SCENERY)[number] & { art: Scenic })[];
  room: HTMLCanvasElement;
}
let staticCache: StaticArt | null = null;
/**
 * the ground, the lake, the trees and the barn room never change: drawn once, not each time the canvas is set
 * up; again (once) when the drawn land arrives
 */
function staticArt(sheet: SheetArt | null): StaticArt {
  const land = sheet?.land ?? null;
  if (staticCache && staticCache.land === land) return staticCache;
  staticCache = {
    land,
    wilds: drawWilds(WORLD_W, WORLD_H, WILD, land),
    ground: drawGround(WORLD_W, WORLD_H, land),
    lake: land ? null : drawLake(LAKE, JETTY),
    scenery: SCENERY.map((k, i) => ({ ...k, art: sceneryOf(k.kind, i + 1, land) })),
    room: sheet ? drawnRoom(sheet) : drawBarnRoom(ROOM.w, ROOM.h, SHELF_ITEMS.map((_, i) => shelfRect(i)), ROOM_DOOR),
  };
  return staticCache;
}
/** the drawn barn room with its wall shelves, at two pixels a map pixel (the crates stand among the walkers) */
function drawnRoom(sheet: SheetArt): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = ROOM.w * 2;
  c.height = ROOM.h * 2;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet.barnRoom, 0, 0, c.width, c.height);
  const shelf = sheet.land.shelf[0];
  for (const s of WALL_SHELVES) ctx.drawImage(shelf.img, s.x * 2, s.y * 2);
  return c;
}
/** a woven fruit basket on the barn's floor: its back and inside (drawn behind the fruit), or its front */
function drawBasket(ctx: CanvasRenderingContext2D, x: number, y: number, front: boolean) {
  const { w, h } = BASKET;
  if (!front) {
    fillPx(ctx, INK, x, y + 3, w, 5);
    fillPx(ctx, "#8a5a32", x + 1, y + 4, w - 2, 3);
    fillPx(ctx, "#5e3b1f", x + 2, y + 6, w - 4, 2);
    return;
  }
  fillPx(ctx, INK, x, y + 7, w, h - 7);
  fillPx(ctx, "#c68a4a", x + 1, y + 8, w - 2, h - 9);
  // the weave: rows of light and dark reed, the rim on top
  for (let ry = y + 10; ry < y + h - 1; ry += 3)
    for (let rx = x + 1 + ((ry - y) % 2 ? 0 : 2); rx < x + w - 2; rx += 4) fillPx(ctx, "#9c6a36", rx, ry, 2, 1);
  fillPx(ctx, "#e2b072", x + 1, y + 8, w - 2, 1);
  fillPx(ctx, "#9c6a36", x + 1, y + h - 2, w - 2, 1);
}

/** where the goods stand: on a wall shelf's board, or in a crate behind its front */
const goodsBase = (i: number) => (i < 6 ? WALL_SHELVES[Math.floor(i / 3)].y + 5 : CRATES[Math.floor((i - 6) / 3)].y + 10);

/** the drawn lake's place: its water over the lake, its jetty on the jetty */
const POND_AT = { x: LAKE.x - 24, y: LAKE.y - 10 };
/** the drawn plots are a little bigger than a plot: their planks go round it */
const PLOT_EDGE = 1;

/** each plot or pen's box in a piece of land for sale */
function lots(r: { x: number; y: number; w: number; h: number }, w: number, h: number, gap: number) {
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let y = r.y; y < r.y + r.h; y += h + gap) for (let x = r.x; x < r.x + r.w; x += w + gap) out.push({ x, y, w, h });
  return out;
}

/**
 * A signpost: a board of planks on two posts, as wide as its words, standing on (x, y); the English name in bold,
 * whose house it is in small letters under it. The words are drawn at the screen's own fineness, to be read.
 */
function drawSignpost(ctx: CanvasRenderingContext2D, s: Signpost, font: string, art: SheetArt["sign"] | null) {
  if (art) return drawnSignpost(ctx, s, font, art);
  const big = `700 6px ${font}`;
  const small = `600 5px ${font}`;
  ctx.font = big;
  let tw = ctx.measureText(s.title).width;
  if (s.sub) {
    ctx.font = small;
    tw = Math.max(tw, ctx.measureText(s.sub).width);
  }
  const w = Math.max(18, Math.ceil(tw) + 8);
  const h = s.sub ? 14 : 9;
  const left = Math.round(s.x - w / 2);
  const top = Math.round(s.y - 4 - h);
  drawShadow(ctx, Math.round(s.x), Math.round(s.y) - 1, w - 4);
  // the posts, then the board over them: an outline, the planks, a light top edge and the seams between planks
  for (const px of [left + 3, left + w - 5]) {
    fillPx(ctx, "#3a2212", px - 1, top + 2, 4, h + 2);
    fillPx(ctx, "#8a5a32", px, top + 2, 2, h + 2);
  }
  fillPx(ctx, "#3a2212", left, top, w, h);
  fillPx(ctx, "#d7a36a", left + 1, top + 1, w - 2, h - 2);
  fillPx(ctx, "#ecc48f", left + 1, top + 1, w - 2, 1);
  fillPx(ctx, "#b9844f", left + 1, top + h - 2, w - 2, 1);
  if (s.sub) fillPx(ctx, "#c4905a", left + 2, top + 8, w - 4, 1);
  ctx.fillStyle = "#3a2212";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = big;
  ctx.fillText(s.title, left + w / 2, top + 6.6);
  if (s.sub) {
    ctx.font = small;
    ctx.fillStyle = "#4a2c16";
    ctx.fillText(s.sub, left + w / 2, top + 12.4);
  }
  ctx.textAlign = "left";
}

/**
 * The drawn signpost: the board's two ends with a stretch of its middle between them, as wide as the words, on its
 * two posts. A name alone on the board without the seam, larger; a name and a line under it either side of the seam.
 */
function drawnSignpost(ctx: CanvasRenderingContext2D, s: Signpost, font: string, art: SheetArt["sign"]) {
  const big = s.sub ? `700 5.5px ${font}` : `700 6.5px ${font}`;
  const small = `600 4.5px ${font}`;
  ctx.font = big;
  let tw = ctx.measureText(s.title).width;
  if (s.sub) {
    ctx.font = small;
    tw = Math.max(tw, ctx.measureText(s.sub).width);
  }
  const [l, m, r] = s.sub ? [art.leftSeam, art.midSeam, art.rightSeam] : [art.left, art.mid, art.right];
  const end = sizeOf(l);
  const bh = end.h;
  const w = Math.max(24, Math.ceil(tw) + end.w * 2 - 2);
  const post = sizeOf(art.post);
  const left = Math.round(s.x - w / 2);
  const top = Math.round(s.y - post.h - bh + 1);
  drawShadow(ctx, Math.round(s.x), Math.round(s.y) - 1, w - 2);
  // the posts first, their tops behind the board
  for (const at of [SIGN_SHEET.postAt, 1 - SIGN_SHEET.postAt]) ctx.drawImage(art.post, Math.round(left + w * at - post.w / 2), top + bh - 1, post.w, post.h);
  ctx.drawImage(l, left, top, end.w, bh);
  ctx.drawImage(m, left + end.w, top, w - end.w * 2, bh);
  ctx.drawImage(r, left + w - end.w, top, end.w, bh);
  ctx.fillStyle = "#3a2212";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = big;
  const seam = SIGN_SHEET.seam / 2;
  ctx.fillText(s.title, left + w / 2, s.sub ? top + seam - 1.1 : top + bh / 2 + 2.3);
  if (s.sub) {
    ctx.font = small;
    ctx.fillStyle = "#4a2c16";
    ctx.fillText(s.sub, left + w / 2, top + seam + 4.4);
  }
  ctx.textAlign = "left";
}

let priceCoin: HTMLCanvasElement | null = null;
/** the price of land for sale on a drawn wooden sign standing in its middle */
function drawPriceSign(ctx: CanvasRenderingContext2D, land: Land, r: { x: number; y: number; w: number; h: number }, price: number) {
  const sign = land.sign[0];
  const x = Math.round(r.x + r.w / 2);
  const y = Math.round(r.y + r.h / 2 + 8);
  drawShadow(ctx, x, y - 1, 10);
  ctx.drawImage(sign.img, x - sign.ax, y - sign.ay, sign.w, sign.h);
  // the price on the board, a coin pinned to its corner
  const text = String(price);
  const left = x - sign.ax;
  const tx = Math.round(left + sign.w / 2 - (text.length * 4 - 1) / 2);
  const ty = Math.round(y - sign.ay + 4);
  drawDigits(ctx, tx, ty, text, INK);
  priceCoin ??= coinIcon();
  ctx.drawImage(priceCoin, Math.round(left - 3), Math.round(y - sign.ay - 2));
}

/** a drawn pen over its box: the fence round it, the floor on the box */
/** a fish pond: a rim of stones round clear water, with a few lily pads at a corner */
function drawFishPond(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, t: number, i: number) {
  const { x, y, w, h } = r;
  // the outline, with its corners cut round
  fillPx(ctx, INK, x + 3, y + 2, w - 6, h - 2);
  fillPx(ctx, INK, x + 1, y + 4, w - 2, h - 6);
  fillPx(ctx, "#b7ae9c", x + 4, y + 3, w - 8, h - 4);
  fillPx(ctx, "#b7ae9c", x + 2, y + 5, w - 4, h - 8);
  // the stones of the rim, lighter on top and darker below
  for (let k = 0; k < w - 8; k += 5) {
    fillPx(ctx, "#d8d0bf", x + 5 + k, y + 3, 3, 1);
    fillPx(ctx, "#8e8676", x + 4 + k, y + h - 3, 3, 1);
  }
  for (let k = 0; k < h - 10; k += 5) {
    fillPx(ctx, "#8e8676", x + 2, y + 6 + k, 1, 3);
    fillPx(ctx, "#8e8676", x + w - 3, y + 6 + k, 1, 3);
  }
  // the water: deeper at the edge, ripples drifting across it
  fillPx(ctx, "#3f8fc6", x + 5, y + 6, w - 10, h - 11);
  fillPx(ctx, "#5fb4e6", x + 6, y + 8, w - 12, h - 14);
  for (let k = 0; k < 3; k++) {
    const rx = x + 8 + Math.round(((t / 90 + k * 17 + i * 11) % (w - 22)));
    fillPx(ctx, "#a9ddf7", rx, y + 11 + k * 6, 5, 1);
  }
  // lily pads in the far corner
  fillPx(ctx, "#3c9a3a", x + w - 13, y + 8, 5, 3);
  fillPx(ctx, "#5fbf4f", x + w - 12, y + 8, 3, 2);
  fillPx(ctx, "#ff8fb1", x + w - 10, y + 8, 1, 1);
}

/** the ground staked out for fish ponds still to dig */
function drawPondLot(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }) {
  fillPx(ctx, "rgba(31,27,46,0.35)", r.x + 2, r.y + 3, r.w - 4, r.h - 4);
  fillPx(ctx, "#b98f5e", r.x + 3, r.y + 4, r.w - 6, r.h - 6);
  fillPx(ctx, "#a37a4b", r.x + 6, r.y + 8, r.w - 12, r.h - 14);
  for (const [sx, sy] of [[r.x + 2, r.y + 2], [r.x + r.w - 4, r.y + 2], [r.x + 2, r.y + r.h - 5], [r.x + r.w - 4, r.y + r.h - 5]]) {
    fillPx(ctx, INK, sx, sy - 3, 2, 6);
    fillPx(ctx, "#e8d8b0", sx, sy - 3, 2, 2);
  }
}

/** the ice box in the barn's corner, open, with ice in it (the fish stand in it) */
function drawIceBox(ctx: CanvasRenderingContext2D) {
  const { x, y, w, h } = ICEBOX;
  // the box
  fillPx(ctx, INK, x - 1, y - 1, w + 2, h + 2);
  fillPx(ctx, "#e8f2fa", x, y, w, h);
  fillPx(ctx, "#3e8fe0", x, y + h - 9, w, 9);
  fillPx(ctx, "#2a6cb0", x, y + h - 2, w, 2);
  // the ice inside
  fillPx(ctx, "#cfe9fb", x + 2, y + 2, w - 4, h - 12);
  for (let k = 0; k < w - 6; k += 4) fillPx(ctx, "#ffffff", x + 3 + k, y + 3 + (k % 8 ? 2 : 0), 2, 2);
  fillPx(ctx, "#ffffff", x + 3, y + h - 7, 6, 1);
}

function penAt(img: { w: number; h: number }, r: { x: number; y: number; w: number; h: number }) {
  return { x: Math.round(r.x + r.w / 2 - img.w / 2), y: r.y + r.h + 2 - img.h };
}

/** a bit flying off something that happened: a leaf, a clod, a drop, a coin's glint, confetti */
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; color: string; size: number }
/** a label floating up: "+2" and an icon, "+3XP" */
interface Float { x: number; y: number; age: number; lines: { text: string; color: string; icon?: HTMLCanvasElement }[]; small?: boolean }

/** what the hunt tells the game: a monster felled, something picked up, the farmer knocked out, a potion drunk */
export type HuntNews = Extract<HuntEvent, { kind: "kill" | "pick" | "down" }> | { kind: "potion"; id: PotionId };
const NO_KIT = startKit();
/**
 * Where each skill sits round the blow's button (76 wide, in the corner): the three on a quarter circle about its
 * middle, far enough apart that none touches the next; the finisher (56 wide) outside them on the left, and the two
 * potions (40 wide) along the bottom beyond it.
 */
const SKILL_AT: CSSProperties[] = [
  { right: 86, bottom: 13 },
  { right: 65, bottom: 65 },
  { right: 13, bottom: 86 },
  { right: 138, bottom: 50 },
];
/** the potions along the bottom; on a narrow screen (the stick for walking on the left) above the finisher instead */
const POTION_AT = {
  hp: "bottom-[6px] right-[244px] max-sm:bottom-[118px] max-sm:right-[168px]",
  mp: "bottom-[6px] right-[196px] max-sm:bottom-[118px] max-sm:right-[118px]",
} as const;

/**
 * A skill's button: its drawn picture in a dark round slot with a gold rim, its key, its mana; while it waits, a
 * shade sweeping round with the seconds left; short of mana, greyed; locked till its level. The finisher's slot is
 * ringed by its rage, filling, and glows when full.
 */
function SkillButton({
  slot,
  sk,
  open,
  need,
  onUse,
  btnRef,
  shadeRef,
  secsRef,
  ringRef,
  style,
}: {
  slot: number;
  sk: Skill;
  open: boolean;
  need: number;
  onUse: (slot: number) => void;
  btnRef: (el: HTMLButtonElement | null) => void;
  shadeRef: (el: HTMLSpanElement | null) => void;
  secsRef: (el: HTMLSpanElement | null) => void;
  ringRef?: RefObject<HTMLSpanElement | null>;
  style: CSSProperties;
}) {
  const fin = slot === 3;
  return (
    <button
      ref={btnRef}
      type="button"
      // on the finger's touch, not on a click: a phone makes no click for a tap while another finger is down (on the
      // stick, walking), so a skill tapped on the move was lost; a key on the button still clicks
      onPointerDown={(e) => {
        if (e.button > 0) return;
        e.preventDefault();
        onUse(slot);
      }}
      onClick={(e) => {
        if (e.detail === 0) onUse(slot);
      }}
      disabled={!open}
      data-state={open ? "cool" : "locked"}
      aria-label={`${sk.en} · ${sk.vi} (phím ${slot + 1}${slot === 0 ? " hoặc F" : ""}): ${open ? (fin ? "tuyệt chiêu, dùng khi thanh nộ đầy" : `${sk.mp} mana`) : `mở ở cấp thợ săn ${need}`}`}
      title={`${sk.en} · ${sk.vi}: ${sk.say}`}
      style={style}
      className={`group pointer-events-auto absolute grid place-items-center rounded-full ${fin ? "size-14 p-[3px]" : "size-[50px]"} active:scale-95 disabled:cursor-not-allowed`}
    >
      {/* the finisher's rage, filling round it */}
      {fin && <span ref={ringRef} aria-hidden className="absolute inset-0 rounded-full group-data-[state=ready]:animate-pulse" style={{ background: "conic-gradient(#ffd23f 0deg, rgba(20,22,34,0.55) 0)" }} />}
      <span className="relative grid size-full place-items-center overflow-hidden rounded-full border-2 border-[#f5c542] bg-[radial-gradient(circle_at_50%_35%,#3a3f5c,#161927)] shadow-[0_3px_0_0_#0d0f18,inset_0_0_0_1px_#0d0f18] group-data-[state=locked]:border-[#6b6f80] group-data-[state=ready]:shadow-[0_3px_0_0_#0d0f18,0_0_10px_2px_rgba(255,210,63,0.75)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a pixel icon from public/, drawn as it is */}
        <img src={`/battle/skill-${sk.id}.png`} alt="" aria-hidden width={40} height={40} className="size-[78%] [image-rendering:pixelated] group-data-[state=locked]:opacity-35 group-data-[state=locked]:grayscale group-data-[state=mana]:opacity-60 group-data-[state=mana]:grayscale" />
        {/* the wait, sweeping round */}
        <span ref={shadeRef} aria-hidden className="pointer-events-none absolute inset-0" />
        <span ref={secsRef} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-base font-extrabold text-white [text-shadow:0_1px_2px_#000,0_0_3px_#000]" />
        {!open && (
          <span aria-hidden className="absolute inset-0 grid place-items-center text-[11px] font-extrabold leading-none text-white [text-shadow:0_1px_2px_#000]">
            🔒
            <br />
            Lv{need}
          </span>
        )}
      </span>
      {/* its key, and its mana (or MAX for the finisher) */}
      <span aria-hidden className="absolute -left-1 -top-1 grid h-4 min-w-4 place-items-center rounded-[5px] border border-[#0d0f18] bg-[#f5c542] px-0.5 text-[10px] font-extrabold leading-none text-[#161927]">
        {slot + 1}
      </span>
      {open && !fin && (
        <span aria-hidden className="absolute -bottom-1.5 rounded-full border border-[#0d0f18] bg-[#2557d6] px-1 text-[9px] font-extrabold leading-3 text-white">
          {sk.mp}
        </span>
      )}
    </button>
  );
}
/** the stage whose drawn art each monster is in (the wood's are in the wood's own sheet) */
const STAGE_OF: Partial<Record<MonsterId, string>> = {
  ...Object.fromEntries(STAGES.filter((s) => s.id !== "wood").flatMap((s) => [...s.pool, ...s.bosses].map((id) => [id, s.id]))),
  // the beach's own, drawn on a sheet of their own
  ...Object.fromEntries((["crab", "jellyfish", "seagull", "seaturtle", "pirate", "kingcrab", "kraken"] as const).map((id) => [id, "coast"])),
};
let codeSets: Record<MonsterId, MobSet> | null = null;
/** a monster's frames: its stage's drawing, the wood's, the wood's monster it moves like, or drawn in code */
function mobFrames(kind: MonsterId): MobSet {
  const st = STAGE_OF[kind];
  const own = st ? stageArt(st)?.mobs[kind] : battleArt()?.mobs[kind];
  if (own) return own;
  const base = MONSTERS[kind].base;
  if (battleArt()?.mobs[base]) return battleArt()!.mobs[base];
  codeSets ??= codeMobs();
  return codeSets[kind] ?? codeSets[base];
}
const THREAT_COLOR = { easy: "#9aa3ad", fair: "#4fc04a", hard: "#ffb21f", deadly: "#ff3b30" } as const;
const FACE_DIR: Record<Facing, { x: number; y: number }> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
/** where an animal is in its pen, and where it is going */
interface Roam { x: number; to: number; wait: number; facing: "left" | "right" }

const BITS: Record<string, string[]> = {
  harvest: ["#6fc64b", "#3c9a3a", "#a6e47a", "#b77a45"],
  collect: ["#ffffff", "#ffd23f", "#f3e3c3"],
  plant: ["#7a4a22", "#9c7240", "#5a3a20"],
  water: ["#8fd3ff", "#3e8fe0", "#ffffff"],
  deliver: ["#ffd23f", "#fff3b0", "#f28a2e"],
  feed: ["#f0cf5c", "#c9a23c", "#ffffff"],
  buy: ["#ffd23f", "#ff8fb1", "#8fd3ff", "#ffffff"],
  fish: ["#8fd3ff", "#ffffff", "#3e8fe0"],
  miss: ["#c9ccd6", "#9a9eab"],
  chop: ["#b77a45", "#8a5a30", "#6fc64b", "#3c9a3a", "#c9ccd6"],
  level: ["#e0453a", "#ffd23f", "#6fc64b", "#3e8fe0", "#8e6ce8", "#ff8fb1"],
};

/** an action written "English · Tiếng Việt": the English on the button, the Vietnamese after it where there is room */
/**
 * What is in reach, its Vietnamese gloss softer than the English round it ("📋 Order board · Bảng đơn hàng: 3
 * waiting"), so a line that wraps on a phone still reads English first. Left as it is when no gloss is found.
 */
function InfoTitle({ text }: { text: string }) {
  const m = /^(.+?) · ([^:·]+?)(:.*)?$/.exec(text);
  if (!m || !/[à-ỹđ]/i.test(m[2])) return <>{text}</>;
  // a short gloss and a short tail (": 3 waiting") wrap as one piece, never "3" on one line and "waiting" on the next
  const short = m[2].length + (m[3]?.length ?? 0) <= 30;
  return (
    <>
      {m[1]}{" "}
      <span className={short ? "whitespace-nowrap" : undefined}>
        <span className="font-normal text-ink-soft">· {m[2]}</span>
        {m[3]}
      </span>
    </>
  );
}

function ActionLabel({ text }: { text: string }) {
  const [en, vi] = text.split(" · ");
  return (
    <>
      <span lang="en">{en}</span>
      {vi && <span className="hidden font-semibold opacity-80 sm:inline"> · {vi}</span>}
    </>
  );
}

/**
 * The farm as a 2D pixel-art map filling its box, with the farmer walking on it: arrow keys or WASD to walk
 * and E (or Space) to use what is in reach, or a tap to walk somewhere and use what was tapped. The bar along
 * the bottom says what is in reach (or what to do next) with the same action as a button, so the map works
 * without a keyboard or pointer too. Using the barn walks inside it. Each order's customer walks in and waits on
 * the path, the sky follows the learner's clock, and what happens bursts and floats up where it happened.
 */
export function FarmWorld({
  farm,
  now,
  onAct,
  describe,
  onNear,
  hint,
  hud,
  toasts,
  full = false,
  fishing = null,
  onFishStop,
  overlay,
  back = null,
  village,
  asks = NO_ASKS,
  petShow = null,
  onPet,
  mail = false,
  onRide,
  kit = NO_KIT,
  hunterXp = 0,
  onHero,
  bossesDown = NO_BOSSES,
  onHunt,
}: {
  /** the gear the farmer fights with in the lands (the Monster Wood's kit) */
  kit?: Kit;
  /** the hunter's experience, for their level */
  hunterXp?: number;
  /** opens the character sheet (C or I) */
  onHero?: () => void;
  /** the bosses felled today, not met again until tomorrow */
  bossesDown?: string[];
  /** what happens in a fight, for the game to pay and count */
  onHunt?: (e: HuntNews) => void;
  /** on or off the mount (the farm's stable says which, and whether the farmer is on it) */
  onRide?: () => void;
  /** a letter waits in the mailbox today: its flag up (a dish done in the kitchen shows over the farmhouse by itself) */
  mail?: boolean;
  /** the walking pet showing a trick (a move), or puzzled by a wrong command (no move), since a moment of performance.now */
  petShow?: PetShow | null;
  /** the walking pet tapped */
  onPet?: () => void;
  /** the villagers' work, from the game */
  village?: VillageHooks;
  /** the plots whose watering word a villager brought to the learner, waiting for an answer */
  asks?: number[];
  /** start where the farmer came back from: the Monster Wood's gate or the race track's door, not by the house */
  back?: "wood" | "race" | null;
  /** a trip to the jetty under way: the farmer stands to it and the rod, line, float and fish are drawn */
  fishing?: FishTrip | null;
  /** the farmer walked off (or pressed Esc) mid-trip: reel in */
  onFishStop?: () => void;
  /** a card over the map, under the display (the fish on the line, what came of it) */
  overlay?: ReactNode;
  /** filling the whole screen: no frame round the map */
  full?: boolean;
  farm: FarmState;
  now: number;
  onAct: (t: Target) => void;
  describe: (t: Target) => TargetInfo;
  /** told whenever what is in reach changes */
  onNear?: (t: Target | null) => void;
  /** the next thing worth doing: an arrow over it, and a line in the bar when nothing is in reach */
  hint?: Hint | null;
  /** the game's heads-up display, over the top of the map */
  hud?: ReactNode;
  /** news of the moment, shown just under the display */
  toasts?: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<Target | null>(null);
  const [view, setView] = useState<View>({ cssW: 0, cssH: 0, dpr: 1, devW: 0, devH: 0 });
  const [hudH, setHudH] = useState(56);
  /** the parts of the view under the display and the bar, in CSS pixels, kept clear of the farmer by the camera */
  const insets = useRef({ top: 0, bottom: 0 });
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    /**
     * The canvas's size in real screen pixels, as the browser lays it out. With the screen scaled (125%, 150%)
     * the CSS size times the ratio is not a whole number: a canvas of the rounded size gets stretched unevenly,
     * some art pixels one screen pixel wide and some two, which looks smeared. Sized exactly, none are.
     */
    let dev: { w: number; h: number } | null = null;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const next = {
        cssW: el.clientWidth,
        cssH: el.clientHeight,
        dpr,
        // trusted only when it agrees with the CSS size and the ratio (an emulated screen can disagree)
        devW: dev && Math.abs(dev.w - el.clientWidth * dpr) <= 2 ? dev.w : Math.round(el.clientWidth * dpr),
        devH: dev && Math.abs(dev.h - el.clientHeight * dpr) <= 2 ? dev.h : Math.round(el.clientHeight * dpr),
      };
      // the same size keeps the same object, so the drawing loop is not set up again
      setView((v) => (v.cssW === next.cssW && v.cssH === next.cssH && v.dpr === next.dpr && v.devW === next.devW && v.devH === next.devH ? v : next));
      // what the display and the bar cover, from the edges (with the notch and the home bar on a full screen phone)
      const hud = hudRef.current;
      const bar = barRef.current;
      const wrap = wrapRef.current;
      insets.current = { top: hud ? hud.offsetTop + hud.offsetHeight : 8, bottom: bar && wrap ? wrap.clientHeight - bar.offsetTop : 8 };
      setHudH(hudRef.current?.offsetHeight ?? 56);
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
    if (hudRef.current) ro.observe(hudRef.current);
    if (barRef.current) ro.observe(barRef.current);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  const player = useRef({ ...(back === "wood" ? GATE_SPOT : back === "race" ? TRACK_SPOT : START), facing: (back === "wood" ? "left" : "down") as Facing, walk: 0, moving: false, hop: -Infinity, side: (back === "wood" ? "left" : "right") as "left" | "right", stride: 0, flew: false });
  /** the bits and labels flying, and where each animal is in its pen: kept if the canvas is set up again */
  const fxRef = useRef<{ bits: Bit[]; floats: Float[]; roam: Map<number, Roam> }>({ bits: [], floats: [], roam: new Map() });
  const keys = useRef(new Set<string>());
  /** the thumb stick on a touch screen: where it is pushed, each way from -1 to 1 (null when let go) */
  const stick = useRef<{ x: number; y: number } | null>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const touch = useSyncExternalStore(onCoarseChange, isCoarse, () => false);
  /** a tap's walk: the corners of the way there, and the thing to use on arrival */
  const goal = useRef<{ way: { x: number; y: number }[]; obj: WorldObject | null; stuck: number } | null>(null);
  const tapMark = useRef<{ x: number; y: number; t: number } | null>(null);
  const nearRef = useRef<Target | null>(null);
  const camera = useRef({ x: 0, y: 0 });
  const crowd = useRef(new Map<string, Walker>());
  /** what can be used in the scene as it was last drawn, for a tap to find */
  const objectsRef = useRef<WorldObject[]>([]);

  const [scene, setScene] = useState<Scene>("farm");
  const sceneRef = useRef<Scene>("farm");
  const fade = useRef(-Infinity);

  /** walks into the barn or back out, with a short fade */
  /** the player's zoom, in notches in (+) or out (-) from the zoom that shows the farm; kept between visits */
  const zoomStep = useRef(0);
  /** on the full screen the map starts further out */
  const fullRef = useRef(full);
  useEffect(() => {
    fullRef.current = full;
  }, [full]);
  useEffect(() => {
    zoomStep.current = Number(localStorage.getItem("ce:farm:zoom")) || 0;
  }, []);
  /** a notch in or out, when there is one to go */
  const zoomBy = (d: number) => {
    const covered = insets.current.top + insets.current.bottom;
    const now = zoomFor(null, view, covered, zoomStep.current, fullRef.current);
    let next = zoomStep.current + d;
    // the notches past either end are dropped, so one press back always does something
    while (zoomFor(null, view, covered, next, fullRef.current) === now && Math.abs(next - zoomStep.current) < 6) next += d;
    if (zoomFor(null, view, covered, next, fullRef.current) === now) return;
    const start = zoomFor(null, view, covered, 0, fullRef.current);
    // stored as how far from the farm-sized zoom it really is
    zoomStep.current = Math.round(((zoomFor(null, view, covered, next, fullRef.current) - start) * view.dpr) / 2);
    localStorage.setItem("ce:farm:zoom", String(zoomStep.current));
  };
  const zoomByRef = useRef(zoomBy);
  useEffect(() => {
    zoomByRef.current = zoomBy;
  });
  // the mouse wheel zooms the map (not the page) while over it
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    let acc = 0;
    const onWheel = (e: WheelEvent) => {
      if (isIndoors(sceneRef.current) || e.ctrlKey) return;
      e.preventDefault();
      acc += e.deltaY;
      if (Math.abs(acc) < 60) return;
      zoomByRef.current(acc < 0 ? 1 : -1);
      acc = 0;
    };
    c.addEventListener("wheel", onWheel, { passive: false });
    return () => c.removeEventListener("wheel", onWheel);
  }, []);
  const moveTo = (to: Scene) => {
    const p = player.current;
    const from = sceneRef.current;
    sceneRef.current = to;
    setScene(to);
    goal.current = null;
    const at = to === "barn" ? ROOM_START : to === "casino" ? CASINO_START : from === "casino" ? CASINO_DOOR_OUT : BARN_DOOR_OUT;
    p.x = at.x;
    p.y = at.y;
    p.facing = to === "farm" ? "down" : "up";
    p.moving = false;
    fade.current = performance.now();
    nearRef.current = null;
    setNear(null);
  };
  /** the land just come into, its name shown for a moment */
  const [arrived, setArrived] = useState<{ place: Place; at: number } | null>(null);
  useEffect(() => {
    if (!arrived) return;
    const id = window.setTimeout(() => setArrived(null), 2600);
    return () => window.clearTimeout(id);
  }, [arrived]);
  /** going out of one place into another, by a way out (or the map): in at its arrival spot, facing on */
  const travel = (to: Place, at: { x: number; y: number }, facing: Facing) => {
    const p = player.current;
    sceneRef.current = to;
    setScene(to);
    goal.current = null;
    p.x = at.x;
    p.y = at.y;
    p.facing = facing;
    if (facing === "left" || facing === "right") p.side = facing;
    p.moving = false;
    fade.current = performance.now();
    nearRef.current = null;
    setNear(null);
    setArrived({ place: to, at: performance.now() });
  };
  const takeExit = (e: Exit) => travel(e.to, e.at, e.facing);
  /** the map open, to go straight to another place */
  const [mapOpen, setMapOpen] = useState(false);
  /** straight to a place from the map: in where its road from here comes in */
  const goPlace = (to: Place) => {
    const here = sceneRef.current;
    setMapOpen(false);
    if (here === to || isIndoors(here)) return;
    const e = wayInto(to, here as Place);
    if (e) takeExit(e);
    window.setTimeout(() => canvasRef.current?.focus({ preventScroll: true }), 0);
  };
  /** using something: the barn, the casino once built, and their doors move between the scenes; the rest is the game's */
  const use = (t: Target) => {
    player.current.hop = performance.now();
    const here = sceneRef.current;
    if (t.kind === "exit" && !isIndoors(here)) {
      const e = exitsOf(here as Place).find((x) => x.to === PLACES[t.i]?.id);
      if (e) takeExit(e);
    } else if (t.kind === "barn") moveTo("barn");
    else if (t.kind === "casino" && live.current.farm.casino) moveTo("casino");
    else if (t.kind === "door") moveTo("farm");
    else onAct(t);
  };
  /** walks to a thing on the map (by a tap, or the hint's button) and uses it on arrival */
  const walkTo = (obj: WorldObject | null, to: { x: number; y: number }) => {
    const s = sceneRef.current;
    const f = live.current.farm;
    // on the wing, straight there over whatever is in the way
    const way =
      !isIndoors(s) && flyingNow(f)
        ? [to]
        : findPath(
            player.current,
            to,
            s === "barn" ? roomWalls() : s === "casino" ? casinoWalls() : isRegion(s) ? regionWalls(s) : solids(builtHouses(f), f.track, f.casino),
            roomOf(s) ?? (isRegion(s) ? placeSize(s) : { w: WORLD_W, h: WORLD_H }),
          );
    goal.current = { way: way ?? [to], obj, stuck: 0 };
  };

  // what the drawing loop reads each frame, without restarting it
  const live = useRef({ farm, now, use, onNear, hint, fishing, onFishStop, village, asks, petShow, mail, kit, hunterXp, bossesDown, onHunt, onRide });
  useEffect(() => {
    live.current = { farm, now, use, onNear, hint, fishing, onFishStop, village, asks, petShow, mail, kit, hunterXp, bossesDown, onHunt, onRide };
  });
  /** the fight in the land the farmer is in: its monsters, shots and drops; when they were knocked out; what a button did */
  const huntRef = useRef<{ h: Hunt | null; downAt: number; queue: HuntEvent[] }>({ h: null, downAt: -1, queue: [] });
  /**
   * The fight's hands: the blow's key or button held (or tapped once), the skill waiting for the farmer to be off
   * the mount, the farmer got off by a fight (to get back on once it is over), when they last struck, and where the
   * blows landed (for their flash)
   */
  const fightIn = useRef({ held: false, tap: false, skill: -1, autoOff: false, offAt: -1e9, lastAt: -1e9, lastBlow: -1, hits: [] as { x: number; y: number; at: number; crit: boolean; ang: number; melee: boolean }[], casts: [] as Cast[], coin: 0, coinAt: 0, coinDrop: null as Drop | null, coinFloat: null as Float | null, chinkAt: 0, stone: 0, stoneDrop: null as Drop | null, stoneFloat: null as Float | null, warm: false });
  /** the bars of the fight, changed in place each frame (no rendering for them) */
  const hpBar = useRef<HTMLDivElement>(null);
  const hpText = useRef<HTMLSpanElement>(null);
  const mpBar = useRef<HTMLDivElement>(null);
  const bossBox = useRef<HTMLDivElement>(null);
  const bossBar = useRef<HTMLDivElement>(null);
  const bossName = useRef<HTMLSpanElement>(null);
  /** each skill button's shade, as tall as its wait (the finisher's, as its rage is short), and whether it can be used */
  const skillWait = useRef<(HTMLSpanElement | null)[]>([]);
  const skillSecs = useRef<(HTMLSpanElement | null)[]>([]);
  const skillBtn = useRef<(HTMLButtonElement | null)[]>([]);
  const rageRing = useRef<HTMLSpanElement>(null);
  /** the hunter's level and blow, as the gear and experience stand */
  const fighterNow = (): Fighter => fighterOf(live.current.kit, hunterLevel(live.current.hunterXp).lv);
  /** the weapon's skill, from its key or button */
  const castSkill = (slot = 0) => {
    const H = huntRef.current.h;
    if (!H || !isRegion(sceneRef.current)) return;
    // on a mount: off it first, and the skill as soon as the farmer is down
    if (ridingNow(live.current.farm)) {
      fightIn.current.skill = slot;
      return;
    }
    fightIn.current.lastAt = performance.now();
    const p = player.current;
    const flying = flyingNow(live.current.farm);
    huntRef.current.queue.push(...fireSkill(H, fighterNow(), { x: p.x, y: p.y, flying, dir: FACE_DIR[p.facing] }, slot));
  };
  const hunterLv = hunterLevel(hunterXp).lv;
  /** the weapon's four skills, for their buttons */
  const fightSkills = KITS[kit.weapon].map(skillById);
  const trySlot = (slot: number) => {
    castSkill(slot);
    canvasRef.current?.focus({ preventScroll: true });
  };
  /** a potion drunk, from its key or button: only one carried, and only when it helps */
  const drinkPotion = (id: PotionId) => {
    const H = huntRef.current.h;
    if (!H || !isRegion(sceneRef.current) || live.current.kit.potions[id] <= 0) return;
    if (drink(H, fighterNow(), id, POTIONS[id].gives)) {
      live.current.onHunt?.({ kind: "potion", id });
      const p = player.current;
      fxRef.current.floats.push({ x: p.x, y: p.y - 22, age: 0, small: true, lines: [{ text: id === "hp" ? "+❤️" : "+💧", color: id === "hp" ? "#ff8a80" : "#8fc7ff" }] });
    }
  };
  /** the walking pet: where it is, which way it faces, and the farmer's steps it is following */
  const petRef = useRef({
    kind: "",
    x: 0,
    y: 0,
    left: false,
    moving: false,
    walk: 0,
    trail: [] as { x: number; y: number }[],
    /** where it is trotting to, and until when it sits */
    goal: null as { x: number; y: number } | null,
    until: 0,
    catching: false,
  });
  /** the villagers on the map, by their house */
  const town = useRef(new Map<number, Townie>());
  /** the zoom notches in use: the player's, and one more in while fishing, to see the float */
  const stepNow = () => zoomStep.current + (live.current.fishing && sceneRef.current === "farm" ? 1 : 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !view.cssW) return;
    const dpr = view.dpr;
    canvas.width = view.devW;
    canvas.height = view.devH;
    const ctx = canvas.getContext("2d")!;
    let art = withSheet(sprites());
    const coin = coinIcon();
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-baloo").trim() || "system-ui";
    let stat = staticArt(sheetArt());
    const roomObjs = roomObjects();
    const roomWallList = roomWalls();
    const casinoObjs = casinoObjects();
    const casinoWallList = casinoWalls();
    let lookNow = live.current.farm.look;
    let farmer = framesFor(lookNow);
    const walkerArt = new Map<string, ReturnType<typeof framesFor>>();
    // the drawn sprites arrive a moment after the first frame: swap them in
    const stopArt = onSheetArt(() => {
      art = withSheet(sprites());
      stat = staticArt(sheetArt());
      farmer = framesFor(lookNow);
      walkerArt.clear();
    });
    const shade = document.createElement("canvas");
    const { bits, floats, roam } = fxRef.current;
    /** the chops each thing in the garden has had, and when the last one landed (it shakes) */
    const chops = new Map<number, { hits: number; at: number }>();
    let seeded = false;
    /** the trip the farmer last walked away from, and the trips whose splashes are made */
    let stopped = -1;
    let splashFor = -1;
    let reelFor = -1;
    const catches = fishSprites();
    let dust = 0;
    let raf = 0;
    let last = performance.now();

    // ---- what happened, where: bits flying off it and a label floating up
    const iconFor = (id?: string) => (!id ? undefined : id === "coin" ? coin : (art.crops[id] ?? art.icons[id]));
    const stopFx = onFx((e: FxEvent) => {
      const zoom = zoomFor(fitOf(sceneRef.current), view, insets.current.top + insets.current.bottom, stepNow(), fullRef.current);
      let x: number;
      let y: number;
      const o = e.at && objectsRef.current.find((k) => k.kind === e.at!.kind && k.i === e.at!.i);
      if (o) {
        x = o.rect.x + o.rect.w / 2;
        y = o.rect.y + Math.min(o.rect.h / 2, 12);
      } else {
        x = player.current.x;
        y = player.current.y - 20;
      }
      const colors = BITS[e.kind] ?? BITS.buy;
      if (e.kind === "level") {
        // confetti over the whole view
        const cam = camera.current;
        for (let k = 0; k < 90; k++)
          bits.push({ x: cam.x + Math.random() * (view.cssW / zoom), y: cam.y - 4 - Math.random() * 30, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 40, g: 30, life: 2.4 + Math.random(), age: 0, color: colors[k % colors.length], size: 2 });
      } else {
        const n = e.kind === "miss" ? 6 : e.kind === "water" ? 18 : 26;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const v = 25 + Math.random() * 45;
          bits.push(
            e.kind === "water"
              ? { x: x + (Math.random() - 0.5) * 24, y: y - 18 - Math.random() * 8, vx: 0, vy: 40 + Math.random() * 30, g: 120, life: 0.45, age: 0, color: colors[k % colors.length], size: 1 }
              : { x, y, vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v - 60, g: 170, life: 0.7 + Math.random() * 0.5, age: 0, color: colors[k % colors.length], size: Math.random() > 0.5 ? 2 : 1 },
          );
        }
      }
      if (e.kind === "deliver")
        for (let k = 0; k < 3; k++) floats.push({ x: x + (k - 1) * 7, y: y - 14 - k * 3, age: -k * 0.15, lines: [{ text: "", color: "#ffffff", icon: art.icons.heart }] });
      const lines: Float["lines"] = [];
      if (e.amount) lines.push({ text: `+${e.amount}`, color: e.icon === "coin" ? "#ffd23f" : "#ffffff", icon: iconFor(e.icon) });
      if (e.xp) lines.push({ text: `+${e.xp} XP`, color: "#d7c8ff" });
      if (lines.length) floats.push({ x, y: y - 6, age: 0, lines });
    });

    /** the coins and enhance stones counted since the last payment, paid now */
    const payCoins = () => {
      const FI = fightIn.current;
      if (FI.coin > 0 && FI.coinDrop) live.current.onHunt?.({ kind: "pick", drop: { ...FI.coinDrop, n: FI.coin } });
      if (FI.stone > 0 && FI.stoneDrop) live.current.onHunt?.({ kind: "pick", drop: { ...FI.stoneDrop, n: FI.stone } });
      FI.coin = 0;
      FI.coinDrop = null;
      FI.coinFloat = null;
      FI.stone = 0;
      FI.stoneDrop = null;
      FI.stoneFloat = null;
    };
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if ((fightIn.current.coin > 0 || fightIn.current.stone > 0) && t - fightIn.current.coinAt > 450) payCoins();
      const { farm: f, now: clock, hint } = live.current;
      if (f.look !== lookNow) {
        lookNow = f.look;
        farmer = framesFor(f.look);
      }
      const scene = sceneRef.current;
      const inBarn = scene === "barn";
      const inCasino = scene === "casino";
      const indoors = isIndoors(scene);
      const inRegion = isRegion(scene);
      const size = roomOf(scene) ?? (inRegion ? placeSize(scene) : { w: WORLD_W, h: WORLD_H });
      const zoom = zoomFor(fitOf(scene), view, insets.current.top + insets.current.bottom, stepNow(), fullRef.current);
      const viewW = view.cssW / zoom;
      const viewH = view.cssH / zoom;
      const p = player.current;

      // ---- customers: one walks in for each new order, waits on the path, and walks off once it is done
      const walkers = crowd.current;
      f.slots.forEach((s, slot) => {
        if (!s.order || walkers.has(s.order.id)) return;
        // the customers already waiting when the page opens are standing in their places
        const at = seeded ? NPC_ENTRY[slot] : NPC_SPOTS[slot];
        walkers.set(s.order.id, { slot, x: at.x, y: at.y, look: lookFor(s.order.template), who: customerOf(s.order.template, [...walkers.values()].map((w) => w.who)), leaving: false, facing: "down", walk: 0, moving: false });
      });
      seeded = true;
      for (const [id, c] of walkers) {
        if (!c.leaving && f.slots[c.slot]?.order?.id !== id) c.leaving = true;
        const to = c.leaving ? NPC_ENTRY[c.slot] : NPC_SPOTS[c.slot];
        const wx = to.x - c.x;
        const wy = to.y - c.y;
        const d = Math.hypot(wx, wy);
        c.moving = d > 0.5;
        if (c.moving) {
          const step = Math.min(NPC_SPEED * dt, d);
          c.x += (wx / d) * step;
          c.y += (wy / d) * step;
          c.walk += dt;
          c.facing = Math.abs(wx) > Math.abs(wy) ? (wx > 0 ? "right" : "left") : wy > 0 ? "down" : "up";
        } else if (c.leaving) walkers.delete(id);
        // waiting: turn to the farmer when they come close
        else c.facing = !indoors && Math.hypot(p.x - c.x, p.y - c.y) < 40 ? (p.x < c.x ? "left" : "right") : "down";
      }
      // ---- villagers: each plans their next piece of work, walks to it, does it, and goes home when there is none
      const built = builtHouses(f);
      const walls = solids(built, f.track, f.casino);
      const hooks = live.current.village;
      const people = town.current;
      for (const i of built) {
        let v = people.get(i);
        if (!v) {
          const d = houseDoor(i);
          v = { x: d.x, y: d.y, facing: "down", walk: 0, moving: false, way: [], task: null, until: 0, next: t + 600 + (i % 3) * 500 };
          people.set(i, v);
        }
        if (!v.task && !v.way.length && t >= v.next && hooks) {
          const taken = new Set<string>(live.current.asks.map((k) => `plot:${k}`));
          for (const [k, o] of people) if (k !== i && o.task) taken.add(workKey(o.task));
          const w = hooks.plan(i, taken, { x: v.x, y: v.y });
          if (w) {
            const way = findPath(v, workSpot(w, live.current.farm.pens), walls);
            if (way) {
              v.task = w;
              v.way = way;
            } else v.next = t + 3000;
          } else {
            const d = houseDoor(i);
            if (Math.hypot(d.x - v.x, d.y - v.y) > 2) v.way = findPath(v, d, walls) ?? [d];
            v.next = t + 1500;
          }
        }
        if (v.way.length) {
          const to = v.way[0];
          const wx = to.x - v.x;
          const wy = to.y - v.y;
          const d = Math.hypot(wx, wy);
          const step = VILLAGER_SPEED * dt;
          if (d <= step) {
            v.x = to.x;
            v.y = to.y;
            v.way.shift();
          } else {
            v.x += (wx / d) * step;
            v.y += (wy / d) * step;
          }
          if (d > 0.01) v.facing = Math.abs(wx) > Math.abs(wy) ? (wx > 0 ? "right" : "left") : wy > 0 ? "down" : "up";
          v.moving = true;
          v.walk += dt;
        } else {
          v.moving = false;
          if (v.task) {
            v.facing = "up";
            if (!v.until) v.until = t + workMs(v.task, f, clock);
            else if (t >= v.until) {
              hooks?.work(i, v.task);
              v.task = null;
              v.until = 0;
              v.next = t + 250;
            }
          } else v.facing = !indoors && Math.hypot(p.x - v.x, p.y - v.y) < 40 ? (p.x < v.x ? "left" : "right") : "down";
        }
      }
      // at home and free, a villager can be talked to
      const idle = [...people.entries()].filter(([i, v]) => isBuilt(f, i) && !v.task && !v.way.length).map(([i, v]) => villagerObject(i, v.x, v.y));
      const objects = inBarn
        ? roomObjs
        : inCasino
          ? casinoObjs
          : inRegion
            ? [...findObjects(f, scene, dayOf(clock)), ...exitObjects(scene), ...campObjects(scene)]
            : [...worldObjects(f, clock), ...[...walkers.values()].filter((c) => !c.leaving && !c.moving).map((c) => npcObject(c.slot, c.x, c.y)), ...idle, ...exitObjects("farm")];
      objectsRef.current = objects;

      // ---- move: keys first, else towards a tapped goal
      let dx = 0;
      let dy = 0;
      for (const k of keys.current) {
        const v = KEYS[k];
        if (v) {
          dx += v[0];
          dy += v[1];
        }
      }
      // the stick, when pushed past its dead middle: the way it points, and as fast as it is pushed
      let pace = 1;
      const st = stick.current;
      const push = st ? Math.hypot(st.x, st.y) : 0;
      if (st && push > STICK_DEAD) {
        dx = st.x;
        dy = st.y;
        pace = Math.min(1, 0.35 + push * 0.75);
      }
      if (dx || dy) goal.current = null;
      else if (goal.current) {
        const g = goal.current;
        while (g.way.length > 1 && Math.hypot(g.way[0].x - p.x, g.way[0].y - p.y) < 1) g.way.shift();
        const next = g.way[0];
        const arrived = g.way.length === 1 && Math.hypot(next.x - p.x, next.y - p.y) < 1;
        const reached = g.obj ? same(nearest(objects, p.x, p.y), g.obj) : arrived;
        if (arrived && !reached) goal.current = null; // at the end of the way, and still out of reach
        else if (reached) {
          goal.current = null;
          if (g.obj) live.current.use({ kind: g.obj.kind, i: g.obj.i });
          // walking into or out of the barn: start the next frame in the new scene
          if (sceneRef.current !== scene) {
            raf = requestAnimationFrame(frame);
            return;
          }
        } else {
          dx = next.x - p.x;
          dy = next.y - p.y;
        }
      }
      // fishing: held still with a fish on, else walking off reels in
      const trip = indoors || inRegion ? null : live.current.fishing;
      if (trip) {
        if (trip.phase === "hooked" || trip.phase === "reel") {
          dx = 0;
          dy = 0;
          goal.current = null;
        } else if ((dx || dy) && stopped !== trip.id) {
          stopped = trip.id;
          live.current.onFishStop?.();
        }
      }
      // knocked out in a fight: still until brought round
      if (inRegion && huntRef.current.downAt >= 0) {
        dx = 0;
        dy = 0;
        goal.current = null;
      }
      // a flying mount flies over the walls; landing (or getting off) where nobody can stand puts the farmer down
      // on the nearest open ground
      const flying = !indoors && !trip && flyingNow(f);
      /** what the feet bump into out here: the farm's walls, or the land's */
      const here = inRegion ? regionWalls(scene) : walls;
      if (p.flew && !flying && !indoors) {
        const down = freeSpot(p.x, p.y, here, size);
        p.x = down.x;
        p.y = down.y;
        goal.current = null;
      }
      p.flew = flying;
      const len = Math.hypot(dx, dy);
      p.moving = len > 0;
      if (len > 0) {
        // keys walk at full speed (diagonals too); a goal is never overshot
        // on a mount, faster (not indoors, nor while fishing)
        const mount = !indoors && !trip ? ridingNow(f) : null;
        const fast = mount?.speed ?? 1;
        const dist = goal.current ? Math.min(SPEED * fast * dt, len) : SPEED * fast * dt * pace;
        const sx = (dx / len) * dist;
        const sy = (dy / len) * dist;
        const moved = moveFeet(p.x, p.y, sx, sy, inBarn ? roomWallList : inCasino ? casinoWallList : flying ? [] : here, size);
        if (goal.current) {
          // walking into a wall for a while gives up the goal
          goal.current.stuck = moved.x === p.x && moved.y === p.y ? goal.current.stuck + dt : 0;
          if (goal.current.stuck > 0.4) goal.current = null;
        }
        p.x = moved.x;
        p.y = moved.y;
        p.walk += dt;
        p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
        if (Math.abs(dx) > 0.01) p.side = dx > 0 ? "right" : "left";
        // a mount's stride: quicker for a quicker mount
        if (mount) p.stride += dt * Math.PI * 2 * (0.9 + fast * 0.9);
        // a unicorn leaves sparkles behind it
        if (mount?.id === "unicorn" && Math.random() < dt * 30)
          bits.push({ x: p.x - (dx / len) * 12 + (Math.random() - 0.5) * 8, y: p.y - 6 - Math.random() * 10, vx: (-dx / len) * 8, vy: -4, g: 2, life: 0.6, age: 0, color: ["#ff8fe0", "#ffd23f", "#8fd3ff", "#ffffff"][Math.floor(Math.random() * 4)], size: 1 });
        // a dragon breathes little sparks, a pegasus leaves a glint
        if (mount?.id === "dragon" && Math.random() < dt * 14)
          bits.push({ x: p.x + (dx / len) * 14, y: p.y - (mount.fly ?? 0) - 14, vx: (dx / len) * 22 + (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 4, g: -1, life: 0.45, age: 0, color: ["#ffb02e", "#ff6a2a", "#ffe27a"][Math.floor(Math.random() * 3)], size: 1 });
        if (mount?.id === "pegasus" && Math.random() < dt * 12)
          bits.push({ x: p.x - (dx / len) * 12 + (Math.random() - 0.5) * 10, y: p.y - (mount.fly ?? 0) - 6 - Math.random() * 8, vx: (-dx / len) * 6, vy: 2, g: 4, life: 0.7, age: 0, color: "#ffffff", size: 1 });
        // little puffs of dust behind the feet (none on the wing)
        if ((dust -= dt) <= 0 && !indoors && !flying) {
          dust = mount ? 0.12 : 0.22;
          bits.push({ x: p.x - (dx / len) * 4 + (Math.random() - 0.5) * 4, y: p.y - 1, vx: (-dx / len) * 6, vy: -6 - Math.random() * 4, g: 10, life: 0.45, age: 0, color: "#efe2c4", size: 2 });
        }
        // walking off the map's edge where a way out is: on into the next place
        const out = !indoors ? exitAt(scene as Place, p.x, p.y) : null;
        if (out) {
          live.current.use({ kind: "exit", i: PLACES.findIndex((q) => q.id === out.to) });
          raf = requestAnimationFrame(frame);
          return;
        }
        // stepping onto the barn's door mat walks out
        if (dy > 0 && ((inBarn && atRoomDoor(p.x, p.y)) || (inCasino && atCasinoDoor(p.x, p.y)))) {
          live.current.use({ kind: "door", i: 0 });
          raf = requestAnimationFrame(frame);
          return;
        }
      }

      if (trip && !p.moving && stopped !== trip.id) {
        p.x = FISH_SPOT.x;
        p.y = FISH_SPOT.y;
        p.facing = "down";
        if (trip.phase === "show" && p.hop < trip.since) p.hop = trip.since;
      }

      // ---- the walking pet roams round the farmer by itself: it picks a spot near them, trots there, sits a
      // while, and goes off again; left behind, it runs after them along their steps (round the walls they went round)
      const own = indoors || inRegion ? null : petOut(f);
      const pet = petRef.current;
      const show = live.current.petShow;
      const showing = !!show && t - show.at < TRICK_MS;
      if (own) {
        const far = Math.hypot(pet.x - p.x, pet.y - p.y);
        if (pet.kind !== own.kind || far > 140) {
          pet.kind = own.kind;
          pet.x = p.x + (p.facing === "left" ? HEEL : -HEEL);
          pet.y = p.y + 1;
          pet.trail = [];
          pet.goal = null;
          pet.catching = false;
        }
        const end = pet.trail[pet.trail.length - 1];
        if (!end || Math.hypot(end.x - p.x, end.y - p.y) > 3) pet.trail.push({ x: p.x, y: p.y });
        if (pet.trail.length > 80) pet.trail.shift();
        const was = pet.x;
        pet.moving = false;
        if (far > LEASH) pet.catching = true;
        else if (far < LEASH / 2) pet.catching = false;
        if (showing) {
          pet.goal = null;
          pet.until = t + 900;
          pet.trail = [];
        } else if (pet.catching) {
          // running to catch up, along the farmer's steps
          pet.goal = null;
          let budget = SPEED * 1.3 * dt;
          while (budget > 0 && pet.trail.length) {
            const to = pet.trail[0];
            const d = Math.hypot(to.x - pet.x, to.y - pet.y);
            if (d <= budget) {
              pet.x = to.x;
              pet.y = to.y;
              budget -= d;
              pet.trail.shift();
            } else {
              pet.x += ((to.x - pet.x) / d) * budget;
              pet.y += ((to.y - pet.y) / d) * budget;
              budget = 0;
            }
            pet.moving = true;
          }
          pet.until = t + 300;
        } else {
          // near: its own wanders, the farmer's steps no longer needed
          pet.trail = [];
          if (pet.goal && Math.hypot(pet.goal.x - p.x, pet.goal.y - p.y) > LEASH) pet.goal = null;
          if (!pet.goal && t >= pet.until) {
            for (let k = 0; k < 6 && !pet.goal; k++) {
              const a = Math.random() * Math.PI * 2;
              const r = 12 + Math.random() * (LEASH - 20);
              const g = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.7 };
              if (g.x < 4 || g.y < 4 || g.x > WORLD_W - 4 || g.y > WORLD_H - 4) continue;
              if (walls.some((w) => g.x >= w.x - 3 && g.x < w.x + w.w + 3 && g.y >= w.y - 2 && g.y < w.y + w.h + 2)) continue;
              pet.goal = g;
            }
            if (!pet.goal) pet.until = t + 500;
          }
          if (pet.goal) {
            const dx = pet.goal.x - pet.x;
            const dy = pet.goal.y - pet.y;
            const d = Math.hypot(dx, dy);
            const step = Math.min(d, PET_TROT * dt);
            if (d < 0.6) {
              // there: a sit, then off again
              pet.goal = null;
              pet.until = t + 1200 + Math.random() * 2600;
            } else {
              const moved = moveFeet(pet.x, pet.y, (dx / d) * step, (dy / d) * step, walls, size);
              if (moved.x === pet.x && moved.y === pet.y) {
                pet.goal = null;
                pet.until = t + 400;
              } else {
                pet.x = moved.x;
                pet.y = moved.y;
                pet.moving = true;
              }
            }
          }
        }
        if (pet.moving) {
          pet.walk += dt * (pet.catching ? 1.3 : 0.8);
          if (Math.abs(pet.x - was) > 0.05) pet.left = pet.x < was;
        } else if (showing && Math.abs(p.x - pet.x) > 2) pet.left = p.x < pet.x;
      } else pet.kind = "";

      // ---- camera follows the farmer, kept inside the map and clear of the display above and the bar below
      const s = zoom * dpr;
      /** a world position put on a whole device pixel */
      const snap = (v: number) => Math.round(v * s) / s;
      const topW = insets.current.top / zoom;
      const botW = insets.current.bottom / zoom;
      const cam = camera.current;
      const axis = (want: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(Math.max(lo, want), hi));
      // and, outdoors, clear of the zoom buttons on the right: the wild land beyond the map's edge shows under them
      const rightW = indoors ? 0 : 56 / zoom;
      const wantX = axis(p.x - viewW / 2, 0, size.w - viewW + rightW);
      const wantY = axis(p.y - 10 - topW - (viewH - topW - botW) / 2, -topW, size.h - viewH + botW);
      // the camera is held to the farmer (as pixel-art games do: any lag makes the farmer judder against the
      // ground), and everything moving lands on whole device pixels
      cam.x = snap(wantX);
      cam.y = snap(wantY);
      const blink = Math.floor(t / 500) % 2 === 0;
      const sinceFade = t - fade.current;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = inBarn ? "#3b2a20" : inCasino ? "#2a1214" : "#86cf62";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const world = () => ctx.setTransform(s, 0, 0, s, Math.round(-cam.x * s), Math.round(-cam.y * s));
      world();
      ctx.imageSmoothingEnabled = false;
      const n = nearest(objects, p.x, p.y);
      const nt = n ? { kind: n.kind, i: n.i } : null;
      if (!same(nt, nearRef.current)) {
        nearRef.current = nt;
        setNear(nt);
        live.current.onNear?.(nt);
      }
      const dark = darkness(new Date(clock));
      const weather = weatherAt(clock);
      // the Winter Festival: snow for rain, lights on the pines, gifts about the farm
      const festive = festivalOn(dayOf(clock));
      /** a light at a point of the scene, in device pixels for drawDarkness */
      const light = (x: number, y: number, r: number) => ({ x: (x - cam.x) * s, y: (y - cam.y) * s, r: r * s });
      /** the drawn sprites, once loaded (the farmer on a mount needs them in every scene) */
      const sheet = sheetArt();
      const hopY = t - p.hop < 220 ? -Math.round(Math.sin(((t - p.hop) / 220) * Math.PI) * 3) : 0;
      const drawFarmer = () => {
        // on a mount: the mount side on, walking or standing, and the farmer sat in its saddle, the legs hidden
        const mount = !indoors && !live.current.fishing ? ridingNow(f) : null;
        // a flying mount: high over its shadow, rising and sinking a little, its wings beating (quicker on the move);
        // the farmer in the saddle seen from the side, from behind riding up, and from the front, behind its head,
        // riding down
        const wings = mount?.fly ? sheet?.flyers[mount.id] : undefined;
        if (mount?.fly && wings) {
          const near = (v: number) => Math.round(v * 2) / 2;
          const way = p.facing === "up" || p.facing === "down" ? p.facing : p.side;
          const { frames, foot } = wings[way];
          const beat = p.moving ? p.stride / (Math.PI * 2) * 0.7 : t / 1000 * 1.4;
          const order = frames.length >= 3 ? [0, 1, 2, 1] : [0, 1];
          const img = frames[order[Math.floor(beat * order.length) % order.length]];
          const m = sizeOf(img);
          const alt = near(mount.fly + Math.sin(t / 450) * 1.5);
          drawShadow(ctx, snap(p.x), snap(p.y) - 1, Math.round(m.w * 0.5));
          const top = snap(p.y) + 1 + hopY - alt - foot * scaleOf(img);
          const mx = snap(p.x) - m.w / 2;
          const rider = farmer[way][0];
          const r = sizeOf(rider);
          const seatX = way === "up" || way === "down" ? snap(p.x) : mx + m.w * (way === "right" ? mount.seat.x : 1 - mount.seat.x);
          const seatY = top + m.h * (way === "down" ? mount.view.front : way === "up" ? mount.view.back : mount.seat.y);
          const keep = way === "up" || way === "down" ? 0.74 : 0.86;
          const sit = () => ctx.drawImage(rider, 0, 0, rider.width, rider.height * keep, seatX - r.w / 2, seatY - r.h * 0.66 + 1, r.w, r.h * keep);
          if (way === "down") sit();
          ctx.drawImage(img, mx, top, m.w, m.h);
          if (way !== "down") sit();
          return;
        }
        const look = mount && sheet?.mounts[mount.id];
        if (mount && look) {
          // riding up or down the map: the mount from behind or from the front, its legs lifted left and right in
          // turn, the body rising a little twice a stride; the farmer from behind sits on its back, and from the front
          // behind its head, over which the farmer's own head shows
          const view = p.facing === "up" || p.facing === "down" ? sheet?.mountViews[mount.id]?.[p.facing] : undefined;
          if (view) {
            const vimg = view.img;
            const vs = scaleOf(vimg);
            const vm = sizeOf(vimg);
            const VW = vimg.width;
            const VH = vimg.height;
            const L = view.legs;
            const near = (v: number) => Math.round(v * 2) / 2;
            const u = p.stride / (Math.PI * 2);
            const rise = (k: number) => (1 - Math.cos((u * 2 - k) * Math.PI * 2)) / 2;
            const lift = near(p.moving ? rise(0) : Math.sin(t / 700) > 0.7 ? 0.5 : 0);
            const vx = snap(p.x) - vm.w / 2;
            const vtop = snap(p.y) + 1 + hopY - vm.h;
            drawShadow(ctx, snap(p.x), snap(p.y) - 1, Math.round(vm.w * 0.9));
            const step = Math.sin(u * Math.PI * 2);
            const mid = Math.floor(VW / 2);
            const body = () => {
              ctx.drawImage(vimg, 0, 0, VW, L, vx, vtop - lift, vm.w, L * vs);
              for (const [x0, x1, up] of [[0, mid, Math.max(0, step) * 2.5], [mid, VW, Math.max(0, -step) * 2.5]]) {
                for (let y = L; y < VH; y++) {
                  const k = (y - L) / Math.max(1, VH - 1 - L);
                  const dy = near(vtop + y * vs - lift * (1 - k) - (p.moving ? up : 0) * k * k);
                  ctx.drawImage(vimg, x0, y, x1 - x0, 1, vx + x0 * vs, dy, (x1 - x0) * vs, y === VH - 1 ? vs : vs + 1);
                }
              }
            };
            const rider = farmer[p.facing][0];
            const r = sizeOf(rider);
            const ride = near(p.moving ? rise(0.12) : lift);
            const seatY = vtop + vm.h * mount.view[p.facing === "down" ? "front" : "back"] - ride;
            const keep = 0.74;
            const sit = () => ctx.drawImage(rider, 0, 0, rider.width, rider.height * keep, snap(p.x) - r.w / 2, seatY - r.h * 0.66 + 1, r.w, r.h * keep);
            if (p.facing === "down") {
              sit();
              body();
            } else {
              body();
              sit();
            }
            return;
          }
          // standing, its own picture, breathing; on the move its legs are drawn again, each of two bones from the hip
          // to the hoof, in a trot: one hind leg and the front one across from it together, the other two half a
          // stride later; a hoof on the ground pushes back under the body and is then lifted, its knee (or hock)
          // folding, and brought forward; the far legs darker; the body rises a little twice a stride
          const img = look[p.side][4];
          const sc = scaleOf(img);
          const W = img.width;
          const H = img.height;
          const m = sizeOf(img);
          const half2 = (v: number) => Math.round(v * 2) / 2;
          const u = p.stride / (Math.PI * 2);
          const bob = (k: number) => (1 - Math.cos((u * 2 - k) * Math.PI * 2)) / 2;
          const lift = half2(p.moving ? bob(0) : Math.sin(t / 700) > 0.7 ? 0.5 : 0);
          const mx = snap(p.x) - m.w / 2;
          const top = snap(p.y) + 1 + hopY - m.h;
          drawShadow(ctx, snap(p.x), snap(p.y) - 1, Math.round(m.w * 0.7));
          const legs = look.legs[p.side];
          if (!p.moving) ctx.drawImage(img, 0, 0, W, H, mx, top - lift, m.w, m.h);
          else {
            const dir = p.side === "right" ? 1 : -1;
            const body = top - lift;
            const hipY = body + legs.top * sc - 1;
            const ground = top + m.h;
            const len = ground - (top + legs.top * sc - 1);
            const bone = len * 0.53;
            const reach = len * 0.34;
            const rise = len * 0.4;
            const lw = Math.max(1, half2(legs.width * sc) - 0.5);
            const thigh = lw + 0.5;
            const stamp = (x0: number, y0: number, x1: number, y1: number, w: number) => {
              const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.5));
              for (let i = 0; i <= steps; i++) {
                const x = x0 + ((x1 - x0) * i) / steps;
                const y = y0 + ((y1 - y0) * i) / steps;
                ctx.fillRect(half2(x - w / 2), half2(y - w / 2), w, w);
              }
            };
            const leg = (at: number, phase: number, front: boolean, colour: string) => {
              const foot = hoofAt(u + phase, reach, rise);
              const footY = ground + foot.y - lw / 2;
              const knee = kneeOf(0, hipY, foot.x, footY, bone, bone, front);
              const hx = mx + at * sc;
              const kx = hx + knee.x * dir;
              const fx = hx + foot.x * dir;
              ctx.fillStyle = legs.outline;
              stamp(hx, hipY, kx, knee.y, thigh + 1);
              stamp(kx, knee.y, fx, footY, lw + 1);
              ctx.fillStyle = colour;
              stamp(hx, hipY, kx, knee.y, thigh);
              stamp(kx, knee.y, fx, footY, lw);
              ctx.fillStyle = legs.hoof;
              ctx.fillRect(half2(fx - lw / 2), half2(footY), lw, half2(lw / 2));
            };
            // the far pair a little apart from the near one, behind it
            leg(legs.hind + 2 * dir, 0.5, false, legs.far);
            leg(legs.front + 2 * dir, 0, true, legs.far);
            leg(legs.hind, 0, false, legs.fill);
            leg(legs.front, 0.5, true, legs.fill);
            ctx.drawImage(img, 0, 0, W, legs.top, mx, body, m.w, legs.top * sc);
            const [k0, k1] = legs.keep;
            if (k1 > k0) ctx.drawImage(img, k0, legs.top, k1 - k0, H - legs.top, mx + k0 * sc, body + legs.top * sc, (k1 - k0) * sc, (H - legs.top) * sc);
          }
          // the farmer astride, a beat behind the mount, the legs down its side to the knee
          const rider = farmer[p.side][0];
          const r = sizeOf(rider);
          const ride = half2(p.moving ? bob(0.12) : lift);
          const seatX = mx + m.w * (p.side === "right" ? mount.seat.x : 1 - mount.seat.x);
          const seatY = top + m.h * mount.seat.y - ride;
          const hip = 0.66;
          const keep = 0.86;
          ctx.drawImage(rider, 0, 0, rider.width, rider.height * keep, seatX - r.w / 2, seatY - r.h * hip + 1, r.w, r.h * keep);
          return;
        }
        const frames = farmer[p.facing];
        const fimg = p.moving ? frames[1 + (Math.floor(p.walk * 9) % 4)] : frames[0];
        const { w, h } = sizeOf(fimg);
        drawShadow(ctx, snap(p.x), snap(p.y) - 1, 12);
        ctx.drawImage(fimg, snap(p.x) - w / 2, snap(p.y) - h + 1 + hopY, w, h);
      };
      const highlight = () => {
        if (!n) return;
        drawFocus(ctx, n.focus ?? n.hit ?? n.rect, t);
      };
      /** the bits and labels of what just happened, over everything */
      const drawFx = () => {
        for (let k = bits.length - 1; k >= 0; k--) {
          const b = bits[k];
          b.age += dt;
          if (b.age >= b.life) {
            bits.splice(k, 1);
            continue;
          }
          b.vy += b.g * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          ctx.globalAlpha = Math.min(1, (b.life - b.age) * 3);
          fillPx(ctx, b.color, Math.round(b.x), Math.round(b.y), b.size, b.size);
        }
        ctx.globalAlpha = 1;
        // the labels, in screen pixels so they read well at any zoom: big, bold, outlined, popping in
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingEnabled = false;
        const px1 = dpr * Math.max(1, zoom / 2.2);
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        for (let k = floats.length - 1; k >= 0; k--) {
          const fl = floats[k];
          fl.age += dt;
          if (fl.age >= 1.6) {
            floats.splice(k, 1);
            continue;
          }
          if (fl.age < 0) continue;
          const rise = (Math.min(1, fl.age / 0.45) * (fl.small ? 10 : 16) + fl.age * 5) * zoom * dpr;
          const pop = fl.age < 0.18 ? 0.6 + (fl.age / 0.18) * 0.6 : fl.age < 0.3 ? 1.2 - ((fl.age - 0.18) / 0.12) * 0.2 : 1;
          ctx.globalAlpha = fl.age > 1.15 ? (1.6 - fl.age) / 0.45 : 1;
          fl.lines.forEach((ln, j) => {
            const size = (fl.small ? 14 : j === 0 ? 24 : 16) * px1 * pop;
            ctx.font = `800 ${size}px ${font}, sans-serif`;
            const tw = ln.text ? ctx.measureText(ln.text).width : 0;
            const iz = ln.icon ? Math.max(2, Math.round((j === 0 ? 2.5 : 2) * px1 * Math.max(1, zoom / 2))) : 0;
            const iw = ln.icon ? ln.icon.width * iz : 0;
            const w = tw + (ln.icon && ln.text ? 4 * px1 : 0) + iw;
            const cx = (fl.x - cam.x) * s;
            const cy = (fl.y - cam.y) * s - rise + j * 22 * px1;
            const left = cx - w / 2;
            if (ln.text) {
              ctx.lineWidth = 5 * px1;
              ctx.strokeStyle = INK;
              ctx.strokeText(ln.text, left, cy);
              ctx.fillStyle = ln.color;
              ctx.fillText(ln.text, left, cy);
            }
            if (ln.icon) ctx.drawImage(ln.icon, Math.round(left + w - iw), Math.round(cy - (ln.icon.height * iz) / 2), ln.icon.width * iz, ln.icon.height * iz);
          });
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      };
      /** the hint's arrow: bouncing over the thing, or at the edge of the view pointing to it */
      const drawHint = () => {
        if (!hint) return;
        const o = objects.find((k) => k.kind === hint.target.kind && k.i === hint.target.i);
        if (!o || same(nt, hint.target)) return;
        const ax = Math.round(o.rect.x + o.rect.w / 2);
        const ay = Math.round(o.rect.y - 4 + Math.sin(t / 180) * 2);
        const lo = { x: cam.x + 8, y: cam.y + topW + 8 };
        const hi = { x: cam.x + viewW - 8, y: cam.y + viewH - botW - 8 };
        if (ax > lo.x && ax < hi.x && ay > lo.y && ay < hi.y) {
          // a fat yellow arrow pointing down at it
          fillPx(ctx, INK, ax - 4, ay - 12, 9, 6);
          fillPx(ctx, INK, ax - 6, ay - 7, 13, 2);
          fillPx(ctx, INK, ax - 5, ay - 5, 11, 2);
          fillPx(ctx, INK, ax - 3, ay - 3, 7, 2);
          fillPx(ctx, INK, ax - 1, ay - 1, 3, 2);
          fillPx(ctx, "#ffd23f", ax - 3, ay - 11, 7, 5);
          fillPx(ctx, "#ffd23f", ax - 5, ay - 6, 11, 1);
          fillPx(ctx, "#ffd23f", ax - 4, ay - 5, 9, 2);
          fillPx(ctx, "#ffd23f", ax - 2, ay - 3, 5, 2);
          fillPx(ctx, "#ffd23f", ax, ay - 1, 1, 1);
          fillPx(ctx, "#fff3b0", ax - 2, ay - 10, 1, 3);
        } else {
          // at the edge of the view, a pointer towards it
          const ex = Math.min(Math.max(ax, lo.x), hi.x);
          const ey = Math.min(Math.max(ay, lo.y), hi.y);
          const ang = Math.atan2(ay - ey, ax - ex);
          const pulse = 1 + (Math.sin(t / 150) + 1) * 0.5;
          ctx.save();
          ctx.translate(Math.round(ex), Math.round(ey));
          ctx.rotate(ang);
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.moveTo(6 + pulse, 0);
          ctx.lineTo(-5, -6);
          ctx.lineTo(-5, 6);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffd23f";
          ctx.beginPath();
          ctx.moveTo(4 + pulse, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      };
      /** a line of half-pixel dots from a to b, sagging in the middle by `sag` */
      const plot = (a: { x: number; y: number }, b: { x: number; y: number }, color: string, sag = 0) => {
        const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2));
        ctx.fillStyle = color;
        for (let k = 0; k <= n; k++) {
          const u = k / n;
          const x = a.x + (b.x - a.x) * u;
          const y = a.y + (b.y - a.y) * u + sag * 4 * u * (1 - u);
          ctx.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 0.5, 0.5);
        }
      };
      /** rings spreading on the water, k from 0 to 1 */
      const ripple = (x: number, y: number, k: number) => {
        const r = 2 + k * 6;
        ctx.globalAlpha = (1 - k) * 0.9;
        fillPx(ctx, "#ffffff", Math.round(x - r - 1), y, 2, 0.5);
        fillPx(ctx, "#ffffff", Math.round(x + r - 1), y, 2, 0.5);
        fillPx(ctx, "#ffffff", Math.round(x - 1), Math.round((y - r * 0.4) * 2) / 2, 2, 0.5);
        fillPx(ctx, "#ffffff", Math.round(x - 1), Math.round((y + r * 0.4) * 2) / 2, 2, 0.5);
        ctx.globalAlpha = 1;
      };
      const splash = (x: number, y: number, n: number) => {
        for (let k = 0; k < n; k++)
          bits.push({ x: x + (Math.random() - 0.5) * 6, y, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 30, g: 170, life: 0.45, age: 0, color: k % 2 ? "#ffffff" : "#8fd3ff", size: 1 });
      };
      /**
       * A trip to the jetty: the fish's shadow coming round to the float, the float bobbing and nibbled and
       * pulled under, the rod swung and bent, the line, and the fish flying up to be held over the head.
       */
      const drawFishing = (tr: FishTrip) => {
        const age = t - tr.since;
        const fx0 = snap(p.x);
        const fy0 = snap(p.y);
        const tall = sizeOf(farmer.down[0]).h;
        const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
        const hand = { x: fx0 + 3, y: fy0 - 8 };
        const rest = { x: fx0 + 10, y: fy0 - 3 };
        const high = { x: fx0 - 1, y: fy0 - tall - 6 };
        const { bob } = tr;
        const thrash = { x: bob.x + Math.round(Math.sin(t / 90) * 3), y: bob.y + Math.round(Math.cos(t / 130)) };
        // in the water: the shadow and the rings
        const shadowAt =
          tr.phase === "wait"
            ? (() => {
                const k = 1 - (tr.biteAt - t) / SHADOW_MS;
                if (k <= 0) return null;
                const e = 1 - (1 - Math.min(1, k)) ** 2;
                const at = lerp(tr.from, bob, e);
                return { x: Math.round(at.x + Math.sin(t / 140) * 0.8), y: Math.round(at.y + 2) };
              })()
            : tr.phase === "bite" || tr.phase === "hooked"
              ? { x: thrash.x, y: thrash.y + 2 }
              : null;
        if (shadowAt) {
          ctx.fillStyle = "rgba(20,45,90,0.33)";
          ctx.fillRect(shadowAt.x - 4, shadowAt.y - 1, 8, 3);
          ctx.fillRect(shadowAt.x - 3, shadowAt.y - 2, 6, 1);
          ctx.fillRect(shadowAt.x - 3, shadowAt.y + 2, 6, 1);
        }
        const nibble = tr.phase === "wait" && (() => {
          const k = 1 - (tr.biteAt - t) / SHADOW_MS;
          return (k > 0.55 && k < 0.62) || (k > 0.8 && k < 0.86);
        })();
        if (tr.phase === "wait") {
          if (splashFor !== tr.id) {
            splashFor = tr.id;
            splash(bob.x, bob.y, 10);
          }
          ripple(bob.x, bob.y + 1, (age % 1400) / 1400);
          if (nibble) ripple(bob.x, bob.y + 1, ((t % 300) / 300) * 0.6);
        }
        if (tr.phase === "bite" || tr.phase === "hooked") {
          ripple(thrash.x, thrash.y + 1, (t % 500) / 500);
          ripple(thrash.x, thrash.y + 1, ((t + 250) % 500) / 500);
          if (Math.random() < dt * (tr.phase === "hooked" ? 10 : 5)) splash(thrash.x, thrash.y, 2);
        }
        if (tr.phase === "reel" && reelFor !== tr.id) {
          reelFor = tr.id;
          splash(bob.x, bob.y, 16);
        }
        // the rod's tip, by what is going on
        const k = age / CAST_MS;
        const tip =
          tr.phase === "cast"
            ? k < 0.4
              ? lerp(rest, high, k / 0.4)
              : lerp(high, rest, Math.min(1, (k - 0.4) / 0.6))
            : tr.phase === "hooked"
              ? { x: rest.x - 1 + Math.round(Math.sin(t / 45)), y: rest.y + 3 }
              : tr.phase === "bite"
                ? { x: rest.x, y: rest.y + 2 }
                : tr.phase === "reel"
                  ? lerp(rest, high, Math.min(1, (age / REEL_MS) * 2))
                  : rest;
        // the float: flying out on the cast, bobbing, dipped when nibbled; gone under once it bites
        const flight = tr.phase === "cast" ? Math.max(0, Math.min(1, (k - 0.4) / 0.6)) : 1;
        const fl = tr.phase === "cast" ? lerp(tip, bob, flight) : bob;
        const floatAt = tr.phase === "cast" ? { x: Math.round(fl.x), y: Math.round(fl.y - Math.sin(flight * Math.PI) * 14) } : { x: bob.x, y: bob.y + (nibble ? 1 : Math.round(Math.sin(t / 320) * 0.6)) };
        const fish = tr.fish && catches[tr.fish.id];
        const fishAt = (() => {
          if (!fish || (tr.phase !== "reel" && tr.phase !== "show")) return null;
          const { width: w, height: h } = fish;
          const end = { x: fx0 - w / 2, y: fy0 - tall - h - 1 };
          if (tr.phase === "show") return { x: Math.round(end.x), y: Math.round(end.y + (Math.floor(t / 400) % 2 ? 0 : -1)) };
          const r = Math.min(1, age / REEL_MS);
          const at = lerp({ x: bob.x - w / 2, y: bob.y - h / 2 }, end, r);
          return { x: Math.round(at.x), y: Math.round(at.y - Math.sin(r * Math.PI) * 18) };
        })();
        // the line, then the rod over it
        const lineCol = "rgba(255,255,255,0.85)";
        if (tr.phase === "cast" || tr.phase === "wait") plot(tip, { x: floatAt.x, y: floatAt.y - 3 }, lineCol, tr.phase === "wait" ? 3 : 0);
        else if (tr.phase === "bite" || tr.phase === "hooked") plot(tip, thrash, lineCol);
        else if (tr.phase === "reel" && fishAt && fish) plot(tip, { x: fishAt.x + fish.width - 2, y: fishAt.y + fish.height / 2 }, lineCol);
        if (tr.phase === "cast" || tr.phase === "wait") {
          fillPx(ctx, INK, floatAt.x - 2, floatAt.y - 4, 4, 5);
          fillPx(ctx, "#e0453a", floatAt.x - 1, floatAt.y - 3, 2, 2);
          fillPx(ctx, "#ffffff", floatAt.x - 1, floatAt.y - 1, 2, 1);
        }
        if (tr.phase !== "show") {
          plot(hand, tip, "#7a4a22");
          plot({ x: hand.x + 0.5, y: hand.y }, lerp(hand, tip, 0.5), "#7a4a22");
          plot(lerp(hand, tip, 0.15), lerp(hand, tip, 0.35), "#c99a5b");
        }
        if (fishAt && fish) {
          ctx.drawImage(fish, fishAt.x, fishAt.y);
          if (tr.phase === "show" && Math.floor(t / 180) % 3 === 0) {
            fillPx(ctx, "#ffffff", fishAt.x - 2, fishAt.y - 1, 1, 1);
            fillPx(ctx, "#fff3a0", fishAt.x + fish.width + 1, fishAt.y + 2, 1, 1);
          }
        }
        // it bit: a bubble with a "!" over the head
        if (tr.phase === "bite") drawBubble(ctx, fx0, fy0 - tall - 1 + Math.round(Math.sin(t / 120) * 1.5), art.icons.bang);
      };
      const fadeOver = () => {
        if (sinceFade >= FADE_MS) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1 - sinceFade / FADE_MS;
        ctx.fillStyle = INK;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
      };

      // ---- inside the casino: the room with its tables drawn in, and the farmer (never behind a table)
      if (inCasino) {
        const room = sheetArt()?.casinoRoom;
        const bj = sheetArt()?.casinoBlackjack;
        if (room) ctx.drawImage(room, 0, 0, CASINO_ROOM.w, CASINO_ROOM.h);
        if (room && bj) ctx.drawImage(bj, BLACKJACK_TABLE.x, BLACKJACK_TABLE.y, BLACKJACK_TABLE.w, BLACKJACK_TABLE.h);
        const cups = sheetArt()?.casinoCups;
        if (room && cups) ctx.drawImage(cups, CUPS_TABLE.x, CUPS_TABLE.y, CUPS_TABLE.w, CUPS_TABLE.h);
        const sicbo = sheetArt()?.casinoSicbo;
        if (room && sicbo) ctx.drawImage(sicbo, SICBO_TABLE.x, SICBO_TABLE.y, SICBO_TABLE.w, SICBO_TABLE.h);
        const flight = sheetArt()?.casinoFlight;
        if (room && flight) ctx.drawImage(flight, FLIGHT_CABINET.x, FLIGHT_CABINET.y, FLIGHT_CABINET.w, FLIGHT_CABINET.h);
        if (!room) {
          ctx.fillStyle = "#7a1d22";
          ctx.fillRect(0, 0, CASINO_ROOM.w, CASINO_ROOM.h);
          ctx.fillStyle = "#4a1a14";
          ctx.fillRect(0, 0, CASINO_ROOM.w, 54);
          ctx.fillStyle = "#1f6b3a";
          for (const tb of CASINO_TABLES) ctx.fillRect(tb.focus.x, tb.focus.y, tb.focus.w, tb.focus.h);
        }
        drawFarmer();
        highlight();
        drawFx();
        fadeOver();
        raf = requestAnimationFrame(frame);
        return;
      }

      if (inBarn) {
        const drawn = stat.land ? sheetArt() : null;
        ctx.drawImage(stat.room, 0, 0, ROOM.w, ROOM.h);
        // the goods: up to three on each shelf, a faint one when there are none, and a tag with the count
        const layers: { y: number; draw: () => void }[] = [];
        // the crates stand on the floor: the farmer walks behind them and in front
        if (drawn) {
          const crate = drawn.land.shelf[1];
          for (const c of CRATES) layers.push({ y: c.y + 10, draw: () => ctx.drawImage(crate.img, c.x, c.y, crate.w, crate.h) });
        }
        // the fruit baskets either side of the door, the fruit in them: drawn, or the back of the basket behind the
        // fruit and its front before it
        for (const b of BASKETS) {
          const basket = drawn?.land.basket[0];
          if (basket) layers.push({ y: b.y + 3, draw: () => ctx.drawImage(basket.img, b.x, b.y - 2, basket.w, basket.h) });
          else {
            layers.push({ y: b.y + 3, draw: () => drawBasket(ctx, b.x, b.y, false) });
            layers.push({ y: b.y + 9, draw: () => drawBasket(ctx, b.x, b.y, true) });
          }
        }
        // the ice box: drawn, standing on its place's front edge, the fish stood in its ice; or in code
        const iceArt = drawn?.ponds.ice;
        const iceAt = iceArt && { ...sizeOf(iceArt), x: Math.round(ICEBOX.x + ICEBOX.w / 2 - sizeOf(iceArt).w / 2), bottom: ICEBOX.y + ICEBOX.h + 2 };
        layers.push({ y: ICEBOX.y, draw: () => (iceArt && iceAt ? ctx.drawImage(iceArt, iceAt.x, iceAt.bottom - iceAt.h, iceAt.w, iceAt.h) : drawIceBox(ctx)) });
        SHELF_ITEMS.forEach((id, i) => {
          const r = shelfRect(i);
          const img = art.crops[id] ?? art.icons[id];
          if (!img) return;
          const count = f.barn[id] ?? 0;
          const wall = i < 6;
          const ice = i >= ICE_FROM;
          const basket = i >= 12 && !ice;
          const base = ice ? (iceAt ? iceAt.bottom - iceAt.h + Math.round(iceAt.h * 0.64) : ICEBOX.y + 15) : basket ? r.y + (drawn ? 17 : 15) : drawn ? goodsBase(i) : wall ? r.y + r.h - 4 : r.y + r.h - 12;
          const cx = r.x + r.w / 2;
          // drawn, the places are closer together: one on a wall shelf (its tag says how many), two in a crate; a
          // basket's place holds one, in among the others
          const most = basket || ice ? 1 : drawn ? (wall ? 1 : 2) : 3;
          layers.push({
            y: ice ? ICEBOX.y + 1 : basket ? r.y + 18 : drawn && !wall ? CRATES[0].y + 10.5 : r.y + r.h,
            draw: () => {
              const n = Math.min(most, count);
              const shown = n <= 1 ? [0] : n === 2 ? [-4, 4] : [-6, 6, 0];
              ctx.globalAlpha = count === 0 ? 0.3 : 1;
              // a fish stands head up in the ice, so the three fit side by side
              if (ice) {
                ctx.save();
                ctx.translate(Math.round(cx - img.height / 2), base);
                ctx.rotate(-Math.PI / 2);
                ctx.drawImage(img, 0, 0);
                ctx.restore();
              } else for (const ox of shown) ctx.drawImage(img, Math.round(cx + ox - img.width / 2), base - img.height + (shown.length === 3 && ox === 0 ? 1 : 0));
              ctx.globalAlpha = 1;
              drawCount(ctx, cx, ice ? ICEBOX.y + ICEBOX.h - 4 : basket ? base + 7 : drawn ? base + (wall ? 7 : 5) : wall ? base + 5 : base + 4, count);
            },
          });
        });
        layers.push({ y: p.y, draw: drawFarmer });
        layers.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
        // the barn at night: lamplight round the farmer and moonlight at the window
        if (dark > 0)
          drawDarkness(
            ctx,
            shade,
            dark * 0.7,
            drawn ? [light(p.x, p.y - 10, 50), light(ROOM.w / 2, 24, 24), light(66, 27, 34), light(141, 27, 34)] : [light(p.x, p.y - 10, 50), light(ROOM.w / 2, 18, 26)],
          );
        world();
        highlight();
        drawFx();
        fadeOver();
        raf = requestAnimationFrame(frame);
        return;
      }

      // ---- out in one of the lands beyond the farm: its ground, what lies about to be found, its trees and
      // things stood up with the farmer among them, its signposts home, and its night
      if (!inRegion) huntRef.current.h = null;
      if (inRegion) {
        const ra = regionArt(scene, sheet);
        // ---- the fight: the land's monsters met on coming in, then moved, fought and drawn each frame
        const HR = huntRef.current;
        const fit = fighterNow();
        const rWalls = regionWalls(scene);
        if (!HR.h || HR.h.region !== scene) {
          HR.h = startHunt(scene, spawnMobs(scene, live.current.bossesDown, rWalls, size), fit);
          HR.downAt = -1;
          HR.queue = [];
          onBattleArt(() => {});
          loadHuntArt();
          for (const st of new Set(HR.h.mobs.map((mb) => STAGE_OF[mb.kind]).filter(Boolean))) loadStageArt(st!);
        }
        const H = HR.h;
        const flyNow = flyingNow(f);
        const evs = HR.queue.splice(0);
        // the blow (or the skill) asked for: off the mount first, if on one; back on once the fight is over
        const FI = fightIn.current;
        const wants = FI.held || FI.tap || FI.skill >= 0;
        const mounted = ridingNow(f);
        if (wants && mounted && HR.downAt < 0) {
          if (t - FI.offAt > 600) {
            FI.offAt = t;
            FI.autoOff = true;
            live.current.onRide?.();
          }
        } else if (!mounted && HR.downAt < 0) {
          if (FI.held || FI.tap) {
            FI.tap = false;
            FI.lastAt = t;
            if (attackReady(H)) evs.push(...attack(H, fit, { x: p.x, y: p.y, flying: flyNow, dir: FACE_DIR[p.facing] }));
          }
          if (FI.skill >= 0) {
            const slot = FI.skill;
            FI.skill = -1;
            FI.lastAt = t;
            evs.push(...fireSkill(H, fit, { x: p.x, y: p.y, flying: flyNow, dir: FACE_DIR[p.facing] }, slot));
          }
        }
        if (FI.autoOff) {
          const fighting = H.mobs.some((mb) => mb.mode === "chase" || mb.mode === "wind" || mb.mode === "dash" || mb.mode === "slam");
          if (mounted && t - FI.offAt > 1500) FI.autoOff = false;
          else if (!mounted && !wants && !fighting && HR.downAt < 0 && t - FI.lastAt > 4000 && t - FI.offAt > 1500) {
            FI.autoOff = false;
            FI.offAt = t;
            live.current.onRide?.();
          }
        }
        // a blow just struck: the farmer turns to it
        if (H.blow && H.blow.at !== FI.lastBlow) {
          FI.lastBlow = H.blow.at;
          if (!p.moving) {
            const a = H.blow.ang;
            const face: Facing = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) * 0.9 ? (Math.cos(a) > 0 ? "right" : "left") : Math.sin(a) > 0 ? "down" : "up";
            p.facing = face;
            if (face === "left" || face === "right") p.side = face;
          }
        }
        if (HR.downAt < 0) evs.push(...stepHunt(H, fit, { x: p.x, y: p.y, flying: flyNow, dir: FACE_DIR[p.facing] }, dt, rWalls, size));
        else if (t - HR.downAt > 2400) {
          // brought round where the road in comes in, the monsters gone home
          revive(H, fit);
          HR.downAt = -1;
          const back = wayInto(scene as Place)?.at ?? { x: size.w / 2, y: size.h / 2 };
          p.x = back.x;
          p.y = back.y;
          goal.current = null;
          fade.current = performance.now();
        }
        // by the hot spring up the peaks: health and mana come back fast, little hearts and bubbles rising
        const warm = HR.downAt < 0 && !flyNow && nearSpring(scene, p.x, p.y);
        if (warm && (H.hp < fit.maxHp || H.mp < fit.maxMp)) {
          H.hp = Math.min(fit.maxHp, H.hp + fit.maxHp * SPRING_HEAL * dt);
          H.mp = Math.min(fit.maxMp, H.mp + fit.maxMp * SPRING_HEAL * dt);
          if (Math.random() < dt * 8) bits.push({ x: p.x + (Math.random() - 0.5) * 14, y: p.y - 6 - Math.random() * 10, vx: (Math.random() - 0.5) * 6, vy: -22 - Math.random() * 10, g: 0, life: 0.9, age: 0, color: Math.random() < 0.6 ? "#ff8a80" : "#8fe3ff", size: 2 });
        }
        if (warm && !FI.warm) floats.push({ x: p.x, y: p.y - 30, age: 0, small: true, lines: [{ text: "♨️ Hot spring · Suối nóng: +HP", color: "#9be7ff" }] });
        FI.warm = warm;
        for (const e of evs) {
          if (e.kind === "skill") FI.casts.push({ x: p.x, y: p.y, at: t, weapon: fit.weapon });
          if (e.kind === "hit" && e.mob) FI.hits.push({ x: e.x, y: e.y + 4, at: t, crit: e.crit, ang: H.blow?.ang ?? 0, melee: !fit.ranged && !!H.blow && H.t - H.blow.at < 0.05 });
          if (e.kind === "hit")
            floats.push({ x: e.x + (Math.random() - 0.5) * 6, y: e.y, age: 0, small: !e.crit, lines: [{ text: e.crit ? `${e.dmg}!` : String(e.dmg), color: !e.mob ? "#ff5a4a" : e.crit ? "#ffd23f" : "#ffffff" }] });
          else if (e.kind === "dodge") floats.push({ x: e.x, y: e.y, age: 0, small: true, lines: [{ text: "Dodge!", color: "#9be7ff" }] });
          else if (e.kind === "dash") {
            // the charge: the farmer carried along it, stopped by what stands in the way
            const moved = moveFeet(p.x, p.y, e.dx, e.dy, rWalls, size);
            p.x = moved.x;
            p.y = moved.y;
            goal.current = null;
          } else if (e.kind === "knock") {
            const moved = moveFeet(p.x, p.y, e.dx, e.dy, flyNow ? [] : rWalls, size);
            p.x = moved.x;
            p.y = moved.y;
          } else if (e.kind === "kill") {
            for (let k = 0; k < (e.mob.boss ? 40 : 12); k++) {
              const a = Math.random() * Math.PI * 2;
              const v = 20 + Math.random() * 40;
              bits.push({ x: e.mob.x, y: e.mob.y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 90, life: 0.5 + Math.random() * 0.4, age: 0, color: ["#ffffff", "#ffe27a", "#c7b8ff"][k % 3], size: e.mob.boss ? 2 : 1 });
            }
            live.current.onHunt?.(e);
          } else if (e.kind === "pick") {
            if (e.drop.kind === "coin") {
              // coins picked up one after another are counted together, shown as one rising sum, and paid in one go
              // a moment after the last (paying each pile on its own redrew the whole game for each: the picture
              // stuttered as they came in)
              FI.coin += e.drop.n;
              FI.coinAt = t;
              FI.coinDrop = e.drop;
              const sum = FI.coinFloat && FI.coinFloat.age < 0.7 ? FI.coinFloat : null;
              if (sum) {
                sum.lines[0].text = `+${FI.coin} 🪙`;
                sum.age = Math.min(sum.age, 0.25);
              } else {
                FI.coinFloat = { x: p.x, y: p.y - 24, age: 0, small: true, lines: [{ text: `+${FI.coin} 🪙`, color: "#ffd23f" }] };
                floats.push(FI.coinFloat);
              }
              if (t - FI.chinkAt > 70) {
                FI.chinkAt = t;
                play("coin");
              }
            }
            for (let k = 0; k < 6; k++) bits.push({ x: p.x + (Math.random() - 0.5) * 8, y: p.y - 10, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 20, g: 60, life: 0.4, age: 0, color: e.drop.kind === "coin" ? ["#ffe27a", "#ffffff", "#ffb02e"][k % 3] : e.drop.kind === "hp" ? "#ff8a80" : "#8fc7ff", size: 1 });
            if (e.drop.kind === "stone") {
              // enhance stones, like coins, are counted together and kept in one go a moment after the last
              FI.stone += e.drop.n;
              FI.coinAt = t;
              FI.stoneDrop = e.drop;
              const sum = FI.stoneFloat && FI.stoneFloat.age < 0.7 ? FI.stoneFloat : null;
              if (sum) {
                sum.lines[0].text = `+${FI.stone} 💎`;
                sum.age = Math.min(sum.age, 0.25);
              } else {
                FI.stoneFloat = { x: p.x, y: p.y - 34, age: 0, small: true, lines: [{ text: `+${FI.stone} 💎`, color: "#8fc7ff" }] };
                floats.push(FI.stoneFloat);
              }
              play("pop");
            }
            if (e.drop.kind === "blessed") floats.push({ x: p.x, y: p.y - 34, age: 0, small: true, lines: [{ text: "+1 ✨ Blessed Stone", color: "#ffd23f" }] });
            if (e.drop.kind === "piece" && e.drop.piece) {
              const pc = e.drop.piece;
              floats.push({ x: p.x, y: p.y - 34, age: 0, small: pc.rarity < 2, lines: [{ text: `${SLOT_INFO[pc.slot].emoji} ${pieceName(pc).en}`, color: RARITY[pc.rarity].glow }] });
              for (let k = 0; k < 6 + pc.rarity * 8; k++) {
                const a = Math.random() * Math.PI * 2;
                const v = 25 + Math.random() * 35;
                bits.push({ x: p.x, y: p.y - 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, g: 70, life: 0.5 + Math.random() * 0.3, age: 0, color: k % 2 ? RARITY[pc.rarity].glow : "#ffffff", size: pc.rarity >= 2 ? 2 : 1 });
              }
            }
            if (e.drop.kind !== "coin" && e.drop.kind !== "stone") live.current.onHunt?.(e);
          }
          else if (e.kind === "down") {
            HR.downAt = t;
            goal.current = null;
            live.current.onHunt?.(e);
          }
        }
        // the bars over the map, written in place
        if (hpBar.current) hpBar.current.style.width = `${(Math.max(0, H.hp) / fit.maxHp) * 100}%`;
        if (hpText.current) hpText.current.textContent = `${Math.ceil(Math.max(0, H.hp))}/${fit.maxHp}`;
        if (mpBar.current) mpBar.current.style.width = `${(H.mp / fit.maxMp) * 100}%`;
        for (let slot = 0; slot < 4; slot++) {
          const btn = skillBtn.current[slot];
          if (!btn) continue;
          const open = skillOpen(fit, slot);
          const ready = skillReady(H, fit, slot);
          const wait = slot === 3 ? 0 : skillWaitOf(H, fit, slot);
          const state = !open ? "locked" : ready ? "ready" : wait > 0 || slot === 3 ? "cool" : "mana";
          if (btn.dataset.state !== state) btn.dataset.state = state;
          const shade = skillWait.current[slot];
          if (shade) shade.style.background = wait > 0 ? `conic-gradient(rgba(10,12,22,0.74) ${wait * 360}deg, transparent 0)` : slot === 3 && open && !ready ? "rgba(10,12,22,0.45)" : "none";
          const secs = skillSecs.current[slot];
          if (secs) {
            const left = wait * (skillById(fit.skills[slot]).cd || 0);
            const text = slot === 3 ? (open && !ready ? `${Math.floor(H.rage)}%` : "") : left > 0.05 ? (left < 1 ? left.toFixed(1) : String(Math.ceil(left))) : "";
            if (secs.textContent !== text) secs.textContent = text;
          }
        }
        if (rageRing.current) rageRing.current.style.background = `conic-gradient(${H.rage >= 100 ? "#ffd23f" : "#ff9a3d"} ${H.rage * 3.6}deg, rgba(20,22,34,0.55) 0)`;
        const boss = H.mobs.find((mb) => mb.boss && mb.mode !== "dead" && mb.mode !== "idle" && mb.mode !== "home");
        if (bossBox.current) bossBox.current.style.visibility = boss ? "visible" : "hidden";
        if (boss && bossBar.current) bossBar.current.style.width = `${(boss.hp / boss.max) * 100}%`;
        if (boss && bossName.current) bossName.current.textContent = `${MONSTERS[boss.kind].en} · Lv ${boss.lv}`;
        // the ground in view (it runs on past the map's edge, its wood and its sea), and the bridge
        drawRegionGround(ctx, scene, ra, { x: cam.x, y: cam.y, w: viewW, h: viewH });
        drawDecks(ctx, scene, sheet);
        const night = dark > NIGHT * 0.6;
        drawRegionLife(ctx, scene, t, { x: cam.x, y: cam.y, w: viewW, h: viewH }, night);
        const m = regionMap(scene);
        const day = dayOf(clock);
        const finds = findsLeft(f, scene, day);
        finds.forEach((x) => {
          const s0 = m.finds[x.spot];
          drawFind(ctx, art.icons[x.item], s0.x, s0.y, t, x.spot);
        });
        const items: { y: number; draw: () => void }[] = [];
        for (const k of ra.props)
          if (k.x > cam.x - 40 && k.x < cam.x + viewW + 40 && k.y > cam.y - 4 && k.y < cam.y + viewH + 70) items.push({ y: k.y, draw: () => putScenic(ctx, k.art, k.x, k.y) });
        for (const e of m.exits) {
          const to = placeOf(e.to);
          items.push({ y: e.sign.y, draw: () => drawSignpost(ctx, { x: e.sign.x, y: e.sign.y, title: `${to.emoji} ${to.en}`, sub: to.vi }, font, sheet?.sign ?? null) });
        }
        const hunterLv = hunterLevel(live.current.hunterXp).lv;
        const inView = (x: number, y: number) => x > cam.x - 40 && x < cam.x + viewW + 40 && y > cam.y - 10 && y < cam.y + viewH + 60;
        // the skills' ground and the warnings, under everyone
        drawHuntGround(ctx, H, t, FI.casts);
        for (const mb of H.mobs) {
          // a slam on its way: the ground it will hit glows red
          if (mb.mode === "slam") {
            ctx.save();
            ctx.globalAlpha = 0.18 + 0.18 * Math.sin(H.t * 20);
            ctx.fillStyle = "#ff3b30";
            ctx.beginPath();
            ctx.ellipse(mb.x, mb.y, 46, 26, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        // what fell: popping out of the monster, then lying, spinning and shining
        drawHuntDrops(ctx, H, t, inView);
        for (const mb of H.mobs) {
          if (mb.mode === "dead" || !inView(mb.x, mb.y)) continue;
          const def = MONSTERS[mb.kind];
          items.push({
            y: mb.y,
            draw: () => {
              const art2 = mobFrames(mb.kind);
              const set = H.t - mb.hitAt < 0.09 ? art2.flash : art2;
              const frames = mb.face > 0 ? set.right : set.left;
              const sp = frames[Math.floor(H.t * (mb.moving ? 6 : 2.5) + mb.seed) % frames.length];
              let x = mb.x;
              let lift = def.act === "weave" ? 8 + Math.round(Math.sin(H.t * 6 + mb.seed) * 2) : def.act === "flyer" ? 16 + Math.round(Math.sin(H.t * 3 + mb.seed) * 3) : 0;
              if (mb.moving && def.act !== "weave" && def.act !== "flyer") lift += def.act === "hop" ? Math.round(Math.abs(Math.sin((H.t + mb.seed) * 7)) * 3) : Math.round(Math.abs(Math.sin((H.t + mb.seed) * 9)));
              if (mb.mode === "wind") x += Math.round(Math.sin(t / 25));
              // on whole pixels of the screen, as the farmer is, so a monster glides as it walks and its shadow and bar keep with it
              drawShadow(ctx, snap(mb.x), snap(mb.y), Math.max(6, Math.round(sp.w * 0.7)));
              ctx.drawImage(sp.img, snap(x - sp.ax), snap(mb.y - lift - sp.ay), sp.w, sp.h);
              // the king crab in its shell: a golden dome over it, shimmering, blows glancing off
              if (H.t < mb.shellUntil) {
                const left = mb.shellUntil - H.t;
                ctx.save();
                ctx.globalAlpha = Math.min(1, left * 3) * (0.75 + 0.25 * Math.sin(t / 70));
                const cy = mb.y - sp.ay * 0.45;
                const g = ctx.createRadialGradient(mb.x, cy, sp.w * 0.2, mb.x, cy, sp.w * 0.62);
                g.addColorStop(0, "rgba(255,220,110,0)");
                g.addColorStop(0.8, "rgba(255,210,80,0.22)");
                g.addColorStop(1, "rgba(255,240,170,0.55)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.ellipse(mb.x, cy, sp.w * 0.62, sp.ay * 0.62, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "rgba(255,236,150,0.9)";
                ctx.lineWidth = 0.8;
                ctx.stroke();
                ctx.restore();
              }
              // its health over it, coloured by how hard it is for this hunter, with its level when it is hurt or close
              const top = snap(mb.y - lift - sp.ay - 4);
              const near2 = Math.hypot(mb.x - p.x, mb.y - p.y) < 90;
              if (mb.hp < mb.max || near2 || mb.boss) {
                const bw = mb.boss ? 30 : 16;
                const bx = snap(mb.x - bw / 2);
                ctx.fillStyle = "#1d1a24";
                ctx.fillRect(bx - 1, Math.round(top) - 1, bw + 2, 4);
                ctx.fillStyle = THREAT_COLOR[threat(mb.lv, hunterLv)];
                ctx.fillRect(bx, Math.round(top), Math.max(1, Math.round((bw * mb.hp) / mb.max)), 2);
                ctx.font = `700 5px ${font}, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "bottom";
                ctx.lineWidth = 2;
                ctx.strokeStyle = "#1d1a24";
                ctx.strokeText(`${mb.boss ? "👑 " : ""}${mb.lv}`, mb.x, Math.round(top) - 1);
                ctx.fillStyle = "#ffffff";
                ctx.fillText(`${mb.boss ? "👑 " : ""}${mb.lv}`, mb.x, Math.round(top) - 1);
              }
            },
          });
        }
        const mountOn = ridingNow(f);
        const blowAge = H.blow ? (H.t - H.blow.at) * 1000 : Infinity;
        const blowMs = BLOW_MS[fit.weapon];
        const blow = H.blow && blowAge < blowMs ? { p: blowAge / blowMs, ang: H.blow.ang } : null;
        const hurt = H.t - H.hurtAt < 0.5 && Math.floor(H.t * 16) % 2 === 0;
        const knocked = HR.downAt >= 0;
        const withWeapon = () => {
          if (knocked) ctx.globalAlpha = 0.45;
          else if (hurt) ctx.globalAlpha = 0.55;
          // a blade's blow leans the farmer into it, a pixel or two
          const lean = blow && !fit.ranged && !mountOn ? Math.sin(blow.p * Math.PI) * 2 : 0;
          const ox = p.x;
          const oy = p.y;
          if (lean) {
            p.x += Math.cos(blow!.ang) * lean;
            p.y += Math.sin(blow!.ang) * lean * 0.6;
          }
          // a weapon struck from +7 lights the ground at the farmer's feet
          if (!mountOn) drawPlusAura(ctx, snap(p.x), snap(p.y) + 1, fit.plus, t);
          const aimNow = blow ? blow.ang : Math.atan2(FACE_DIR[p.facing].y, FACE_DIR[p.facing].x);
          const hand = () =>
            fit.weapon === "bow"
              ? drawBowHeld(ctx, fit.tier, snap(p.x), snap(p.y) + hopY, aimNow, blow ? Math.max(0, 1 - blow.p * 1.6) : 0, p.facing === "up", fit.plus, t)
              : drawHeld(ctx, fit.weapon, fit.tier, snap(p.x), snap(p.y) + hopY, p.facing, t, p.moving, blow, fit.plus);
          if (mountOn) drawFarmer();
          else if (heldBehind(p.facing)) {
            hand();
            drawFarmer();
          } else {
            drawFarmer();
            hand();
          }
          ctx.globalAlpha = 1;
          p.x = ox;
          p.y = oy;
          if (knocked) {
            ctx.font = `700 9px ${font}, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText("💫", p.x, p.y - 26 + Math.sin(t / 120) * 1.5);
          }
        };
        items.push({ y: flyNow ? Infinity : p.y, draw: withWeapon });
        items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
        // the shots, then what falls from the sky, the blasts and the flashes of blows, over everything
        drawHuntShots(ctx, H, fit.weapon, fit.tier, t, inView, bits);
        drawHuntOver(ctx, H, t, FI.hits, bits);
        // a campfire's flicker by the cabin
        for (const k of ra.props)
          if (k.kind === "campfire" && Math.random() < 0.5)
            bits.push({ x: k.x + (Math.random() - 0.5) * 4, y: k.y - 6, vx: (Math.random() - 0.5) * 4, vy: -10 - Math.random() * 6, g: -2, life: 0.5, age: 0, color: ["#ffb02e", "#ff6a2a", "#ffe27a"][Math.floor(Math.random() * 3)], size: 1 });
        ctx.setTransform(s, 0, 0, s, 0, 0);
        // up the peaks it always snows (heavily when it rains below)
        if (festive || scene === "peaks") drawSnow(ctx, viewW, viewH, t, weather === "rainy");
        else if (weather === "rainy") drawRain(ctx, viewW, viewH, t);
        if (weather === "foggy") drawFog(ctx, viewW, viewH, t);
        if (dark > 0 && dark < NIGHT) {
          ctx.fillStyle = `rgba(255,130,60,${0.14 * (1 - Math.abs(dark / NIGHT - 0.5) * 2)})`;
          ctx.fillRect(0, 0, viewW, viewH);
        }
        if (dark > 0)
          drawDarkness(ctx, shade, dark, [
            light(p.x, p.y - 10, 46),
            ...ra.props.filter((k) => k.kind === "campfire").map((k) => light(k.x, k.y - 6, 40)),
            ...ra.props.filter((k) => k.kind === "cabin").map((k) => light(k.x, k.y - 14, 22)),
            // the igloos' doorways lit from within, the ice crystals and the cave's back glowing
            ...ra.props.filter((k) => k.kind === "igloo").map((k) => light(k.x, k.y - 4, 20)),
            ...ra.props.filter((k) => k.kind === "crystal").map((k) => light(k.x, k.y - 10, 14)),
            ...ra.props.filter((k) => k.kind === "cave").map((k) => light(k.x, k.y - 8, 26)),
            ...finds.map((x) => light(m.finds[x.spot].x, m.finds[x.spot].y - 4, 8)),
          ]);
        world();
        highlight();
        drawFx();
        fadeOver();
        raf = requestAnimationFrame(frame);
        return;
      }

      const land = stat.land;
      ctx.drawImage(stat.wilds, -WILD, -WILD, WORLD_W + WILD * 2, WORLD_H + WILD * 2);
      ctx.drawImage(stat.ground, 0, 0, WORLD_W, WORLD_H);
      if (land) ctx.drawImage(land.pond[0].img, POND_AT.x, POND_AT.y, land.pond[0].w, land.pond[0].h);
      else if (stat.lake) ctx.drawImage(stat.lake, LAKE.x - 4, LAKE.y - 4);
      drawLakeLife(ctx, LAKE, t, dark > NIGHT * 0.6);
      if (f.decor.includes("rainbow")) drawRainbow(ctx, FARM_W);
      if (f.decor.includes("pond")) drawPond(ctx, DECOR_SPOTS.pond.x, DECOR_SPOTS.pond.y, t);
      // the land that can be bought next, with its price on a sign
      const forSale = landForSale(f);
      const morePens = pensForSale(f);
      if (land) {
        // still wild: overgrown plots, and the ground staked out for pens, each with its price on a sign
        if (forSale) {
          const wild = land.plot[2];
          for (const r of lots(forSale, PLOT.size, PLOT.size, PLOT.gap)) ctx.drawImage(wild.img, r.x - PLOT_EDGE, r.y - PLOT_EDGE, wild.w, wild.h);
          drawPriceSign(ctx, land, forSale, nextPlotPrice(f)!);
        }
        if (morePens) {
          const lot = land.pen[1];
          for (const r of lots(morePens, PEN.w, PEN.h, PEN.gap)) {
            const at = penAt(lot, r);
            ctx.drawImage(lot.img, at.x, at.y, lot.w, lot.h);
          }
          drawPriceSign(ctx, land, morePens, nextPenPrice(f)!);
        }
      } else {
        if (forSale) drawForSale(ctx, forSale, nextPlotPrice(f)!);
        if (morePens) drawForSale(ctx, morePens, nextPenPrice(f)!);
      }
      // the ground staked out for the next fish ponds, with its price
      const morePonds = pondsForSale(f);
      if (morePonds) {
        const lotArt = stat.land ? sheetArt()?.ponds.lot : undefined;
        for (const r of lots(morePonds, POND.w, POND.h, POND.gap)) {
          if (!lotArt) drawPondLot(ctx, r);
          else {
            const { w, h } = sizeOf(lotArt);
            ctx.drawImage(lotArt, Math.round(r.x + r.w / 2 - w / 2), r.y + r.h + 1 - h, w, h);
          }
        }
        if (land) drawPriceSign(ctx, land, morePonds, nextPondPrice(f)!);
        else drawForSale(ctx, morePonds, nextPondPrice(f)!);
      }
      // the next house lot in each row, staked out with its price
      for (const next of [nextHouse(f, "street"), nextHouse(f, "orchard"), nextHouse(f, "garden")]) {
        if (!next) continue;
        const houseLot = HOUSE_LOTS[next.i];
        const price = next.price;
        if (land) {
          // the drawn lot, its foot on the lot's, with the price on a sign in its middle
          const lot = land.lot[0];
          const top = houseLot.y + houseLot.h + 2 - lot.h;
          const left = Math.round(houseLot.x + houseLot.w / 2 - lot.w / 2);
          ctx.drawImage(lot.img, left, top, lot.w, lot.h);
          drawPriceSign(ctx, land, { x: left, y: top - 2, w: lot.w, h: lot.h }, price);
        } else {
          drawLot(ctx, houseLot);
          drawForSale(ctx, houseLot, price);
        }
      }
      const bob = Math.round(Math.sin(t / 220) * 1.5);

      // ---- plots and what grows in them, swaying a little in the wind
      f.plots.forEach((plot, i) => {
        const r = plotRect(i);
        const stage = plotStage(plot, clock);
        const wet = stage === "growing" && plot.watered;
        if (land) {
          const soil = land.plot[wet ? 1 : 0];
          ctx.drawImage(soil.img, r.x - PLOT_EDGE, r.y - PLOT_EDGE, soil.w, soil.h);
        } else drawPlot(ctx, r, wet);
        if (stage === "empty") return;
        const crop = cropById(plot.crop!)!;
        const grown = growth(plot, clock);
        const drawn = sheet?.plants[crop.id];
        // drawn: seed, sprout, young plant, ripe; in code: two sprouts and the crop
        const img = drawn
          ? drawn[stage === "ready" ? 3 : grown < 0.25 ? 0 : grown < 0.6 ? 1 : 2]
          : stage === "ready"
            ? art.crops[crop.id]
            : grown < 0.5
              ? art.sproutA
              : art.sproutB;
        [
          [0, 0],
          [16, 0],
          [0, 16],
          [16, 16],
        ].forEach(([cx, cy], k) => {
          const sway = Math.sin(t / 900 + i + k * 0.7) > 0.75 ? 1 : 0;
          const { w, h } = sizeOf(img);
          ctx.drawImage(img, Math.round(r.x + cx + 8 - w / 2) + sway, r.y + cy + 15 - h, w, h);
        });
        if (stage === "growing") {
          const g = growth(plot, clock);
          fillPx(ctx, INK, r.x + 2, r.y - 6, r.w - 4, 4);
          fillPx(ctx, "#ffffff", r.x + 3, r.y - 5, r.w - 6, 2);
          fillPx(ctx, plot.watered ? "#3e8fe0" : "#3fae5c", r.x + 3, r.y - 5, Math.round((r.w - 6) * g), 2);
          if (!plot.watered && blink) ctx.drawImage(art.icons.drop, r.x + r.w - 6, r.y - 2);
        } else {
          drawBubble(ctx, r.x + r.w / 2, r.y + 2 + bob, art.icons.bang);
          // a ripe crop sparkles
          if (Math.sin(t / 260 + i * 2) > 0.85) fillPx(ctx, "#ffffff", r.x + 4 + ((i * 7) % 24), r.y + 6 + ((i * 5) % 18), 1, 1);
        }
      });

      // ---- pens and animals, pottering about their pens
      f.pens.forEach((pen, i) => {
        const r = penRect(f.pens, i);
        if (pen.water) {
          const drawnPond = land ? sheet?.ponds : undefined;
          if (!drawnPond) drawFishPond(ctx, r, t, i);
          else {
            const { w, h } = sizeOf(drawnPond.pond);
            ctx.drawImage(drawnPond.pond, Math.round(r.x + r.w / 2 - w / 2), r.y + r.h + 1 - h, w, h);
          }
          if (!pen.animal) {
            fillPx(ctx, "rgba(255,255,255,0.45)", r.x + r.w / 2 - 1, r.y + 11, 2, 10);
            fillPx(ctx, "rgba(255,255,255,0.45)", r.x + r.w / 2 - 5, r.y + 15, 10, 2);
            return;
          }
          const a = animalById(pen.animal)!;
          const stage = penStage(pen, clock);
          const swim = drawnPond?.fish[a.id];
          const img = art.crops[a.gives];
          if (swim) {
            // the drawn ones: two, to and fro, their tails beating; hungry, they wait at the near edge
            const { w: fw, h: fh } = sizeOf(swim.right[0]);
            const span = Math.max(0, (r.w - 20 - fw) / 2);
            for (let k = 0; k < 2; k++) {
              const phase = t / 1900 + i * 1.7 + k * 3.1;
              const hungry = stage === "hungry";
              const right = hungry ? k === 0 : Math.cos(phase) > 0;
              const frame = (right ? swim.right : swim.left)[Math.floor(t / (hungry ? 420 : 260) + k) % 2];
              const fx = hungry ? Math.round(r.x + r.w / 2 - fw / 2 + (k ? 8 : -8)) : Math.round(r.x + r.w / 2 - fw / 2 + Math.sin(phase) * span);
              const fy = hungry ? r.y + r.h - 10 - fh : Math.round(r.y + 6 + k * 8 + Math.sin(phase * 2.3));
              ctx.globalAlpha = 0.92;
              ctx.drawImage(frame, fx, fy, fw, fh);
              ctx.globalAlpha = 1;
            }
          } else if (img) {
            // two of them, swimming to and fro; hungry, they crowd the near edge with their mouths up
            const span = Math.max(0, (r.w - 16 - img.width) / 2);
            for (let k = 0; k < 2; k++) {
              const phase = t / 1700 + i * 1.7 + k * 3.1;
              const hungry = stage === "hungry";
              const fx = hungry ? r.x + 8 + k * 14 + Math.round(Math.sin(t / 300 + k) * 1) : Math.round(r.x + r.w / 2 - img.width / 2 + Math.sin(phase) * span);
              const fy = hungry ? r.y + r.h - 13 - img.height + 4 : Math.round(r.y + 10 + k * 7 + Math.sin(phase * 2.3));
              const right = hungry ? k === 0 : Math.cos(phase) > 0;
              ctx.globalAlpha = 0.9;
              if (right) ctx.drawImage(img, fx, fy);
              else {
                ctx.save();
                ctx.translate(fx + img.width, fy);
                ctx.scale(-1, 1);
                ctx.drawImage(img, 0, 0);
                ctx.restore();
              }
              ctx.globalAlpha = 1;
            }
          }
          if (stage === "hungry") drawBubble(ctx, Math.round(r.x + r.w / 2), Math.round(r.y + 4 + bob), art.crops[a.eats] ?? art.icons[a.eats]);
          if (stage === "ready") drawBubble(ctx, Math.round(r.x + r.w / 2), Math.round(r.y + 4 + bob), art.crops[a.gives]);
          if (stage === "producing") {
            const left = (pen.readyAt! - clock) / (a.produceMinutes * 60_000);
            fillPx(ctx, INK, r.x + 6, r.y - 2, r.w - 12, 4);
            fillPx(ctx, "#ffffff", r.x + 7, r.y - 1, r.w - 14, 2);
            fillPx(ctx, "#3e8fe0", r.x + 7, r.y - 1, Math.round((r.w - 14) * (1 - left)), 2);
          }
          return;
        }
        if (land) {
          const fence = land.pen[0];
          const at = penAt(fence, r);
          ctx.drawImage(fence.img, at.x, at.y, fence.w, fence.h);
        } else drawPen(ctx, r);
        if (!pen.animal) {
          fillPx(ctx, "rgba(31,27,46,0.25)", r.x + r.w / 2 - 1, r.y + 10, 2, 12);
          fillPx(ctx, "rgba(31,27,46,0.25)", r.x + r.w / 2 - 6, r.y + 15, 12, 2);
          roam.delete(i);
          return;
        }
        const a = animalById(pen.animal)!;
        const stage = penStage(pen, clock);
        const drawn = sheet?.animals[a.id];
        const pair = drawn ? { right: drawn.right[0], left: drawn.left[0] } : art.animals[a.id];
        const room = r.w - 10 - sizeOf(pair.right).w;
        let m = roam.get(i);
        if (!m) {
          m = { x: room / 2, to: room / 2, wait: 1, facing: "right" };
          roam.set(i, m);
        }
        // a hungry animal waits at the fence; the others wander
        if (stage === "hungry") m.to = 0;
        if (Math.abs(m.to - m.x) > 0.5) {
          const step = Math.sign(m.to - m.x) * Math.min(Math.abs(m.to - m.x), (a.id === "bee" ? 18 : 9) * dt);
          m.x += step;
          m.facing = step > 0 ? "right" : "left";
        } else if ((m.wait -= dt) <= 0) {
          m.to = Math.random() * room;
          m.wait = 1 + Math.random() * 2.5;
        }
        const walking = Math.abs(m.to - m.x) > 0.5;
        const pecking = !walking && a.id === "chicken" && Math.floor(t / 280 + i) % 3 === 0;
        // the drawn animals: a bee beats its wings; the others step as they walk, and stop now and then for
        // their own thing (a chicken pecks, a sheep chews, a cow grazes)
        const frame = !drawn
          ? 0
          : a.id === "bee"
            ? Math.floor(t / 90 + i) % 3
            : walking
              ? Math.floor(t / 160) % 2
              : pecking || (a.id !== "chicken" && Math.floor(t / 1600 + i * 0.7) % 3 === 0)
                ? 2
                : 0;
        const img = drawn ? drawn[m.facing][frame] : pair[m.facing];
        const peck = !drawn && pecking ? 1 : 0;
        const fly = a.id === "bee" ? Math.round(Math.sin(t / 160 + i) * 2) - 4 : 0;
        const stepY = !drawn && walking && Math.floor(t / 150) % 2 ? -1 : 0;
        const { w: iw, h: ih } = sizeOf(img);
        const ix = snap(r.x + 5 + m.x);
        const floor = r.y + r.h - (land ? 7 : 4);
        const iy = floor - ih + peck + fly + stepY;
        if (a.id !== "bee") drawShadow(ctx, ix + iw / 2, floor, iw - 2);
        ctx.drawImage(img, ix, iy, iw, ih);
        if (stage === "hungry") drawBubble(ctx, Math.round(ix + iw / 2), Math.round(iy + bob), art.crops[a.eats]);
        if (stage === "ready") drawBubble(ctx, Math.round(ix + iw / 2), Math.round(iy + bob), art.icons[a.gives]);
        if (stage === "producing") {
          const left = (pen.readyAt! - clock) / (a.produceMinutes * 60_000);
          fillPx(ctx, INK, r.x + 6, r.y + 3, r.w - 12, 4);
          fillPx(ctx, "#ffffff", r.x + 7, r.y + 4, r.w - 14, 2);
          fillPx(ctx, "#f28a2e", r.x + 7, r.y + 4, Math.round((r.w - 14) * (1 - left)), 2);
        }
      });

      // ---- buildings, scenery, decorations and people, back to front
      const notes = f.slots.filter((x) => x.order).length;
      const homeAt = sheet && placeOn(sheet.home, HOME, BUILDING.home.dy);
      const barnAt = sheet && placeOn(sheet.barn, BARN, BUILDING.barn.dy, BUILDING.barn.doorX);
      const items: { y: number; draw: () => void }[] = [
        { y: HOME.y + HOME.h, draw: () => (sheet && homeAt ? ctx.drawImage(sheet.home, homeAt.x, homeAt.y, homeAt.w, homeAt.h) : drawHome(ctx, HOME)) },
        { y: BARN.y + BARN.h, draw: () => (sheet && barnAt ? ctx.drawImage(sheet.barn, barnAt.x, barnAt.y, barnAt.w, barnAt.h) : drawBarn(ctx, BARN)) },
        {
          y: SHOP.y + SHOP.h,
          draw: () => {
            if (!sheet) return drawShop(ctx, SHOP);
            const at = placeOn(sheet.shop, SHOP, BUILDING.shop.dy);
            ctx.drawImage(sheet.shop, at.x, at.y, at.w, at.h);
          },
        },
        {
          y: BOARD.y + BOARD.h,
          draw: () => {
            if (!sheet) return drawBoard(ctx, BOARD, notes);
            const at = placeOn(sheet.board, BOARD, BUILDING.board.dy);
            ctx.drawImage(sheet.board, at.x, at.y, at.w, at.h);
          },
        },
        { y: MAILBOX.y + MAILBOX.h, draw: () => drawMailbox(ctx, MAILBOX.x, MAILBOX.y + MAILBOX.h, live.current.mail, t) },
      ];
      if (f.track)
        items.push({
          y: TRACK.y + TRACK.h,
          draw: () => {
            if (!sheet) return drawRaceHouse(ctx, TRACK, t);
            const at = placeOn(sheet.raceHouse, TRACK, BUILDING.raceHouse.dy);
            ctx.drawImage(sheet.raceHouse, at.x, at.y, at.w, at.h);
          },
        });
      if (f.casino)
        items.push({
          y: CASINO.y + CASINO.h,
          draw: () => {
            if (!sheet) {
              ctx.fillStyle = "#9a3b2c";
              ctx.fillRect(CASINO.x + 2, CASINO.y + 22, CASINO.w - 4, CASINO.h - 22);
              ctx.fillStyle = "#3b4a63";
              ctx.fillRect(CASINO.x - 2, CASINO.y + 4, CASINO.w + 4, 20);
              return;
            }
            const at = placeOn(sheet.casino, CASINO, BUILDING.casino.dy);
            ctx.drawImage(sheet.casino, at.x, at.y, at.w, at.h);
          },
        });
      // the gate of logs over the road's end, the trail running on under it into the wood
      // the smithy: its tent, rack, anvil and the rest, and its signpost
      if (sheet)
        for (const k of SMITHY_PROPS) {
          const look = propArt(k.kind, sheet);
          if (look) items.push({ y: SMITHY.y + k.dy, draw: () => putScenic(ctx, look, SMITHY.x + k.dx, SMITHY.y + k.dy) });
        }
      items.push({ y: SMITHY_SIGN.y, draw: () => drawSignpost(ctx, { x: SMITHY_SIGN.x, y: SMITHY_SIGN.y, title: "⚔️ Smithy", sub: "Tiệm vũ khí" }, font, sheet?.sign ?? null) });
      items.push({ y: GATE_FOOT.y, draw: () => (land ? putScenic(ctx, { ...land.gate[0], shadow: 0 }, GATE_FOOT.x, GATE_FOOT.y) : drawGateSign(ctx, GATE.x, GATE.y)) });
      // only what is in view (the world is wide): a crown reaches up and out from its foot
      for (const k of stat.scenery)
        if (k.x > cam.x - 30 && k.x < cam.x + viewW + 30 && k.y > cam.y - 4 && k.y < cam.y + viewH + 56)
          items.push({
            y: k.y,
            draw: () => {
              putScenic(ctx, k.art, k.x, k.y);
              if (festive && k.kind === "pine") drawPineLights(ctx, k.x - k.art.ax + k.art.w / 2, k.y, k.art.w, k.art.ay, t, Math.round(k.x));
            },
          });
      for (const id of f.decor) {
        const spot = DECOR_SPOTS[id];
        if (!spot) continue;
        if (id === "windmill") items.push({ y: spot.y + 42, draw: () => drawWindmill(ctx, spot.x, spot.y, t) });
        else if (id === "house") items.push({ y: spot.y + 34, draw: () => drawFarmhouse(ctx, spot.x, spot.y) });
        else if (land && (id === "tree" || id === "scarecrow" || id === "flowers")) {
          // the drawn ones stand where the small ones did: an apple tree, the scarecrow, two clumps of flowers
          const img = art.decor[id];
          const fx = spot.x + img.width / 2;
          const fy = spot.y + img.height;
          if (id === "flowers")
            land.flowers.forEach((fl, k) => items.push({ y: fy + k * 3, draw: () => putScenic(ctx, { ...fl, shadow: 0 }, fx - 5 + k * 11, fy + k * 3) }));
          else {
            const drawn = id === "tree" ? { ...land.apple[0], shadow: 20 } : { ...land.scarecrow[0], shadow: 10 };
            const foot = id === "tree" ? fy + 16 : fy;
            items.push({ y: foot, draw: () => putScenic(ctx, drawn, fx, foot) });
          }
        } else if (art.decor[id]) {
          const img = art.decor[id];
          const wag = id === "dog" && Math.floor(t / 400) % 2 ? 1 : 0;
          items.push({ y: spot.y + img.height, draw: () => ctx.drawImage(img, spot.x, spot.y - wag) });
        }
      }
      // on the wing, over everything
      items.push({ y: !indoors && !live.current.fishing && flyingNow(f) ? Infinity : p.y, draw: drawFarmer });
      // ---- the dev office in the north clearing (a plain house until its picture is in)
      items.push({
        y: OFFICE.y + OFFICE.h,
        draw: () => {
          if (!sheet) {
            ctx.fillStyle = "#b8763e";
            ctx.fillRect(OFFICE.x + 2, OFFICE.y + 22, OFFICE.w - 4, OFFICE.h - 22);
            ctx.fillStyle = "#3b4a63";
            ctx.fillRect(OFFICE.x - 2, OFFICE.y + 4, OFFICE.w + 4, 20);
            return;
          }
          const at = placeOn(sheet.office, OFFICE, BUILDING.office.dy);
          ctx.drawImage(sheet.office, at.x, at.y, at.w, at.h);
        },
      });
      // ---- the pet shop by the road, and the pet at the farmer's heels
      items.push({
        y: PET_SHOP.y + PET_SHOP.h,
        draw: () => {
          if (!sheet) return drawPetShop(ctx, PET_SHOP, t);
          const at = placeOn(sheet.petShop, PET_SHOP, BUILDING.petShop.dy);
          ctx.drawImage(sheet.petShop, at.x, at.y, at.w, at.h);
        },
      });
      if (own) {
        const k = show ? (t - show.at) / TRICK_MS : 1;
        const trick = show && show.move && k < 1 ? { move: show.move, k, hearts: show.hearts } : null;
        items.push({
          y: pet.y,
          draw: () => {
            drawPet(ctx, own.kind, snap(pet.x), snap(pet.y), { left: pet.left, moving: pet.moving, walk: pet.walk, trick }, sheet?.pets ?? null);
            if (show && !show.move && k < 1) drawPuzzled(ctx, Math.round(pet.x), Math.round(pet.y), k);
          },
        });
      }
      // ---- a signpost in front of each building
      for (const s of signposts(f))
        if (s.x > cam.x - 30 && s.x < cam.x + viewW + 30 && s.y > cam.y - 4 && s.y < cam.y + viewH + 20) items.push({ y: s.y, draw: () => drawSignpost(ctx, s, font, sheet?.sign ?? null) });
      // and one at each way out of the farm, to the lands beyond
      for (const e of exitsOf("farm")) {
        const to = placeOf(e.to);
        items.push({ y: e.sign.y, draw: () => drawSignpost(ctx, { x: e.sign.x, y: e.sign.y, title: `${to.emoji} ${to.en}`, sub: to.vi }, font, sheet?.sign ?? null) });
      }
      // ---- the garden: what has come up on the grass, shaking under each chop (the farmer's or the gardener's)
      const choppers = new Set([...people.values()].filter((v) => v.task?.kind === "clear" && v.until && !v.moving).map((v) => (v.task as { spot: number }).spot));
      for (const d of liveDebris(f)) {
        const at = DEBRIS_SPOTS[d.spot];
        if (at.x < cam.x - 30 || at.x > cam.x + viewW + 30 || at.y < cam.y - 4 || at.y > cam.y + viewH + 50) continue;
        const seen = chops.get(d.spot);
        if (!seen || seen.hits !== d.hits) chops.set(d.spot, { hits: d.hits, at: seen ? t : -1e9 });
        const since = t - (chops.get(d.spot)?.at ?? -1e9);
        const chopping = choppers.has(d.spot) && t % CHOP_MS < 160;
        const shake = since < 260 || chopping ? Math.round(Math.sin(t / 22) * 1.5) : 0;
        const look = debrisLook(debrisKind(d, clock), d.spot + 1, land, sheet?.garden ?? null);
        items.push({ y: at.y, draw: () => putScenic(ctx, look, at.x + shake, at.y) });
      }
      // ---- the word weeds: a word got wrong, back to be remembered, swaying a little so the eye finds it
      for (const ww of weedSpots(f, clock)) {
        const at = DEBRIS_SPOTS[ww.spot];
        if (at.x < cam.x - 30 || at.x > cam.x + viewW + 30 || at.y < cam.y - 4 || at.y > cam.y + viewH + 50) continue;
        const kinds = sheet?.garden.words;
        const seed = [...ww.word].reduce((h, c) => h + c.charCodeAt(0), 0);
        const sway = Math.round(Math.sin(t / 420 + ww.spot) * 0.6);
        const look = kinds?.length ? { img: kinds[seed % kinds.length].img, w: kinds[seed % kinds.length].w, h: kinds[seed % kinds.length].h, ax: kinds[seed % kinds.length].ax, ay: kinds[seed % kinds.length].ay, shadow: 0 } : debrisLook("weed", seed, land, null);
        items.push({ y: at.y, draw: () => putScenic(ctx, look, at.x + sway, at.y) });
      }
      // ---- the treasure hunt: the bottle on the shore, and the hole where today's treasure was dug up
      if (bottleWaiting(f, dayOf(clock))) items.push({ y: BOTTLE.y + 2, draw: () => drawBottle(ctx, BOTTLE.x, BOTTLE.y, t) });
      if (f.treasure?.found && f.treasure.day === dayOf(clock)) {
        const dug = TREASURE_PLACES[clueById(f.treasure.clue)?.place ?? ""];
        if (dug) items.push({ y: dug.y, draw: () => drawDugTreasure(ctx, dug.x, dug.y, t) });
      }
      // ---- the festival's gifts, hopping now and then
      for (const g of giftSpots(f, clock)) {
        const at = DEBRIS_SPOTS[g.spot];
        if (at.x < cam.x - 30 || at.x > cam.x + viewW + 30 || at.y < cam.y - 4 || at.y > cam.y + viewH + 40) continue;
        items.push({ y: at.y, draw: () => drawGiftBox(ctx, at.x, at.y, g.k, t) });
      }
      // the garden's logs and stones, stacked by the gardener's shed
      const logs = f.barn.log ?? 0;
      const stones = f.barn.stone ?? 0;
      if (logs || stones) {
        // the drawn heap a size up as it grows (a few, a dozen or so, more), else the one drawn in code
        const total = logs + stones;
        const pile = sheet?.garden.pieces[total <= 6 ? "pile0" : total <= 16 ? "pile1" : "pile2"];
        const foot = WOODPILE.y + WOODPILE.h;
        items.push({ y: foot, draw: () => (pile ? putScenic(ctx, { img: pile.img, w: pile.w, h: pile.h, ax: 0, ay: pile.h, shadow: 0 }, WOODPILE.x, foot) : drawWoodpile(ctx, WOODPILE, logs, stones)) });
      }
      // ---- the orchard: each tree with its fruit ripe in its colours, or green while it grows (none on a row not yet bearing)
      ORCHARD_TREES.forEach((tr, i) => {
        if (tr.x < cam.x - 30 || tr.x > cam.x + viewW + 30 || tr.y < cam.y - 4 || tr.y > cam.y + viewH + 56) return;
        const stage = treeStage(f, i, clock);
        const look = fruitTree(land, stage === "ready" ? fruitOfTree(i).colour : null, i + 1);
        items.push({ y: tr.y, draw: () => putScenic(ctx, look, tr.x, tr.y) });
      });
      // ---- the village: the houses built, and their villagers at home or at work; their lit windows, for the night
      const homeGlass: [number, number, number, number][] = [];
      const homeLamps: [number, number][] = [];
      builtHouses(f).forEach((i) => {
        const r = HOUSE_LOTS[i];
        const who = VILLAGERS[i];
        const job = jobOf(f, i);
        // the drawn cottage in the villager's colour, its foot just below the lot (the step and the grass round it)
        const drawn = land ? (land.cottage[i] ?? tintedCottage(land, who.roof[0])) : null;
        const shed = r === GARDEN_LOT && sheet ? sheet.garden.house : null;
        if (shed) {
          const at = placeOn(shed, r, BUILDING.gardenHouse.dy);
          for (const [x, y, w, h] of BUILDING.gardenHouse.windows) homeGlass.push([at.x + x, at.y + y, w, h]);
          homeLamps.push([at.x + BUILDING.gardenHouse.lantern[0], at.y + BUILDING.gardenHouse.lantern[1]]);
        } else if (drawn) {
          const x0 = Math.round((r.x + r.w / 2 - drawn.ax) * 2) / 2;
          const y0 = Math.round((r.y + r.h + 3 - drawn.ay) * 2) / 2;
          const shape = land?.cottage[i] && i >= BUILDING.cottage.second ? 1 : 0;
          for (const [x, y, w, h] of BUILDING.cottage.windows[shape]) homeGlass.push([x0 + x, y0 + y, w, h]);
        }
        items.push({
          y: r.y + r.h,
          draw: () => {
            // the gardener's own cottage, with his tools and wheelbarrow
            if (shed) {
              const at = placeOn(shed, r, BUILDING.gardenHouse.dy);
              return ctx.drawImage(shed, at.x, at.y, at.w, at.h);
            }
            if (drawn) putScenic(ctx, { ...drawn, shadow: 0 }, r.x + r.w / 2, r.y + r.h + 3);
            else drawCottage(ctx, r, who.roof[0], who.roof[1]);
          },
        });
        const v = people.get(i);
        if (!v) return;
        const key = lookKey(who.look);
        let frames = personFrames(who.id) ?? walkerArt.get(key);
        if (!frames) {
          frames = framesFor(who.look);
          walkerArt.set(key, frames);
        }
        const img = v.moving ? frames[v.facing][1 + (Math.floor(v.walk * 8) % 4)] : frames[v.facing][0];
        const working = !!v.task && !v.moving;
        const hop = working ? -Math.round(Math.abs(Math.sin(t / 130)) * 2) : 0;
        // what the work is about, over their head: the crop, the good, the food, the water
        const w = v.task;
        let icon: HTMLCanvasElement | undefined;
        if (working && w) {
          if (w.kind === "water") icon = art.icons.drop;
          else if (w.kind === "pick") icon = iconFor(fruitOfTree(w.tree).item);
          else if (w.kind === "plant") icon = iconFor(cropById(w.crop)?.item);
          else if (w.kind === "harvest") icon = iconFor(cropById(f.plots[w.plot]?.crop ?? "")?.item);
          else if (w.kind === "buy") icon = coin;
          else if (w.kind === "clear") icon = art.icons.axe;
          else {
            const a = animalById(f.pens[w.pen]?.animal ?? "");
            icon = iconFor(a && (w.kind === "collect" ? a.gives : a.eats));
          }
        }
        // at home and idle: told to stay there, or gone to bed for the night; back at the door, they are inside, and only
        // their sleep shows, over the roof of the house whose door they can still be knocked on at
        const resting = (job === "rest" || !onDuty(f, i, clock)) && !v.task && !v.way.length;
        const door = houseDoor(i);
        if (resting && Math.hypot(v.x - door.x, v.y - door.y) < 3) {
          items.push({ y: r.y + r.h + 1, draw: () => drawBubble(ctx, Math.round(door.x), Math.round(door.y - 44 + bob), art.icons.sleep) });
          return;
        }
        items.push({
          y: v.y,
          draw: () => {
            const { w: iw, h: ih } = sizeOf(img);
            drawShadow(ctx, snap(v.x), snap(v.y) - 1, 12);
            ctx.drawImage(img, snap(v.x) - iw / 2, snap(v.y) - ih + 1 + hop, iw, ih);
            if (icon) drawBubble(ctx, Math.round(v.x), Math.round(v.y - ih - 1 + bob), icon);
            else if (resting) drawBubble(ctx, Math.round(v.x), Math.round(v.y - ih - 1 + bob), art.icons.sleep);
          },
        });
      });
      // a watering word waiting for the learner: a question over the plot
      for (const k of live.current.asks) {
        const r = plotRect(k);
        if (!f.plots[k]) continue;
        items.push({ y: r.y + r.h + 1, draw: () => drawBubble(ctx, Math.round(r.x + r.w / 2), Math.round(r.y + 2 + bob), art.icons.ask) });
      }
      for (const c of walkers.values()) {
        const key = lookKey(c.look);
        let frames = personFrames(c.who) ?? walkerArt.get(key);
        if (!frames) {
          frames = framesFor(c.look);
          walkerArt.set(key, frames);
        }
        const img = c.moving ? frames[c.facing][1 + (Math.floor(c.walk * 8) % 4)] : frames[c.facing][0];
        const order = f.slots[c.slot]?.order;
        items.push({
          y: c.y,
          draw: () => {
            const { w, h } = sizeOf(img);
            drawShadow(ctx, snap(c.x), snap(c.y) - 1, 12);
            ctx.drawImage(img, snap(c.x) - w / 2, snap(c.y) - h + 1, w, h);
            // waiting to talk, or their order is ready in the barn
            if (!c.leaving && !c.moving && order) drawBubble(ctx, Math.round(c.x), Math.round(c.y - h - 1 + bob), canDeliver(f, c.slot) ? art.icons.ready : art.icons.chat);
          },
        });
      }
      // lit windows once the light goes
      if (dark > 0.08)
        items.push({
          y: WORLD_H + 1,
          draw: () => {
            ctx.globalAlpha = Math.min(1, dark / NIGHT);
            const windows =
              homeAt && barnAt
                ? [
                    ...BUILDING.home.windows.map(([x, y, w, h]) => [homeAt.x + x, homeAt.y + y, w, h]),
                    ...BUILDING.barn.windows.map(([x, y, w, h]) => [barnAt.x + x, barnAt.y + y, w, h]),
                  ]
                : [
                    [HOME.x + 11, HOME.y + 37, 3, 5],
                    [HOME.x + 15, HOME.y + 37, 3, 5],
                    [HOME.x + HOME.w - 17, HOME.y + 37, 3, 5],
                    [HOME.x + HOME.w - 13, HOME.y + 37, 3, 5],
                    [BARN.x + BARN.w / 2 - 5, BARN.y + 13, 10, 8],
                  ];
            windows.push(...homeGlass);
            for (const [x, y, w, h] of windows)
              fillPx(ctx, "#ffd76a", x, y, w, h);
            ctx.globalAlpha = 1;
          },
        });
      items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
      if (trip) drawFishing(trip);

      // ---- life in the air: smoke from the chimney, butterflies by day
      for (let k = 0; k < 4; k++) {
        const age = ((t / 1000 + k * 0.9) % 3.6) / 3.6;
        const [cx, cy] = homeAt ? [homeAt.x + BUILDING.home.chimney[0], homeAt.y + BUILDING.home.chimney[1]] : [HOME.x + HOME.w - 16, HOME.y + 1];
        const sx = cx + Math.round(Math.sin(age * 6 + k) * 2 + age * 6);
        const sy = cy - Math.round(age * 22);
        ctx.globalAlpha = (1 - age) * 0.55;
        fillPx(ctx, "#ffffff", sx, sy, 2 + Math.round(age * 3), 2 + Math.round(age * 2));
      }
      ctx.globalAlpha = 1;
      // a dish done in the kitchen: a bubble over the farmhouse
      if (dishesReady(f, live.current.now) > 0) drawDishBubble(ctx, homeAt ? homeAt.x + homeAt.w / 2 : HOME.x + HOME.w / 2, (homeAt ? homeAt.y : HOME.y) + 4, t);
      if (dark < 0.2 && weather !== "rainy" && weather !== "foggy")
        for (let k = 0; k < 5; k++) {
          const bx = Math.round(60 + k * 80 + Math.sin(t / 1700 + k * 2) * 30 + Math.sin(t / 530 + k) * 6);
          const by = Math.round(120 + ((k * 53) % 140) + Math.cos(t / 1300 + k * 3) * 18);
          const up = Math.floor(t / 120 + k) % 2 === 0;
          const col = ["#ffffff", "#ffd23f", "#ff8fb1", "#8fd3ff", "#f28a2e"][k];
          fillPx(ctx, INK, bx, by, 1, 2);
          fillPx(ctx, col, bx - 2, by - (up ? 1 : 0), 2, up ? 2 : 1);
          fillPx(ctx, col, bx + 1, by - (up ? 1 : 0), 2, up ? 2 : 1);
        }

      // ---- the sky: cloud shadows, rain or fog, the evening's glow and the night
      if (weather === "cloudy" || weather === "rainy") drawCloudShadows(ctx, WORLD_W, WORLD_H, t, weather === "rainy" ? 0.12 : 0.08);
      ctx.setTransform(s, 0, 0, s, 0, 0);
      if (festive) drawSnow(ctx, viewW, viewH, t, weather === "rainy");
      else if (weather === "rainy") drawRain(ctx, viewW, viewH, t);
      if (weather === "foggy") drawFog(ctx, viewW, viewH, t);
      if (dark > 0 && dark < NIGHT) {
        ctx.fillStyle = `rgba(255,130,60,${0.14 * (1 - Math.abs(dark / NIGHT - 0.5) * 2)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      if (dark > 0) {
        const lights = [
          light(p.x, p.y - 10, 46),
          // the festival's pines, lit all night
          ...(festive ? stat.scenery.filter((k) => k.kind === "pine").map((k) => light(k.x - k.art.ax + k.art.w / 2, k.y - k.art.ay * 0.5, 16)) : []),
          ...(homeAt && barnAt
            ? [
                ...BUILDING.home.lights.map(([x, y]) => light(homeAt.x + x, homeAt.y + y, 20)),
                ...BUILDING.barn.lights.map(([x, y], k) => light(barnAt.x + x, barnAt.y + y, k ? 16 : 18)),
              ]
            : [light(HOME.x + 15, HOME.y + 40, 20), light(HOME.x + HOME.w - 15, HOME.y + 40, 20), light(BARN.x + BARN.w / 2, BARN.y + 17, 18)]),
          light(SHOP.x + SHOP.w / 2, SHOP.y + 28, 30),
          ...(f.track ? [light(TRACK.x + TRACK.w / 2, TRACK.y + TRACK.h - 8, 26)] : []),
          // the casino's sign and windows stay lit all night
          ...(f.casino
            ? sheet
              ? BUILDING.casino.lights.map(([x, y]) => {
                  const at = placeOn(sheet.casino, CASINO, BUILDING.casino.dy);
                  return light(at.x + x / 2, at.y + y / 2, 18);
                })
              : [light(CASINO.x + CASINO.w / 2, CASINO.y + 30, 22)]
            : []),
          light(PET_SHOP.x + 15, PET_SHOP.y + 46, 18),
          light(PET_SHOP.x + PET_SHOP.w - 14, PET_SHOP.y + 46, 16),
          // the office's windows: its screens are still on at night
          ...(sheet
            ? BUILDING.office.lights.map(([x, y]) => {
                const at = placeOn(sheet.office, OFFICE, BUILDING.office.dy);
                return light(at.x + x / 2, at.y + y / 2, 18);
              })
            : [light(OFFICE.x + OFFICE.w / 2, OFFICE.y + 40, 20)]),
          light(JETTY.x + JETTY.w / 2, JETTY.y + 4, 22),
          ...[...walkers.values()].map((c) => light(c.x, c.y - 10, 22)),
          // the villagers' windows and the gardener's lantern
          ...homeGlass.map(([x, y, w, h]) => light(x + w / 2, y + h / 2, 14)),
          ...homeLamps.map(([x, y]) => light(x, y, 16)),
        ];
        drawDarkness(ctx, shade, dark, lights);
      }
      world();
      // fireflies glow through the dark, round the lake, the wood, the orchard and the clearing
      if (dark > NIGHT * 0.5)
        for (let k = 0; k < 40; k++) {
          const [bx, by] = k < 8 ? [LAKE.x - 26 + k * 22, LAKE.y - 16] : k < 16 ? [FX + FARM_W - 118 + (k - 8) * 14, FY + 110 + (k - 8) * 22] : k < 28 ? [40 + (k - 16) * 19, FY + 160 + ((k * 37) % 170)] : [FX + 120 + (k - 28) * 20, 50 + ((k * 23) % 60)];
          const fx = Math.round(bx + Math.sin(t / 1900 + k * 1.3) * 10);
          const fy = Math.round(by + Math.cos(t / 1500 + k) * 8);
          const glow = (Math.sin(t / 400 + k * 2.1) + 1) / 2;
          ctx.globalAlpha = 0.3 + glow * 0.7;
          fillPx(ctx, "#fff3a0", fx, fy, 1, 1);
          ctx.globalAlpha = glow * 0.35;
          fillPx(ctx, "#fff3a0", fx - 1, fy - 1, 3, 3);
        }
      ctx.globalAlpha = 1;

      // ---- what is in reach, where to go next, where a tap is leading, and what just happened
      // while fishing, the float is the thing to watch
      if (!trip) {
        highlight();
        drawHint();
      }
      const tm = tapMark.current;
      if (tm && t - tm.t < 600 && goal.current) {
        // (a tap can come in after the frame began: its ring starts at its smallest)
        const k = Math.max(0, (t - tm.t) / 600);
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.ellipse(tm.x, tm.y, 3 + k * 5, 2 + k * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      drawFx();
      fadeOver();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      payCoins();
      stopFx();
      stopArt();
    };
  }, [view]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const zoom = zoomFor(fitOf(sceneRef.current), view, insets.current.top + insets.current.bottom, stepNow(), fullRef.current);
    return { x: (clientX - rect.left) / zoom + camera.current.x, y: (clientY - rect.top) / zoom + camera.current.y };
  };

  /** the stick pushed towards the thumb, as far as its rim: the knob follows, the walk reads it each frame */
  const moveStick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const reach = r.width / 2 - 12;
    let x = (e.clientX - (r.left + r.width / 2)) / reach;
    let y = (e.clientY - (r.top + r.height / 2)) / reach;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    stick.current = { x, y };
    if (knobRef.current) knobRef.current.style.transform = `translate(${x * reach}px, ${y * reach}px)`;
  };
  const dropStick = () => {
    stick.current = null;
    if (knobRef.current) knobRef.current.style.transform = "";
  };

  const info = near ? describe(near) : null;
  const inBarn = scene === "barn";
  const indoors = isIndoors(scene);
  const inRegion = isRegion(scene);
  const today = dayOf(now);
  const phaseId = phaseAt(new Date(now));
  const weather = SKY_WORDS[skyWord(weatherAt(now), phaseId, festivalOn(dayOf(now)))];
  const phase = SKY_WORDS[phaseId];
  const goHint = () => {
    if (!hint) return;
    const o = objectsRef.current.find((k) => k.kind === hint.target.kind && k.i === hint.target.i);
    if (o) walkTo(o, o.spot);
    canvasRef.current?.focus({ preventScroll: true });
  };

  return (
    <div ref={wrapRef} className={`relative h-full overflow-hidden ${full ? "safe-full" : "rounded-[1.25rem] border-[2.5px] border-ink shadow-[0_6px_0_0_var(--color-ink)]"} ${inBarn ? "bg-[#3b2a20]" : scene === "casino" ? "bg-[#2a1214]" : "bg-[#86cf62]"}`}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={
          inBarn
            ? "Bên trong nhà kho. Phím mũi tên hoặc W A S D để đi tới từng kệ hàng, E để nghe tên món hàng, Esc hoặc đi ra cửa để về nông trại."
            : scene === "casino"
              ? "Bên trong casino. Phím mũi tên hoặc W A S D để đi tới từng bàn chơi, E để ngồi chơi, Esc hoặc đi ra cửa để về nông trại."
              : "Bản đồ nông trại. Phím mũi tên hoặc W A S D để đi, E hoặc phím cách để làm việc với thứ ở gần. Thanh dưới cùng cho biết bạn đang đứng gần gì và nên làm gì tiếp."
        }
        style={{ width: "100%", height: "100%", imageRendering: "pixelated", touchAction: "manipulation" }}
        className="block cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun"
        onPointerDown={(e) => {
          canvasRef.current?.focus({ preventScroll: true });
          // fishing: a tap anywhere strikes when it bites; with a fish on, the map waits
          if (fishing && !indoors) {
            if (fishing.phase === "bite") return use({ kind: "lake", i: 0 });
            if (fishing.phase === "hooked" || fishing.phase === "reel") return;
          }
          const w = toWorld(e.clientX, e.clientY);
          // the pet at the farmer's heels: a tap plays with it where it is
          const pet = petRef.current;
          if (!inBarn && pet.kind && onPet) {
            const h = petObject(pet.x, pet.y).hit!;
            if (w.x >= h.x && w.x < h.x + h.w && w.y >= h.y && w.y < h.y + h.h) {
              goal.current = null;
              return onPet();
            }
          }
          const obj = objectAt(objectsRef.current, w.x, w.y);
          walkTo(obj, obj ? obj.spot : w);
          tapMark.current = { x: w.x, y: w.y, t: performance.now() };
        }}
        onKeyDown={(e) => {
          const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
          if (KEYS[k]) {
            e.preventDefault();
            keys.current.add(k);
          } else if (k === "e" || (k === " " && !inRegion) || k === "Enter") {
            e.preventDefault();
            if (nearRef.current && !e.repeat) use(nearRef.current);
          } else if (inRegion && (k === " " || k === "j")) {
            // out in the lands the space bar (or J) strikes, held for blow after blow
            e.preventDefault();
            if (!fightIn.current.held) fightIn.current.tap = true;
            fightIn.current.held = true;
          } else if (inRegion && !e.repeat && (k === "f" || k === "1" || k === "2" || k === "3" || k === "4")) {
            e.preventDefault();
            castSkill(k === "f" ? 0 : Number(k) - 1);
          } else if (k === "r" && onRide && !indoors && !e.repeat) {
            e.preventDefault();
            fightIn.current.autoOff = false;
            onRide();
          } else if ((k === "+" || k === "=" || k === "-") && !indoors) {
            e.preventDefault();
            zoomBy(k === "-" ? -1 : 1);
          } else if (k === "Escape" && fishing && fishing.phase !== "hooked" && fishing.phase !== "reel") {
            e.preventDefault();
            onFishStop?.();
          } else if ((k === "q" || k === "x") && inRegion && !e.repeat) {
            e.preventDefault();
            drinkPotion(k === "q" ? "hp" : "mp");
          } else if ((k === "c" || k === "i") && onHero && !fishing && !e.repeat) {
            // the character sheet
            e.preventDefault();
            onHero();
          } else if (k === "m" && !indoors && !fishing && !e.repeat) {
            e.preventDefault();
            setMapOpen((o) => !o);
          } else if (k === "Escape" && isIndoors(sceneRef.current)) {
            e.preventDefault();
            moveTo("farm");
          }
        }}
        onKeyUp={(e) => {
          const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
          keys.current.delete(k);
          if (k === " " || k === "j") fightIn.current.held = false;
        }}
        onBlur={() => {
          keys.current.clear();
          fightIn.current.held = false;
        }}
      />
      {/* the land just come into: its name across the view for a moment */}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[calc(9.5rem+var(--sb))] z-20 flex justify-center short:bottom-[calc(4.25rem+var(--sb))]">
        {arrived && (
          <div key={arrived.at} className="arrive rounded-2xl border-[2.5px] border-ink bg-card px-5 py-2 text-center shadow-[0_4px_0_0_var(--color-ink)]">
            <p className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
              <span aria-hidden>{placeOf(arrived.place).emoji}</span> {placeOf(arrived.place).en}
            </p>
            <p className="text-sm font-semibold text-ink-soft">{placeOf(arrived.place).vi}</p>
          </div>
        )}
      </div>
      {mapOpen && !indoors && <WorldMap here={scene as Place} left={(id) => findsLeft(farm, id, today).length} onGo={goPlace} onClose={() => {
        setMapOpen(false);
        canvasRef.current?.focus({ preventScroll: true });
      }} />}
      {/* the game's display, over the top of the map */}
      <div ref={hudRef} className="pointer-events-none absolute left-[calc(0.5rem+var(--sl))] right-[calc(0.5rem+var(--sr))] top-[calc(0.5rem+var(--st))] z-10">
        {hud}
      </div>
      <div className="pointer-events-none absolute left-[calc(0.5rem+var(--sl))] right-[calc(0.5rem+var(--sr))] z-20 flex flex-col items-center gap-1.5" style={{ top: `calc(${hudH + 16}px + var(--st))` }}>
        {/* in a land: the hunter's health and mana, and a boss's health while it fights (its room kept, so nothing moves) */}
        {inRegion && (
          <div className="flex w-full max-w-md items-start gap-2">
            <div className="w-44 shrink-0 rounded-xl border-2 border-ink bg-card/90 px-2 py-1 shadow-[0_2px_0_0_var(--color-ink)] sm:w-52">
              <div className="flex items-center justify-between text-[11px] font-bold leading-none">
                <span>
                  ⚔️ <span lang="en">Lv</span> {hunterLevel(hunterXp).lv}
                </span>
                <span ref={hpText} className="tabular-nums" />
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/15" role="img" aria-label="Máu của bạn">
                <div ref={hpBar} className="h-full rounded-full bg-[#e0453a] transition-[width] duration-150" style={{ width: "100%" }} />
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ink/15" role="img" aria-label="Mana">
                <div ref={mpBar} className="h-full rounded-full bg-[#4a90ff]" style={{ width: "100%" }} />
              </div>
            </div>
            <div ref={bossBox} style={{ visibility: "hidden" }} className="min-w-0 flex-1 rounded-xl border-2 border-ink bg-[#2b1d2e]/90 px-2 py-1 text-white shadow-[0_2px_0_0_var(--color-ink)]">
              <p className="truncate text-[11px] font-bold leading-none">
                👑 <span ref={bossName} lang="en" className="capitalize" />
              </p>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/20">
                <div ref={bossBar} className="h-full rounded-full bg-[#ff3b30]" style={{ width: "100%" }} />
              </div>
            </div>
          </div>
        )}
        {overlay}
        {/* on a short screen only the latest news, so the map stays in view */}
        <div className="contents short:[&>*:not(:last-child)]:hidden">{toasts}</div>
      </div>
      {/* zoom in and out (also the mouse wheel and + / −); out of the way while fishing */}
      {!indoors && !fishing && (
        <div className={`absolute right-[calc(0.5rem+var(--sr))] top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5 ${inRegion ? "short:top-[calc(50%-2.5rem)]" : ""}`}>
          {onRide && farm.stable.pick && (
            <button
              type="button"
              onClick={onRide}
              aria-pressed={farm.stable.riding}
              aria-label={farm.stable.riding ? "Get off · Xuống (phím R)" : "Ride · Cưỡi (phím R)"}
              title={farm.stable.riding ? "Get off · Xuống (R)" : "Ride · Cưỡi (R)"}
              className={`grid size-10 place-items-center rounded-full border-2 border-ink text-xl shadow-[0_2px_0_0_var(--color-ink)] ${farm.stable.riding ? "bg-sun" : "bg-card hover:bg-sun-soft"}`}
            >
              <span aria-hidden>{mountById(farm.stable.pick)?.emoji ?? "🐴"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            aria-label="World map · Bản đồ thế giới (phím M)"
            title="World map · Bản đồ (M)"
            className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft"
          >
            <MapIcon className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => zoomBy(1)} aria-label="Phóng to bản đồ" title="Phóng to (+)" className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft">
            <Plus className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => zoomBy(-1)} aria-label="Thu nhỏ bản đồ" title="Thu nhỏ (−)" className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft">
            <Minus className="size-5" aria-hidden />
          </button>
        </div>
      )}
      {/* in a land, under the right thumb: the blow (space or J, held for blow after blow) in a big button, and round it
          in an arc the weapon's three skills (1, 2, 3; F for the first), its finisher on a full rage (4), and the two
          potions (Q, X). Kept clear of the column of round buttons on the right; on a short screen it sits in the corner and
          the bar below stops short of it */}
      {inRegion && (
        <div className="pointer-events-none absolute bottom-[calc(7.25rem+var(--sb))] right-[calc(0.75rem+var(--sr))] z-20 h-[150px] w-[290px] select-none max-sm:bottom-[calc(3.75rem+var(--sb))] short:bottom-[calc(0.75rem+var(--sb))]">
          {fightSkills.map((sk, slot) => (
            <SkillButton
              key={sk.id}
              slot={slot}
              sk={sk}
              open={hunterLv >= SKILL_LEVEL[slot]}
              need={SKILL_LEVEL[slot]}
              onUse={trySlot}
              style={SKILL_AT[slot]}
              btnRef={(el) => {
                skillBtn.current[slot] = el;
              }}
              shadeRef={(el) => {
                skillWait.current[slot] = el;
              }}
              secsRef={(el) => {
                skillSecs.current[slot] = el;
              }}
              ringRef={slot === 3 ? rageRing : undefined}
            />
          ))}
          {(["hp", "mp"] as const).map((id) => (
            <button
              key={id}
              type="button"
              // on the finger's touch, like the skills: a tap while walking on the stick makes no click on a phone
              onPointerDown={(e) => {
                if (e.button > 0) return;
                e.preventDefault();
                drinkPotion(id);
                canvasRef.current?.focus({ preventScroll: true });
              }}
              onClick={(e) => {
                if (e.detail !== 0) return;
                drinkPotion(id);
                canvasRef.current?.focus({ preventScroll: true });
              }}
              disabled={kit.potions[id] <= 0}
              aria-label={`${POTIONS[id].en} · ${POTIONS[id].vi} (phím ${id === "hp" ? "Q" : "X"}), còn ${kit.potions[id]}`}
              title={`${POTIONS[id].en} (${id === "hp" ? "Q" : "X"})`}
              className={`group pointer-events-auto absolute grid size-10 ${POTION_AT[id]} place-items-center rounded-full border-2 border-[#f5c542] bg-[radial-gradient(circle_at_50%_35%,#3a3f5c,#161927)] shadow-[0_3px_0_0_#0d0f18] active:scale-95 disabled:border-[#6b6f80]`}
            >
              <span aria-hidden className="text-lg group-disabled:opacity-40 group-disabled:grayscale">
                {id === "hp" ? "❤️" : "💧"}
              </span>
              <span aria-hidden className="absolute -left-1 -top-1 grid h-4 min-w-4 place-items-center rounded-[5px] border border-[#0d0f18] bg-[#f5c542] px-0.5 text-[10px] font-extrabold leading-none text-[#161927]">
                {id === "hp" ? "Q" : "X"}
              </span>
              <span aria-hidden className="absolute -bottom-1.5 rounded-full border border-[#0d0f18] bg-white px-1 text-[9px] font-extrabold leading-3 text-[#161927]">
                ×{kit.potions[id]}
              </span>
            </button>
          ))}
          <button
            type="button"
            aria-label={`Attack · Đánh (phím Space hoặc J, giữ để đánh liên tục) · ${STYLE[kit.weapon].ranged ? "đánh xa" : "cận chiến"}`}
            title="Attack · Đánh (Space / J)"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              if (!fightIn.current.held) fightIn.current.tap = true;
              fightIn.current.held = true;
            }}
            onPointerUp={() => {
              fightIn.current.held = false;
              canvasRef.current?.focus({ preventScroll: true });
            }}
            onPointerCancel={() => (fightIn.current.held = false)}
            onLostPointerCapture={() => (fightIn.current.held = false)}
            onClick={(e) => {
              // a key on the button (no pointer): one blow
              if (e.detail === 0) fightIn.current.tap = true;
            }}
            style={{ right: 0, bottom: 0 }}
            className="pointer-events-auto absolute grid size-[76px] touch-none place-items-center rounded-full border-[3px] border-[#f5c542] bg-[radial-gradient(circle_at_50%_38%,#6a3b2c,#2a1519_70%)] shadow-[0_4px_0_0_#0d0f18,inset_0_0_0_3px_#c23b2a,inset_0_0_14px_2px_rgba(255,120,60,0.35)] active:translate-y-0.5 active:shadow-[0_2px_0_0_#0d0f18,inset_0_0_0_3px_#c23b2a,inset_0_0_18px_4px_rgba(255,150,70,0.55)]"
          >
            <PlusWeaponIcon id={kit.weapon} tier={kit.tier} plus={plusOf(kit, kit.weapon, kit.tier)} size={44} className="drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]" />
            {plusOf(kit, kit.weapon, kit.tier) > 0 && (
              <span
                aria-hidden
                className="absolute -right-1 top-0 rounded-full border border-[#0d0f18] bg-[#1d1a24] px-1 text-[11px] font-black leading-4"
                style={{ color: plusLabel(plusOf(kit, kit.weapon, kit.tier)) }}
              >
                +{plusOf(kit, kit.weapon, kit.tier)}
              </span>
            )}
            <span aria-hidden className="absolute -bottom-2 rounded-full border border-[#0d0f18] bg-[#f5c542] px-1.5 text-[10px] font-extrabold leading-4 text-[#161927]">
              {STYLE[kit.weapon].ranged ? "🏹" : "⚔️"} Space
            </span>
          </button>
        </div>
      )}
      {/* what is in reach, or what to do next: the same action as E, as a button. Its height never changes (the
          hint's row is kept when there is no hint, the bar is one fixed size): the camera keeps the farmer clear of
          it, so a bar that grew or shrank as the farmer walked would jolt the whole map */}
      {/* on a touch screen, a stick to walk with under the left thumb (a tap on the map still walks there too);
          above the bar and the hint's row, which never change height (on a short screen they share one row, lower down).
          Not while a fish is on the line */}
      {touch && !(fishing && !inBarn && (fishing.phase === "hooked" || fishing.phase === "reel")) && (
        <div
          aria-hidden
          className="absolute bottom-[calc(7.25rem+var(--sb))] left-[calc(0.75rem+var(--sl))] z-20 grid size-28 max-sm:bottom-[calc(3.75rem+var(--sb))] short:bottom-[calc(3.75rem+var(--sb))] touch-none select-none place-items-center rounded-full border-2 border-ink/50 bg-card/35 shadow-[0_2px_0_0_rgb(0_0_0/0.15)] backdrop-blur-[1px]"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            moveStick(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) moveStick(e);
          }}
          onPointerUp={dropStick}
          onPointerCancel={dropStick}
          onLostPointerCapture={dropStick}
        >
          <span ref={knobRef} className="pointer-events-none block size-12 rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)]" />
        </div>
      )}
      <div
        ref={barRef}
        className={`pointer-events-none absolute bottom-[calc(0.5rem+var(--sb))] left-[calc(0.5rem+var(--sl))] right-[calc(0.5rem+var(--sr))] z-10 short:flex short:items-center short:gap-2 ${inRegion ? "short:right-[calc(19.5rem+var(--sr))]" : ""}`}
      >
        {/* the next thing worth doing, whenever it is somewhere else: one tap walks there (on a short screen, at the end
            of the bar's row rather than a row of its own) */}
        <div className="mb-1.5 flex h-9 justify-center max-sm:hidden short:hidden">
          {hint && !indoors && !inRegion && !fishing && !same(near, hint.target) && (
            <button
              type="button"
              onClick={goHint}
              className="pointer-events-auto flex h-9 max-w-full items-center gap-1.5 rounded-full border-2 border-ink bg-sun py-1 pl-3 pr-1 text-left text-[0.8125rem] font-bold shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft sm:gap-2 sm:text-sm"
            >
              <span className="min-w-0 truncate">
                <span aria-hidden className="hidden sm:inline">👉 </span>
                {hint.say}
              </span>
              {/* on a phone the footprints alone, so the hint keeps its words */}
              <span className="flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-card px-1.5 py-0.5 text-xs sm:px-2">
                <Footprints className="size-3.5" aria-hidden /> <span lang="en" className="sr-only sm:not-sr-only">Go</span>
              </span>
            </button>
          )}
        </div>
        {/* on a phone (narrow, or held sideways) the bar keeps no words, only its button, on a clear strip of the same
            fixed height that lets taps through to the map; the words are still read out to a screen reader */}
        <div
          className="pointer-events-auto flex h-[3.75rem] items-center gap-x-2 rounded-2xl border-2 border-ink bg-card/95 px-2.5 py-1.5 shadow-[0_3px_0_0_var(--color-ink)] sm:gap-x-3 sm:px-3 max-sm:pointer-events-none max-sm:h-10 max-sm:justify-center max-sm:border-0 max-sm:bg-transparent max-sm:p-0 max-sm:shadow-none short:pointer-events-none short:h-10 short:min-w-0 short:flex-1 short:justify-center short:border-0 short:bg-transparent short:p-0 short:shadow-none"
          role="status"
          aria-live="polite"
        >
          {info ? (
            <>
              <p className="line-clamp-2 min-w-0 flex-1 text-[0.8125rem] font-semibold leading-tight sm:text-base sm:leading-snug max-sm:sr-only short:sr-only">
                <InfoTitle text={info.title} />
              </p>
              {info.action && near && (
                <button type="button" onClick={() => use(near)} className="btn btn-primary pointer-events-auto ml-auto min-h-10 shrink-0 px-3 py-1.5 text-sm sm:px-4 max-sm:mx-auto short:mx-auto">
                  <ActionLabel text={info.action} />
                  <kbd className={`ml-1 hidden rounded border border-ink/40 bg-card/60 px-1 text-xs font-bold text-ink ${touch ? "" : "sm:inline"}`}>E</kbd>
                </button>
              )}
            </>
          ) : inBarn ? (
            <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug text-ink-soft max-sm:sr-only short:sr-only">🏚️ Trong nhà kho: đi tới từng kệ để nghe tên món hàng.</p>
          ) : scene === "casino" ? (
            <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug text-ink-soft max-sm:sr-only short:sr-only">
              🎰 <span lang="en">Casino</span>: đi tới một bàn để chơi.
            </p>
          ) : (
            <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug text-ink-soft max-sm:sr-only short:sr-only">
              {touch ? (
                <span>Kéo nút tròn để đi, hoặc chạm vào nơi muốn đến. </span>
              ) : (
                <>
                  <span className="hidden sm:inline">Bấm vào bản đồ rồi dùng phím mũi tên hoặc WASD, phím E để làm việc. </span>
                  <span className="sm:hidden">Chạm vào nơi muốn đến. </span>
                </>
              )}
              {inRegion ? "Nhặt đồ lấp lánh ✨ mang về kho · biển gỗ dẫn về nông trại (phím M: bản đồ)." : "Ra hồ phía dưới để câu cá."}
            </p>
          )}
          {indoors ? (
            near?.kind !== "door" && (
            <button type="button" onClick={() => moveTo("farm")} className="pointer-events-auto flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border-2 border-ink bg-sun px-3 text-sm font-bold max-sm:ml-auto short:ml-auto">
              <DoorOpen className="size-4" aria-hidden /> Ra ngoài
            </button>
            )
          ) : (
            <span className="hidden shrink-0 items-center gap-1 rounded-full border-2 border-ink/20 px-2 py-0.5 text-xs font-bold sm:flex short:hidden!" title={`${weather.vi}, ${phase.vi}`}>
              <span aria-hidden>{weather.emoji}</span>
              <span lang="en" className="hidden md:inline">
                {weather.en} · {phase.en}
              </span>
              <span className="sr-only">
                {" "}
                ({weather.vi}, {phase.vi})
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The farmer in a look, walking on the spot and turning round, four times as big: in the clothes dialog, so a
 * change shows at once. Standing still for anyone who asked for less motion.
 */
export function FarmerPreview({ look, who, label = "Nhân vật của bạn" }: { look: Look; who?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [artReady, setArtReady] = useState(() => sheetArt() !== null);
  useEffect(() => onSheetArt(() => setArtReady(true)), []);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const frames = personFrames(who) ?? framesFor(look);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const turn: Facing[] = ["down", "left", "up", "right"];
    let raf = 0;
    const draw = (t: number) => {
      const facing = still ? "down" : turn[Math.floor(t / 1600) % 4];
      const img = still ? frames.down[0] : frames[facing][1 + (Math.floor(t / 130) % 4)];
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, Math.round((c.width - img.width) / 2), c.height - img.height);
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [look, who, artReady]);
  return <canvas ref={ref} width={36} height={42} className="h-[126px] w-[108px] [image-rendering:pixelated]" role="img" aria-label={label} />;
}
