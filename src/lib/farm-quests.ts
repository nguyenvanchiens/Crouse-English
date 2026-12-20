/**
 * The farm's daily tasks and its fishing, as pure functions over a FarmState.
 *
 * Tasks: three a day, the same all day (made from the day's date), one of them always practice with English
 * (watering with a word, answering a customer, fishing by ear). Each pays farm XP when claimed, and all three
 * open the day's chest; finishing every day in a row keeps a streak.
 *
 * Fishing: a word of the learner's level is heard, never shown, and picked from four written ones; a right pick
 * lands a fish, drawn by how common it is.
 */
import { FISH, QUEST_CHEST, QUEST_TEXT, type Fish, type QuestKind } from "@/content/farm";
import { levelOf, type FarmState, type Quest, type QuestDay } from "./farm";
import { shuffled, type Rng } from "./test-draw";

/** a steady number from a day's key, so a day's tasks are the same however often they are made */
export function seedOf(day: string): Rng {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** The day's three tasks: one practice with English, one about the field or the animals, one more of either. */
export function makeQuests(f: FarmState, day: string): QuestDay {
  const rng = seedOf(day);
  const hasAnimal = f.pens.some((p) => p.animal);
  const learn: QuestKind[] = ["water", "talk", "fish", "office", "meeting"];
  const farmWork: QuestKind[] = hasAnimal ? ["plant", "harvest", "feed"] : ["plant", "harvest"];
  const first = learn[Math.floor(rng() * learn.length)];
  const second = farmWork[Math.floor(rng() * farmWork.length)];
  const rest = shuffled(
    (["deliver", ...learn, ...farmWork] as QuestKind[]).filter((k) => k !== first && k !== second),
    rng,
  );
  // a new farm gets the easy goals
  const easy = levelOf(f.xp) < 3;
  const list: Quest[] = [first, second, rest[0]].map((kind) => {
    const goals = QUEST_TEXT[kind].goals;
    return { kind, goal: easy ? goals[0] : goals[Math.floor(rng() * goals.length)], n: 0, claimed: false };
  });
  return { day, list, chest: false };
}

/** The farm with today's tasks in place (made now if they are another day's). */
export function withQuests(f: FarmState, day: string): FarmState {
  return f.quests?.day === day ? f : { ...f, quests: makeQuests(f, day) };
}

/** Counts something done towards today's tasks; returns the farm and the tasks this finished. */
export function questTick(f: FarmState, kind: QuestKind, day: string, k = 1): { farm: FarmState; done: Quest[] } {
  const g = withQuests(f, day);
  const q = g.quests!;
  const done: Quest[] = [];
  let changed = false;
  const list = q.list.map((x) => {
    if (x.kind !== kind || x.n >= x.goal) return x;
    changed = true;
    const n = Math.min(x.goal, x.n + k);
    const next = { ...x, n };
    if (n >= x.goal) done.push(next);
    return next;
  });
  if (!changed) return { farm: g, done };
  return { farm: { ...g, quests: { ...q, list } }, done };
}

/** Takes a finished task's reward (farm XP); null when it is not finished or already taken. */
export function claimQuest(f: FarmState, index: number, day: string): { farm: FarmState; xp: number } | null {
  const q = f.quests;
  if (!q || q.day !== day) return null;
  const x = q.list[index];
  if (!x || x.claimed || x.n < x.goal) return null;
  const xp = QUEST_TEXT[x.kind].xp;
  const list = q.list.map((y, k) => (k === index ? { ...y, claimed: true } : y));
  return { farm: { ...f, xp: f.xp + xp, quests: { ...q, list } }, xp };
}

const dayBefore = (day: string) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const chestReady = (f: FarmState, day: string) => !!f.quests && f.quests.day === day && !f.quests.chest && f.quests.list.every((x) => x.claimed);

/** Opens the day's chest once all three tasks are claimed: farm XP (the points are paid by the caller) and the streak. */
export function openChest(f: FarmState, day: string): { farm: FarmState; xp: number; points: number; streak: number } | null {
  if (!chestReady(f, day)) return null;
  const n = f.streak.day === dayBefore(day) ? f.streak.n + 1 : f.streak.day === day ? f.streak.n : 1;
  return {
    farm: { ...f, xp: f.xp + QUEST_CHEST.xp, quests: { ...f.quests!, chest: true }, streak: { day, n } },
    xp: QUEST_CHEST.xp,
    points: QUEST_CHEST.points,
    streak: n,
  };
}

/** the streak as it stands today: kept if yesterday or today was finished, else back to none */
export const liveStreak = (f: FarmState, day: string) => (f.streak.day === day || f.streak.day === dayBefore(day) ? f.streak.n : 0);

/* ---- fishing */

export interface Cast {
  /** the word heard */
  word: string;
  meaning: string;
  /** four written words to pick from, the heard one among them */
  options: string[];
}

/**
 * A cast: one word to hear, and three others to tell it from, written alike where the pool allows (the same
 * first letter, or about as long), so listening matters more than guessing. Null with fewer than four words.
 */
export function makeCast(pool: { w: string; m: string }[], rng: Rng): Cast | null {
  const words = [...new Map(pool.map((p) => [p.w.toLowerCase(), p])).values()];
  if (words.length < 4) return null;
  const pick = words[Math.floor(rng() * words.length)];
  const others = words.filter((p) => p !== pick);
  const close = (p: { w: string }) => (p.w[0].toLowerCase() === pick.w[0].toLowerCase() ? 2 : 0) + (Math.abs(p.w.length - pick.w.length) <= 2 ? 1 : 0);
  const ranked = shuffled(others, rng).sort((a, b) => close(b) - close(a));
  return { word: pick.w, meaning: pick.m, options: shuffled([pick.w, ...ranked.slice(0, 3).map((p) => p.w)], rng) };
}

/** What bites: drawn by weight. */
export function rollFish(rng: Rng): Fish {
  const total = FISH.reduce((n, x) => n + x.weight, 0);
  let r = rng() * total;
  for (const x of FISH) {
    r -= x.weight;
    if (r < 0) return x;
  }
  return FISH[0];
}

/** Lands a fish: counted, with its XP, and kept as the record when it is the biggest of its kind yet. */
export function landFish(f: FarmState, fish: Fish, size?: number): FarmState {
  const best = f.fishBest[fish.id] ?? 0;
  return {
    ...f,
    xp: f.xp + fish.xp,
    fish: { ...f.fish, [fish.id]: (f.fish[fish.id] ?? 0) + 1 },
    fishBest: size && size > best ? { ...f.fishBest, [fish.id]: size } : f.fishBest,
  };
}
