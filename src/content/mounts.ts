/**
 * Mounts, sold at the pet shop: animals to ride about the farm and the village, each faster than walking (a unicorn
 * fastest of all). Getting on is "Giddy up!" and getting off "Whoa!", said aloud; each mount's card says what it is
 * like in a short line of English.
 */

export interface MountKind {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  price: number;
  unlock: number;
  /** how much faster than walking */
  speed: number;
  about: { en: string; vi: string };
  /** where the rider sits: the saddle's middle and its top, as shares of the sprite's box (facing right) */
  seat: { x: number; y: number };
  /** riding down the map (the mount seen from the front) and up it (from behind): the rider's hips, as shares of
   * the sprite's height from its top */
  view: { front: number; back: number };
}

export const MOUNTS: MountKind[] = [
  {
    id: "pony",
    en: "pony",
    vi: "ngựa con",
    emoji: "🐴",
    price: 150,
    unlock: 2,
    speed: 1.35,
    about: { en: "A pony is small, friendly and easy to ride.", vi: "Ngựa con nhỏ, thân thiện và dễ cưỡi." },
    seat: { x: 0.36, y: 0.36 },
    view: { front: 0.14, back: 0.32 },
  },
  {
    id: "horse",
    en: "horse",
    vi: "ngựa",
    emoji: "🐎",
    price: 400,
    unlock: 4,
    speed: 1.6,
    about: { en: "A strong white horse that gallops across the fields.", vi: "Con ngựa trắng khỏe phi nước đại khắp cánh đồng." },
    seat: { x: 0.4, y: 0.3 },
    view: { front: 0.1, back: 0.32 },
  },
  {
    id: "reindeer",
    en: "reindeer",
    vi: "tuần lộc",
    emoji: "🦌",
    price: 600,
    unlock: 5,
    speed: 1.75,
    about: { en: "Santa's reindeer loves the snow and never gets lost.", vi: "Tuần lộc của ông già Noel thích tuyết và không bao giờ lạc đường." },
    seat: { x: 0.36, y: 0.4 },
    view: { front: 0.14, back: 0.42 },
  },
  {
    id: "camel",
    en: "camel",
    vi: "lạc đà",
    emoji: "🐪",
    price: 800,
    unlock: 6,
    speed: 1.85,
    about: { en: "A camel can walk for days without drinking water.", vi: "Lạc đà có thể đi nhiều ngày liền mà không cần uống nước." },
    seat: { x: 0.38, y: 0.15 },
    view: { front: 0.14, back: 0.3 },
  },
  {
    id: "unicorn",
    en: "unicorn",
    vi: "kỳ lân",
    emoji: "🦄",
    price: 1500,
    unlock: 8,
    speed: 2.1,
    about: { en: "A magical unicorn, faster than the wind, leaving sparkles behind.", vi: "Kỳ lân thần kỳ, nhanh hơn gió, để lại vệt lấp lánh phía sau." },
    seat: { x: 0.4, y: 0.27 },
    view: { front: 0.1, back: 0.32 },
  },
];

export const mountById = (id: string) => MOUNTS.find((m) => m.id === id);

/** what is said getting on and off, and the words of riding the shop teaches */
export const RIDE = {
  on: { en: "Giddy up!", vi: "Đi nào! (thúc ngựa đi)" },
  off: { en: "Whoa!", vi: "Dừng lại nào! (ghìm ngựa)" },
  words: [
    { en: "get on", vi: "lên (ngựa, xe)" },
    { en: "get off", vi: "xuống (ngựa, xe)" },
    { en: "ride", vi: "cưỡi" },
    { en: "saddle", vi: "yên ngựa" },
  ],
} as const;
