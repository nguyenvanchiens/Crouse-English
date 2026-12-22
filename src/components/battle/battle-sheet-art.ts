/**
 * The Monster Wood's drawn art (public/battle, made from art/battle-src by scripts/battle-sprites.mjs): loaded
 * once a page and cut into frames. Until it has loaded (or if it never does) the wood is drawn in code, so
 * nothing waits on it.
 */
import type { MonsterId } from "@/content/battle";
import type { Facing, Frames } from "../farm/sheet-art";
import { BATTLE_SHEETS } from "./battle-sheets";
import { STAGE_SHEETS } from "./stage-sheets";

/** a picture with the size it is drawn at and the point it stands on, all in map pixels */
export interface Sprite {
  img: CanvasImageSource;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

/** a monster's frames by facing, with a white copy for the flash of a hit and a blue one for frost */
export interface MobSet {
  right: Sprite[];
  left: Sprite[];
  flash: { right: Sprite[]; left: Sprite[] };
  cold: { right: Sprite[]; left: Sprite[] };
}

export type FxId = "slash" | "whirl" | "fireball" | "boom" | "frost" | "bolt";

export interface BattleArt {
  mobs: Record<MonsterId, MobSet>;
  fx: Record<FxId, Sprite[]>;
  pick: Record<"coin" | "heart" | "mana", Sprite>;
  arena: { img: HTMLImageElement; x: number; y: number; w: number; h: number };
  /** the farmer swinging a sword, in the sheet's colours (recolour with inLook), three frames per facing */
  swing: Frames;
  /** where each swing frame stands, in map pixels */
  swingAt: Record<Facing, { ax: number; ay: number }[]>;
  /** the farmer with a longbow (drawing, drawn, loosed), in the sheet's colours, and where each stands */
  bow: Frames;
  bowAt: Record<Facing, { ax: number; ay: number }[]>;
  /** a chest: shut, opening, open */
  chest: Sprite[];
  /** what flies, pointing right: an arrow, a blue dart, a violet bolt (standing on their heads), a bone */
  shots: Record<"arrow" | "dart" | "orb" | "bone", Sprite>;
  /**
   * the dragon skill: the head (four frames, facing right, standing on its neck), a body ring, a ring with a fin,
   * the tail (pointing left, standing where it joins), the pearl it chases, and the summoning circle (four frames)
   */
  dragon: { head: Sprite[]; body: Sprite; fin: Sprite; tail: Sprite; pearl: Sprite; summon: Sprite[] };
  /** the storm, four frames each: its cloud, its pillar of lightning (standing on its foot), its strike on the ground */
  storm: { cloud: Sprite[]; pillar: Sprite[]; impact: Sprite[] };
}

type Rect = readonly [number, number, number, number, number, number];

const FILES = { monsters: "monsters.png", bosses: "bosses.png", hero: "hero.png", fx: "fx.png", arena: "arena.webp", bow: "bow.png", items: "items.png", dragon: "dragon.png", storm: "storm.png" } as const;
type FileName = keyof typeof FILES;

let art: BattleArt | null = null;
let started = false;
const waiting = new Set<() => void>();

/** the drawn art once loaded, or null */
export const battleArt = () => art;

/** starts loading (once a page) and calls back when the art is ready; returns a way to stop waiting */
export function onBattleArt(ready: () => void): () => void {
  if (art) {
    ready();
    return () => {};
  }
  waiting.add(ready);
  if (!started && typeof window !== "undefined") {
    started = true;
    const names = Object.keys(FILES) as FileName[];
    Promise.all(names.map((n) => loadImage(FILES[n])))
      .then((imgs) => {
        art = build(Object.fromEntries(names.map((n, i) => [n, imgs[i]])) as Record<FileName, HTMLImageElement>);
        waiting.forEach((f) => f());
        waiting.clear();
      })
      // the art drawn in code stays
      .catch(() => {});
  }
  return () => waiting.delete(ready);
}

function loadImage(file: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `/battle/${file}`;
  });
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** a frame of a sheet as its own canvas, mirrored when asked */
function cut(img: CanvasImageSource, [x, y, w, h]: Rect, flip = false): HTMLCanvasElement {
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  if (flip) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
  return c;
}

