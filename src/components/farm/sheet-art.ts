/**
 * The farm's drawn sprites (public/farm, made from art/farm-src by scripts/farm-sprites.mjs): loaded once a
 * page, cut into frames, and the farmer recoloured for each look. Until they have loaded (or if they never
 * do) the game draws its art in code, so nothing waits on them.
 */
import { LOOK_OPTIONS } from "@/content/farm";
import type { Look } from "@/lib/farm";
import { LAND, SHEETS } from "./farm-sheets";
import { POND_SHEETS } from "./pond-sheets";
import { GARDEN_SHEET } from "./garden-sheets";
import { WORD_WEED_SHEET } from "./word-weed-sheet";
import { SIGN_SHEET } from "./sign-sheet";
import { PET_SHEET } from "./pet-sheet";
import { MOUNT_SHEET } from "./mount-sheet";
import { MOUNT_VIEW_SHEET } from "./mount-view-sheet";
import { FLYER_SHEET } from "./flyer-sheet";
import { REGION_SHEET } from "./region-sheet";
import { mountLegs, type MountLegs } from "./mount-legs";
import { PEOPLE_SHEET } from "./people-sheet";
import type { PetSprites } from "./pet-art";

export type Facing = "down" | "up" | "left" | "right";
export type Frames = Record<Facing, HTMLCanvasElement[]>;

const FILES = ["farmer", "crops", "crop-icons", "animals", "home", "barn", "shop", "board", "land", "goods", "barn-room", "ponds", "pond-fish", "ice-box", "race-house", "garden", "garden-house", "signpost", "pets", "pet-shop", "office", "people", "word-weeds", "casino", "casino-room", "casino-blackjack", "casino-cups", "casino-sicbo", "casino-flight", "mounts", "mount-views", "flyers", "regions"] as const;
type FileName = (typeof FILES)[number];
const CROP_ROWS = ["wheat", "carrot", "corn", "tomato", "potato", "sunflower", "strawberry", "pumpkin"];
const ANIMAL_ROWS = ["chicken", "sheep", "cow", "bee"];
const FACING_ROWS: Facing[] = ["down", "up", "left", "right"];

/**
 * The drawn sprites are made at twice the map's resolution: drawn at half their size, each of their pixels is
 * half a map pixel (the map is zoomed by an even number of screen pixels, so that is still whole screen
 * pixels). These are marked here; the crop icons are at the map's own size.
 */
const HALF = new WeakSet<object>();
const half = <T extends object>(x: T): T => {
  HALF.add(x);
  return x;
};
/** how big to draw a sprite, as a share of its pixel size */
export const scaleOf = (img: object) => (HALF.has(img) ? 0.5 : 1);
/** a sprite's size on the map */
export const sizeOf = (img: { width: number; height: number }) => ({ w: img.width * scaleOf(img), h: img.height * scaleOf(img) });

/** a drawn thing on the land: its picture and, in map pixels, its size and the point it stands on */
export interface LandSprite {
  img: HTMLCanvasElement;
  w: number;
  h: number;
  ax: number;
  ay: number;
}
export type LandId = keyof typeof LAND;
/** per thing, its drawings: plot (dry, watered, wild), pen (built, staked out), pond, oak, pine, apple, bush, rock, stump, flowers, grass, sign, signpost, hay, scarecrow */
export type Land = Record<LandId, LandSprite[]>;

