/**
 * The farmhouse kitchen: pots on the stove, each cooking one dish from the barn's goods. A dish is put in the barn
 * when it is taken off the stove (and orders may ask for it once it has been cooked); a cooking verb picked right
 * while the pot is on makes it ready sooner.
 */
import { ITEMS } from "@/content/farm";
import { KITCHEN, RECIPES, recipeById, type Recipe } from "@/content/kitchen";
import type { FarmState } from "./farm";

const MIN = 60_000;

export interface Pot {
  recipe: string;
  /** when it went on the stove, and when it is done */
  start: number;
  ready: number;
  /** the word asked while it cooked: how it was answered (asked once a pot) */
  word?: "right" | "wrong";
}

export interface Kitchen {
  /** the stove's pots, an empty one null */
  pots: (Pot | null)[];
  /** dishes cooked, by recipe */
  cooked: Record<string, number>;
}

export const emptyKitchen = (): Kitchen => ({ pots: Array.from({ length: KITCHEN.pots }, () => null), cooked: {} });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function parseKitchen(v: unknown): Kitchen {
  const base = emptyKitchen();
  if (!isRecord(v)) return base;
  const max = KITCHEN.pots + KITCHEN.potPrices.length;
  const pots = Array.isArray(v.pots)
    ? v.pots.slice(0, max).map((p): Pot | null =>
        isRecord(p) && typeof p.recipe === "string" && recipeById(p.recipe) && num(p.ready) > 0
          ? { recipe: p.recipe, start: num(p.start), ready: num(p.ready), ...(p.word === "right" || p.word === "wrong" ? { word: p.word } : {}) }
          : null,
      )
    : base.pots;
  while (pots.length < KITCHEN.pots) pots.push(null);
  const cooked: Record<string, number> = {};
  if (isRecord(v.cooked)) for (const [k, n] of Object.entries(v.cooked)) if (recipeById(k) && num(n) > 0) cooked[k] = Math.floor(num(n));
  return { pots, cooked };
}

/** the recipes the farm's level opens */
export const recipesOpen = (level: number): Recipe[] => RECIPES.filter((r) => r.unlock <= level);

/** what a recipe still lacks in the barn: each good short, with how many are needed and kept */
export function lacking(f: FarmState, r: Recipe): { item: string; need: number; have: number }[] {
  return Object.entries(r.needs)
    .map(([item, need]) => ({ item, need, have: f.barn[item] ?? 0 }))
    .filter((x) => x.have < x.need);
}

/** the first empty pot, or -1 */
export const freePot = (f: FarmState): number => f.kitchen.pots.findIndex((p) => !p);

export function canCook(f: FarmState, id: string, level: number): boolean {
  const r = recipeById(id);
  return !!r && r.unlock <= level && freePot(f) >= 0 && lacking(f, r).length === 0;
}

/** puts a dish on the first empty pot, its goods taken from the barn */
export function cook(f: FarmState, id: string, level: number, now: number): FarmState | null {
  if (!canCook(f, id, level)) return null;
  const r = recipeById(id)!;
  const barn = { ...f.barn };
  for (const [item, n] of Object.entries(r.needs)) {
    barn[item] -= n;
    if (barn[item] <= 0) delete barn[item];
  }
  const i = freePot(f);
  const pots = f.kitchen.pots.map((p, k) => (k === i ? { recipe: id, start: now, ready: now + r.minutes * MIN } : p));
  return { ...f, barn, kitchen: { ...f.kitchen, pots } };
}

/** the cooking verb asked while a pot is on: a right one takes half off the time still to go */
export function answerPot(f: FarmState, i: number, right: boolean, now: number): FarmState | null {
  const p = f.kitchen.pots[i];
  if (!p || p.word || now >= p.ready) return null;
  const ready = right ? Math.ceil(now + (p.ready - now) * (1 - KITCHEN.faster)) : p.ready;
  const pots = f.kitchen.pots.map((q, k) => (k === i ? { ...p, ready, word: right ? ("right" as const) : ("wrong" as const) } : q));
  return { ...f, kitchen: { ...f.kitchen, pots } };
}

export const potReady = (p: Pot | null, now: number): boolean => !!p && now >= p.ready;

/** takes a done dish off the stove into the barn, with its XP */
export function takeDish(f: FarmState, i: number, now: number): { farm: FarmState; dish: string; xp: number } | null {
  const p = f.kitchen.pots[i];
  if (!p || !potReady(p, now)) return null;
  const r = recipeById(p.recipe)!;
  const pots = f.kitchen.pots.map((q, k) => (k === i ? null : q));
  return {
    farm: {
      ...f,
      xp: f.xp + r.xp,
      barn: { ...f.barn, [r.dish]: (f.barn[r.dish] ?? 0) + 1 },
      kitchen: { pots, cooked: { ...f.kitchen.cooked, [r.id]: (f.kitchen.cooked[r.id] ?? 0) + 1 } },
    },
    dish: r.dish,
    xp: r.xp,
  };
}

/** the price of one more pot on the stove (null: the stove is full) */
export const potPrice = (f: FarmState): number | null => KITCHEN.potPrices[f.kitchen.pots.length - KITCHEN.pots] ?? null;

export function addPot(f: FarmState): FarmState | null {
  if (potPrice(f) === null) return null;
  return { ...f, kitchen: { ...f.kitchen, pots: [...f.kitchen.pots, null] } };
}

/** how many dishes are done and waiting on the stove */
export const dishesReady = (f: FarmState, now: number): number => f.kitchen.pots.filter((p) => potReady(p, now)).length;

/** the dishes cooked at least once, which orders may now ask for */
export const knownDishes = (f: FarmState, level: number): string[] =>
  RECIPES.filter((r) => r.unlock <= level && (f.kitchen.cooked[r.id] ?? 0) > 0).map((r) => r.dish);

/** a dish's worth against what goes into it (for the recipe card) */
export const ingredientsValue = (r: Recipe): number => Object.entries(r.needs).reduce((n, [item, k]) => n + ITEMS[item].value * k, 0);

/** a step of the recipe with its word left out, as "___ the dough for ten minutes." */
export function gapLine(r: Recipe): string {
  return r.steps[r.gap.step].en.replace(new RegExp(`\\b${r.gap.word}\\b`), "____");
}
