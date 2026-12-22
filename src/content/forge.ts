/**
 * The anvil at the smithy: a weapon struck up a level at a time, +1 to +10, each level hitting harder. Every strike
 * takes enhance stones and coins and may fail, more often the higher the weapon is; a failure low down costs only the
 * stones, higher up it knocks the weapon back a level, near the top two. Each failure in a row makes the next strike
 * a little surer, until one lands. Charms make a strike surer, a ward keeps the weapon's level whatever happens, a
 * blessed stone (a boss's, or dear at the shop) lands for certain up to +7. Spare weapons break down into stones.
 */
import type { Tier } from "./battle";

export type MatId = "stone" | "charm" | "ward" | "blessed";

export const MATS: Record<MatId, { en: string; vi: string; about: string; price: number }> = {
  stone: { en: "Enhance Stone", vi: "Đá cường hoá", about: "Mỗi lần đập tốn vài viên. Quái hay rơi, trùm rơi nhiều.", price: 8 },
  charm: { en: "Lucky Charm", vi: "Bùa may mắn", about: "+15% tỉ lệ cho một lần đập.", price: 30 },
  ward: { en: "Ward Scroll", vi: "Bùa bảo hộ", about: "Đập trượt cũng không bị tụt cấp.", price: 90 },
  blessed: { en: "Blessed Stone", vi: "Đá thần", about: "Chắc chắn thành công tới +7, thay cho đá thường.", price: 320 },
};
export const MAT_IDS = Object.keys(MATS) as MatId[];
/** the most of each material kept */
export const MAT_MAX = 999;

/** the top level */
export const PLUS_MAX = 10;
/** what a failure does: nothing but the stones, the weapon a level down, or two */
export type FailCost = "keep" | "down" | "crack";
/** from +n to +n+1 (index n): the chance, the stones and coins it takes (coins times the tier's), what a failure costs */
export const PLUS: readonly { rate: number; stones: number; coins: number; fail: FailCost }[] = [
  { rate: 1, stones: 1, coins: 5, fail: "keep" },
  { rate: 0.9, stones: 1, coins: 8, fail: "keep" },
  { rate: 0.8, stones: 2, coins: 12, fail: "keep" },
  { rate: 0.7, stones: 2, coins: 18, fail: "down" },
  { rate: 0.6, stones: 3, coins: 25, fail: "down" },
  { rate: 0.5, stones: 3, coins: 35, fail: "down" },
  { rate: 0.4, stones: 4, coins: 50, fail: "down" },
  { rate: 0.3, stones: 5, coins: 70, fail: "crack" },
  { rate: 0.2, stones: 6, coins: 100, fail: "crack" },
  { rate: 0.12, stones: 8, coins: 140, fail: "crack" },
];
/** a strike's coins, by the weapon's tier */
export const TIER_COINS: Record<Tier, number> = { 1: 1, 2: 2, 3: 4 };
/** how much harder a weapon hits at each level (a share more than plain) */
export const PLUS_POWER = [0, 0.06, 0.12, 0.18, 0.25, 0.32, 0.4, 0.5, 0.62, 0.76, 0.92] as const;
/** a lucky charm's help; each failure in a row adds `step`, up to `max`, gone once a strike lands */
export const CHARM_BONUS = 0.15;
export const FAIL_STACK = { step: 0.04, max: 10 } as const;
/** a blessed stone lands for certain while the weapon is below this */
export const BLESSED_TOP = 7;
/** stones a spare weapon breaks down into, by tier */
export const SALVAGE: Record<Tier, number> = { 1: 2, 2: 6, 3: 16 };

/** what falls from monsters out in the lands: a stone now and then (more often the higher the monster), a boss's heap */
export const STONE_DROP = {
  chance: 0.06,
  chanceLv: 0.006,
  boss: 3,
  bossLv: 0.34,
  /** a boss's blessed stone */
  blessed: 0.25,
} as const;

/** a level's colour: the glow of a weapon struck that high */
export const plusGlow = (n: number): readonly [number, number, number] | null =>
  n >= 10 ? [255, 210, 80] : n >= 7 ? [190, 120, 255] : n >= 4 ? [110, 190, 255] : null;