export interface SheetArt {
  /** per crop: seed, sprout, young plant, ripe; each a 16×16 cell of the map, standing on its bottom edge */
  plants: Record<string, HTMLCanvasElement[]>;
  /** per crop: the ripe crop in 12×12, for bubbles, shelves and labels */
  icons: Record<string, HTMLCanvasElement>;
  /** per animal: standing, walking, its own action (pecking, chewing, grazing; a bee's wingbeats) */
  animals: Record<string, { right: HTMLCanvasElement[]; left: HTMLCanvasElement[] }>;
  home: HTMLImageElement;
  barn: HTMLImageElement;
  shop: HTMLImageElement;
  board: HTMLImageElement;
  /** the farmer in the sheet's own colours: per facing, standing then four walking frames */
  farmer: Frames;
  land: Land;
  /** the egg, wool, milk and honey in 12×12, like the crops' icons */
  goods: Record<string, HTMLCanvasElement>;
  /** the barn's room, at two pixels a map pixel */
  barnRoom: HTMLImageElement;
  /** a fish pond and the ground staked out for one; per pond fish, two swimming frames each way; the barn's ice box */
  ponds: {
    pond: HTMLCanvasElement;
    lot: HTMLCanvasElement;
    fish: Record<string, { right: HTMLCanvasElement[]; left: HTMLCanvasElement[] }>;
    ice: HTMLImageElement;
  };
  /** the race track's house by the road */
  raceHouse: HTMLImageElement;
  /** the casino by the road, and its room inside (tables drawn in) at two pixels a map pixel */
  casino: HTMLImageElement;
  casinoRoom: HTMLImageElement;
  /** the half-moon blackjack table set in the middle of the room */
  casinoBlackjack: HTMLImageElement;
  /** the round table of the three cups beside it */
  casinoCups: HTMLImageElement;
  /** the round sic bo table on the other side */
  casinoSicbo: HTMLImageElement;
  /** the flight game's arcade cabinet against the back wall */
  casinoFlight: HTMLImageElement;
  /**
   * the garden: its pieces (the weeds, a dandelion gone to seed, a thistle, the fallen branch, the sapling, the
   * stump) standing on their foot's middle, the woodpile in three sizes, and the gardener's cottage
   */
  garden: { pieces: Record<keyof typeof GARDEN_SHEET.pieces, LandSprite>; house: HTMLImageElement; words: LandSprite[] };
  /** a signpost's board in pieces (its ends and a stretch of its middle, with the planks' seam and without) and a post */
  sign: Record<keyof typeof SIGN_SHEET.pieces, HTMLCanvasElement>;
  /** each pet's walk (four steps) and its sit, facing right; and the pet shop by the road */
  pets: PetSprites;
  /** each mount's walk (four steps) and its stand, facing each way, and the row of its stand where its legs begin */
  mounts: Record<string, { right: HTMLCanvasElement[]; left: HTMLCanvasElement[]; legs: Record<"right" | "left", MountLegs> }>;
  /** each mount seen from the front (riding down) and from behind (riding up), with the row its legs begin at */
  mountViews: Record<string, Record<"down" | "up", { img: HTMLCanvasElement; legs: number }>>;
  /** the flying mounts' wing beats: side on both ways, from the front (flying down) and from behind (flying up) */
  flyers: Record<string, Record<"right" | "left" | "down" | "up", { frames: HTMLCanvasElement[]; foot: number }>>;
  /** the lands' scenery and finds (twice the map's resolution) */
  regions: { things: Record<string, HTMLCanvasElement> };
  petShop: HTMLImageElement;
  /** the dev office in the north clearing */
  office: HTMLImageElement;
  /** each of the farm's people drawn on their own (the villagers by id, then the customers): per facing, standing then four steps */
  people: Record<string, Frames>;
}

/**
 * Where the drawn buildings sit on their spots and where their windows, chimney and door are, in the
 * sprite's own pixels (measured on the sprites). The barn is placed so its door is where the farmer walks in.
 */