/** a picture with a colour laid over everything drawn (not the clear parts) */
function tint(src: HTMLCanvasElement, color: string, k: number): HTMLCanvasElement {
  const c = canvas(src.width, src.height);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = k;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** a sprite of a sheet's frame: drawn at half its pixels, like the farm's */
const sprite = (img: HTMLCanvasElement, r: Rect, flip = false): Sprite => ({ img, w: r[2] / 2, h: r[3] / 2, ax: (flip ? r[2] - r[4] : r[4]) / 2, ay: r[5] / 2 });

/** a monster's sets from its frames on a sheet (each made facing right) */
function mobSet(sheet: HTMLImageElement, rects: readonly Rect[]): MobSet {
  const make = (color: string | null, k: number) => {
    const side = (flip: boolean) =>
      rects.map((r) => {
        const c = cut(sheet, r, flip);
        return sprite(color ? tint(c, color, k) : c, r, flip);
      });
    return { right: side(false), left: side(true) };
  };
  return { ...make(null, 0), flash: make("#ffffff", 0.9), cold: make("#8fd3ff", 0.45) };
}

function build(img: Record<FileName, HTMLImageElement>): BattleArt {
  const S = BATTLE_SHEETS;
  const mobs = {} as Record<MonsterId, MobSet>;
  for (const [id, rects] of Object.entries(S.monsters)) mobs[id as MonsterId] = mobSet(img.monsters, rects);
  for (const [id, rects] of Object.entries(S.bosses)) mobs[id as MonsterId] = mobSet(img.bosses, rects);
  const fx = {} as Record<FxId, Sprite[]>;
  for (const id of ["slash", "whirl", "fireball", "boom", "frost", "bolt"] as const) fx[id] = S.fx[id].map((r) => sprite(cut(img.fx, r), r));
  const pickOf = (r: Rect) => sprite(cut(img.fx, r), r);
  const hero = S.hero;
  const facing = (rects: readonly Rect[], flip = false) => rects.map((r) => cut(img.hero, r, flip));
  const at = (rects: readonly Rect[], flip = false) => rects.map((r) => ({ ax: (flip ? r[2] - r[4] : r[4]) / 2, ay: r[5] / 2 }));
  const bow = S.bow;
  const bowCut = (rects: readonly Rect[]) => rects.map((r) => cut(img.bow, r));
  const item = (r: Rect) => sprite(cut(img.items, r), r);
  const dr = (r: Rect) => sprite(cut(img.dragon, r), r);
  const D = S.dragon;
  const st = (r: Rect) => sprite(cut(img.storm, r), r);
  return {
    mobs,
    fx,
    pick: { coin: pickOf(S.fx.coin[0]), heart: pickOf(S.fx.heart[0]), mana: pickOf(S.fx.mana[0]) },
    arena: { img: img.arena, ...S.arena },
    swing: { down: facing(hero.down), up: facing(hero.up), right: facing(hero.right), left: facing(hero.right, true) },
    swingAt: { down: at(hero.down), up: at(hero.up), right: at(hero.right), left: at(hero.right, true) },
    bow: { down: bowCut(bow.down), up: bowCut(bow.up), left: bowCut(bow.left), right: bowCut(bow.right) },
    bowAt: { down: at(bow.down), up: at(bow.up), left: at(bow.left), right: at(bow.right) },
    chest: S.items.chest.map(item),
    shots: { arrow: item(S.items.arrow[0]), dart: item(S.items.dart[0]), orb: item(S.items.orb[0]), bone: item(S.items.bone[0]) },
    dragon: { head: D.head.map(dr), body: dr(D.body[0]), fin: dr(D.fin[0]), tail: dr(D.tail[0]), pearl: dr(D.pearl[0]), summon: D.summon.map(dr) },
    storm: { cloud: S.storm.cloud.map(st), pillar: S.storm.pillar.map(st), impact: S.storm.impact.map(st) },
  };
}

/** a later stage's drawn monsters and ground, loaded the first time the stage is picked */
export interface StageArt {
  mobs: Partial<Record<MonsterId, MobSet>>;
  /** the stage's clearing (none for monsters that live only out in the lands, as the beach's) */
  arena: { img: HTMLImageElement; x: number; y: number; w: number; h: number } | null;
}
type ArtStage = keyof typeof STAGE_SHEETS;
const stages: Partial<Record<ArtStage, StageArt>> = {};
const stageStarted = new Set<ArtStage>();

/** a stage's drawn art once loaded, or null (the wood's art, or the code's, stands in meanwhile) */
export const stageArt = (id: string): StageArt | null => stages[id as ArtStage] ?? null;

/** starts loading a stage's art (once a page); calls back when it is ready */
export function loadStageArt(id: string, ready: () => void = () => {}) {
  if (!(id in STAGE_SHEETS) || typeof window === "undefined") return;
  const s = id as ArtStage;
  if (stages[s]) return ready();
  if (stageStarted.has(s)) return;
  stageStarted.add(s);
  const S = STAGE_SHEETS[s];
  const place = "arena" in S ? S.arena : null;
  Promise.all([loadImage(`stage-${s}.png`), place ? loadImage(`arena-${s}.webp`) : null])
    .then(([sheet, arena]) => {
      const mobs: Partial<Record<MonsterId, MobSet>> = {};
      for (const [mid, rects] of Object.entries(S.mobs)) mobs[mid as MonsterId] = mobSet(sheet, rects as readonly Rect[]);
      stages[s] = { mobs, arena: arena && place ? { img: arena, ...place } : null };
      ready();
    })
    .catch(() => stageStarted.delete(s));
}