export const BUILDING = {
  home: { dy: 6, windows: [[19, 45, 7, 8], [61, 47, 5, 8]] as const, chimney: [20, 10] as const, lights: [[23, 49], [63, 51]] as const },
  raceHouse: { dy: 3 },
  casino: { dy: 4, lights: [[34, 44], [100, 44], [68, 96]] as const },
  gardenHouse: { dy: 5, windows: [[12.5, 34.5, 8, 4.5]] as const, lantern: [36, 29] as const },
  petShop: { dy: 4 },
  office: { dy: 4, lights: [[37, 100], [110, 100], [79, 82]] as const },
  barn: { doorX: 28, dy: 0, windows: [[25, 25, 6, 7], [63, 45, 4, 4]] as const, lights: [[28, 29], [65, 47]] as const },
  shop: { dy: 2 },
  board: { dy: 2 },
  /** the villagers' cottages: the glass of their two front windows, in map pixels from the drawn cottage's corner. The
      first three drawn cottages (and the ones recoloured from the first) have one shape, the last two another */
  cottage: {
    windows: [
      [
        [9.5, 30.5, 4.5, 5],
        [32, 34, 4.5, 3.5],
      ],
      [
        [11, 33, 6, 5.5],
        [41, 33, 6, 5.5],
      ],
    ] as const,
    second: 3,
  },
};

let art: SheetArt | null = null;
let started = false;
const waiting = new Set<() => void>();

/** the drawn sprites once loaded, or null */
export const sheetArt = () => art;

/** starts loading (once a page) and calls back when the sprites are ready; returns a way to stop waiting */
export function onSheetArt(ready: () => void): () => void {
  if (art) {
    ready();
    return () => {};
  }
  waiting.add(ready);
  if (!started && typeof window !== "undefined") {
    started = true;
    Promise.all(FILES.map(loadImage))
      .then((imgs) => {
        art = build(Object.fromEntries(FILES.map((f, i) => [f, imgs[i]])) as Record<FileName, HTMLImageElement>);
        waiting.forEach((f) => f());
        waiting.clear();
      })
      // the art drawn in code stays
      .catch(() => {});
  }
  return () => waiting.delete(ready);
}

function loadImage(name: FileName): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `/farm/${name}.${name === "barn-room" || name === "casino-room" ? "webp" : "png"}`;
  });
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** a cell of a sheet as its own canvas, mirrored when asked */
function cut(img: CanvasImageSource, x: number, y: number, w: number, h: number, flip = false): HTMLCanvasElement {
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  if (flip) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
  return c;
}

/** where a mount's legs are, from its standing picture */
function legsOf(img: HTMLCanvasElement, right: boolean): MountLegs {
  return mountLegs(img.getContext("2d")!.getImageData(0, 0, img.width, img.height).data, img.width, img.height, right);
}

/** frames cut down to the box round all of them, so they stay lined up with one another */
function trim(frames: HTMLCanvasElement[]): HTMLCanvasElement[] {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (const f of frames) {
    const d = f.getContext("2d")!.getImageData(0, 0, f.width, f.height).data;
    for (let y = 0; y < f.height; y++)
      for (let x = 0; x < f.width; x++)
        if (d[(y * f.width + x) * 4 + 3]) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
  }
  if (x1 < 0) return frames;
  return frames.map((f) => cut(f, x0, y0, x1 - x0 + 1, y1 - y0 + 1));
}

function build(img: Record<FileName, HTMLImageElement>): SheetArt {
  const { crops, animals, farmer } = SHEETS;
  const plants: SheetArt["plants"] = {};
  const icons: SheetArt["icons"] = {};
  CROP_ROWS.forEach((id, r) => {
    plants[id] = [0, 1, 2, 3].map((c) => half(cut(img.crops, c * crops.cw, r * crops.ch, crops.cw, crops.ch)));
    icons[id] = cut(img["crop-icons"], 0, r * crops.icon, crops.icon, crops.icon);
  });
  const beasts: SheetArt["animals"] = {};
  ANIMAL_ROWS.forEach((id, r) => {
    const right = trim([0, 1, 2].map((c) => cut(img.animals, c * animals.cw, r * animals.ch, animals.cw, animals.ch)));
    beasts[id] = { right: right.map(half), left: right.map((f) => half(cut(f, 0, 0, f.width, f.height, true))) };
  });
  const rows = Object.fromEntries(
    FACING_ROWS.map((facing, r) => [facing, [0, 1, 2, 3, 4].map((c) => cut(img.farmer, c * farmer.cw, r * farmer.ch, farmer.cw, farmer.ch))]),
  ) as Frames;
  // side on, a walk that steps: a stride, the legs passing, the other stride, passing again; the sheet's walk to the
  // right has no passing step (its legs stay apart), so it is the walk to the left turned round
  const side = [rows.left[0], rows.left[2], rows.left[1], rows.left[3], rows.left[1]];
  const frames = {
    ...Object.fromEntries(Object.entries(rows).map(([k, list]) => [k, list.map(half)])),
    left: side.map(half),
    right: side.map((f) => half(cut(f, 0, 0, f.width, f.height, true))),
  } as Frames;
  const land = Object.fromEntries(
    Object.entries(LAND).map(([id, list]) => [
      id,
      list.map(([x, y, w, h, ax, ay]) => ({ img: half(cut(img.land, x, y, w, h)), w: w / 2, h: h / 2, ax: ax / 2, ay: ay / 2 })),
    ]),
  ) as Land;
  const goods = Object.fromEntries(SHEETS.goods.ids.map((id, r) => [id, cut(img.goods, 0, r * SHEETS.goods.icon, SHEETS.goods.icon, SHEETS.goods.icon)]));
  for (const [id, [x, y, w, h]] of Object.entries(GARDEN_SHEET.icons)) goods[id] = cut(img.garden, x, y, w, h);
  for (const [id, [x, y, w, h]] of Object.entries(REGION_SHEET.icons)) goods[id] = cut(img.regions, x, y, w, h);
  const pieces = Object.fromEntries(
    Object.entries(GARDEN_SHEET.pieces).map(([id, [x, y, w, h]]) => [id, { img: half(cut(img.garden, x, y, w, h)), w: w / 2, h: h / 2, ax: w / 4, ay: h / 2 - 1 }]),
  ) as SheetArt["garden"]["pieces"];
  const P = POND_SHEETS;
  const fish = Object.fromEntries(
    P.fish.ids.map((id, r) => {
      const right = [0, 1].map((c) => cut(img["pond-fish"], c * P.fish.cw, r * P.fish.ch, P.fish.cw, P.fish.ch));
      return [id, { right: right.map(half), left: right.map((f) => half(cut(f, 0, 0, f.width, f.height, true))) }];
    }),
  );
  const [px, py, pw, ph] = P.ponds.pond;
  const [lx, ly, lw, lh] = P.ponds.lot;
  return {
    plants,
    icons,
    animals: beasts,
    home: half(img.home),
    barn: half(img.barn),
    shop: half(img.shop),
    board: half(img.board),
    farmer: frames,
    land,
    goods,
    barnRoom: half(img["barn-room"]),
    ponds: { pond: half(cut(img.ponds, px, py, pw, ph)), lot: half(cut(img.ponds, lx, ly, lw, lh)), fish, ice: half(img["ice-box"]) },
    raceHouse: half(img["race-house"]),
    casino: half(img.casino),
    casinoRoom: half(img["casino-room"]),
    casinoBlackjack: half(img["casino-blackjack"]),
    casinoCups: half(img["casino-cups"]),
    casinoSicbo: half(img["casino-sicbo"]),
    casinoFlight: half(img["casino-flight"]),
    pets: Object.fromEntries(
      Object.entries(PET_SHEET.pets).map(([id, p]) => [
        id,
        { walk: p.walk.map(([x, y, w, h]) => half(cut(img.pets, x, y, w, h))), sit: half(cut(img.pets, p.sit[0], p.sit[1], p.sit[2], p.sit[3])) },
      ]),
    ),
    mounts: Object.fromEntries(
      Object.entries(MOUNT_SHEET).map(([id, m]) => {
        const cells = [...m.walk, m.stand];
        const right = cells.map(([x, y, w, h]) => half(cut(img.mounts, x, y, w, h)));
        const left = cells.map(([x, y, w, h]) => half(cut(img.mounts, x, y, w, h, true)));
        return [id, { right, left, legs: { right: legsOf(right[4], true), left: legsOf(left[4], false) } }];
      }),
    ),
    mountViews: Object.fromEntries(
      Object.entries(MOUNT_VIEW_SHEET).map(([id, v]) => {
        const view = ([x, y, w, h]: readonly number[]) => {
          const c = half(cut(img["mount-views"], x, y, w, h));
          return { img: c, legs: legsOf(c, true).top };
        };
        return [id, { down: view(v.front), up: view(v.back) }];
      }),
    ),
    flyers: Object.fromEntries(
      Object.entries(FLYER_SHEET).map(([id, v]) => {
        // each way's frames, and the lowest row of its body (in the first frame the wings are up, out of the way)
        const of = (cells: readonly (readonly number[])[], flip = false) => {
          const frames = cells.map(([x, y, w, h]) => half(cut(img.flyers, x, y, w, h, flip)));
          const f = frames[0];
          const d = f.getContext("2d")!.getImageData(0, 0, f.width, f.height).data;
          let foot = f.height;
          for (let i = d.length - 1; i >= 0; i -= 4)
            if (d[i] > 0) {
              foot = Math.floor((i >> 2) / f.width) + 1;
              break;
            }
          return { frames, foot };
        };
        return [id, { right: of(v.side), left: of(v.side, true), down: of(v.front), up: of(v.back) }];
      }),
    ),
    regions: { things: Object.fromEntries(Object.entries(REGION_SHEET.things).map(([id, [x, y, w, h]]) => [id, half(cut(img.regions, x, y, w, h))])) },
    petShop: half(img["pet-shop"]),
    office: half(img.office),
    people: Object.fromEntries(
      PEOPLE_SHEET.ids.map((id, k) => {
        const { cw, ch } = PEOPLE_SHEET;
        const row = (r: number) => [0, 1, 2, 3, 4].map((c) => cut(img.people, c * cw, (k * 3 + r) * ch, cw, ch));
        const left = row(2);
        // the sheet has no right-facing row: it is the left one mirrored
        return [id, { down: row(0).map(half), up: row(1).map(half), left: left.map(half), right: left.map((f) => half(cut(f, 0, 0, f.width, f.height, true))) }];
      }),
    ),
    garden: {
      pieces,
      house: half(img["garden-house"]),
      // the word weeds, standing on their foot's middle like the garden's pieces
      words: WORD_WEED_SHEET.map(([x, y, w, h]) => ({ img: half(cut(img["word-weeds"], x, y, w, h)), w: w / 2, h: h / 2, ax: w / 4, ay: h / 2 - 1 })),
    },
    sign: Object.fromEntries(Object.entries(SIGN_SHEET.pieces).map(([id, [x, y, w, h]]) => [id, half(cut(img.signpost, x, y, w, h))])) as SheetArt["sign"],
  };
}

/* ---- the farmer in any look */

type Part = "skin" | "hair" | "shirt" | "pants";

function hsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b) / 255;
  const mn = Math.min(r, g, b) / 255;
  const d = mx - mn;
  let h = 0;
  if (d) {
    const [R, G, B] = [r / 255, g / 255, b / 255];
    h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}

/** which part of the farmer a pixel belongs to, from its colour and how far down the frame it is (0 to 1) */
function partOf(r: number, g: number, b: number, down: number): Part | null {
  const [h, s, v] = hsv(r, g, b);
  if (h >= 195 && h <= 245 && s > 0.4 && v > 0.3) return "pants";
  if ((h >= 335 || h <= 9) && s > 0.55 && v > 0.55) return "shirt";
  if (h >= 8 && h <= 38 && s >= 0.25 && s <= 0.6 && v > 0.72) return "skin";
  if (h >= 8 && h <= 28 && s > 0.6 && v > 0.42 && down < 0.6) return "hair";
  return null;
}

const lum = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** for each part, its colours in a set of frames from darkest to lightest, as a place from 0 to 1 */
const toneMaps = new WeakMap<Frames, Map<string, number>>();
function toneMap(base: Frames): Map<string, number> {
  const known = toneMaps.get(base);
  if (known) return known;
  const seen: Record<Part, Map<string, number>> = { skin: new Map(), hair: new Map(), shirt: new Map(), pants: new Map() };
  for (const f of Object.values(base).flat()) {
    const d = f.getContext("2d")!.getImageData(0, 0, f.width, f.height).data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const part = partOf(d[i], d[i + 1], d[i + 2], Math.floor(i / 4 / f.width) / f.height);
      if (part) seen[part].set(`${part}:${d[i]},${d[i + 1]},${d[i + 2]}`, lum(d[i], d[i + 1], d[i + 2]));
    }
  }
  const tones = new Map<string, number>();
  for (const m of Object.values(seen)) {
    const list = [...m].sort((a, b) => a[1] - b[1]);
    list.forEach(([key], k) => tones.set(key, list.length > 1 ? k / (list.length - 1) : 0.5));
  }
  toneMaps.set(base, tones);
  return tones;
}

const looks = new WeakMap<Frames, Map<string, Frames>>();

/** a person of the farm drawn on their own (a villager by id, or a customer), once the sheet is in */
export function personFrames(id: string | null | undefined): Frames | null {
  return (id && art?.people[id]) || null;
}

/** the farmer's frames in a look: per facing, standing then four walking frames */
export function farmerFrames(look: Look): Frames | null {
  return art ? inLook(art.farmer, look) : null;
}

/** any frames of the farmer drawn in the sheet's colours (walking, swinging a sword), recoloured for a look */
export function inLook(base: Frames, look: Look): Frames {
  const key = `${look.skin}.${look.hair}.${look.shirt}.${look.pants}`;
  const mine = looks.get(base) ?? new Map<string, Frames>();
  looks.set(base, mine);
  const done = mine.get(key);
  if (done) return done;
  const map = toneMap(base);
  // each part runs from a deep shade through its shade and colour to a highlight
  const ramp = (part: Part) => {
    const [, color, shadeColor] = LOOK_OPTIONS[part][look[part]] ?? LOOK_OPTIONS[part][0];
    const c = hex(color);
    const sh = hex(shadeColor);
    return [mix(sh, [20, 16, 30], 0.35), sh, c, mix(c, [255, 255, 255], 0.3)];
  };
  const ramps: Record<Part, number[][]> = { skin: ramp("skin"), hair: ramp("hair"), shirt: ramp("shirt"), pants: ramp("pants") };
  const at = (stops: number[][], t: number) => {
    const x = t * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(x));
    return mix(stops[k], stops[k + 1], x - k);
  };
  const frames = Object.fromEntries(
    (Object.entries(base) as [Facing, HTMLCanvasElement[]][]).map(([facing, list]) => [
      facing,
      list.map((src) => {
        const c = cut(src, 0, 0, src.width, src.height);
        const ctx = c.getContext("2d")!;
        const data = ctx.getImageData(0, 0, c.width, c.height);
        const d = data.data;
        for (let i = 0; i < d.length; i += 4) {
          if (!d[i + 3]) continue;
          const part = partOf(d[i], d[i + 1], d[i + 2], Math.floor(i / 4 / c.width) / c.height);
          if (!part) continue;
          const t = map.get(`${part}:${d[i]},${d[i + 1]},${d[i + 2]}`) ?? 0.5;
          const [r, g, b] = at(ramps[part], t);
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
        }
        ctx.putImageData(data, 0, 0);
        if (HALF.has(src)) HALF.add(c);
        return c;
      }),
    ]),
  ) as Frames;
  mine.set(key, frames);
  return frames;
}
