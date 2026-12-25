import { parsePlan } from "./my-plan-core";
import { parseOwn } from "./own-text";
import { PARTS_KEY, REVIEW_KEY, STORAGE_KEY, addDays, daysStudied, parseState, partsCopy, reviewCopy, savedState, type ProgressState } from "./progress-core";
import { parseSeen } from "./test-draw";

/*
 * What a learner has done, taken to another device or from the window of Zalo to a real browser: packed into the part
 * of a link after its "#", which is never sent to a server, or into a file. The games' own keys stay where they are.
 */

export const CARRY_PATH = "/mang-theo";
/** What a learner took the place of on this device, whole, until they are asked for again. */
const REPLACED_KEY = "ce:replaced:v1";
const OWN_KEY = "ce:own:v1";
const SEEN_KEY = "ce:seen:v1";
const PLAN_KEY = "ce:plan:v1";
/** All that belongs to one learner here. An unfinished session is theirs too, but does not travel. */
const KEYS = [PARTS_KEY, OWN_KEY, SEEN_KEY, PLAN_KEY, "ce:session:v1", REVIEW_KEY, STORAGE_KEY];

/** The first letter of what is packed: how it was, and that it is ours. */
const PRESSED = "c";
const PLAIN = "p";
/** Changed with the shape of what is packed: one made another way is not opened. */
const VERSION = 1;

export interface Carried {
  state: ProgressState;
  own: string;
  seen: string;
  plan: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string | null => (v === undefined ? null : JSON.stringify(v));
const parsed = (raw: string | null): unknown => {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
};

/** Somebody who has done or written nothing yet has nothing to take along. */
export const hasLearned = (s: ProgressState): boolean =>
  [s.lessons, s.practiced, s.srs, s.parts].some((x) => Object.keys(x).length > 0) || s.custom.length + s.topics.length > 0 || s.placement !== null || s.points.earned > 0;

/** What was read, by the rules every page reads it by: whatever else is in it is left out. */
function carriedFrom(main: unknown, review: unknown, parts: unknown, own: unknown, seen: unknown, plan: unknown): Carried | null {
  const state = parseState(text(main), text(review), text(parts));
  if (!hasLearned(state)) return null;
  return { state, own: JSON.stringify(parseOwn(text(own))), seen: JSON.stringify(parseSeen(text(seen))), plan: JSON.stringify(parsePlan(text(plan))) };
}

const carriedAt = (at: (key: string) => string | null): Carried | null => {
  const [main, review, parts, own, seen, plan] = [STORAGE_KEY, REVIEW_KEY, PARTS_KEY, OWN_KEY, SEEN_KEY, PLAN_KEY].map((k) => parsed(at(k)) ?? undefined);
  return carriedFrom(main, review, parts, own, seen, plan);
};

/** The learner of this device, if there is one. */
export function learnerHere(): Carried | null {
  try {
    return carriedAt((k) => window.localStorage.getItem(k));
  } catch {
    return null;
  }
}

async function through(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}
const toLetters = (bytes: Uint8Array): string => {
  let all = "";
  for (const b of bytes) all += String.fromCharCode(b);
  return btoa(all).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromLetters = (letters: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(letters.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** A short sum over what is packed: a link cut or changed on its way does not pass for a whole one. */
function sumOf(bytes: Uint8Array): string {
  let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(36).padStart(7, "0");
}

async function pack(c: Carried): Promise<string> {
  const all = JSON.stringify({ v: VERSION, main: savedState(c.state), parts: partsCopy(c.state), own: parsed(c.own), seen: parsed(c.seen), plan: parsed(c.plan) });
  const bytes = new TextEncoder().encode(all);
  const sum = sumOf(bytes);
  // Safari has it from 16.4
  if (typeof CompressionStream === "undefined") return PLAIN + sum + toLetters(bytes);
  return PRESSED + sum + toLetters(await through(bytes, new CompressionStream("deflate")));
}

/** The link that opens this learner on another device; null when nothing is learned here yet. */
export async function carryLink(origin: string): Promise<string | null> {
  const mine = learnerHere();
  return mine && `${origin}${CARRY_PATH}#${await pack(mine)}`;
}

/** What stands in the file: it opens on the page for it, and says what it is to whoever finds it months later. */
export async function carryText(origin: string, now: Date): Promise<string | null> {
  const link = await carryLink(origin);
  return link && `Tiến độ học ở Crouse English, lưu ngày ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}.\nMở ${origin}${CARRY_PATH}, chọn “Mở tệp” rồi chọn tệp này. Hoặc mở link dưới đây:\n\n${link}\n`;
}

const PACKED = /#([cp])([0-9a-z]{7})([\w-]+)/;
/** The link in what was given, at this address; "" when there is none. */
export const linkIn = (given: string, origin: string): string => {
  const packed = PACKED.exec(given);
  return packed ? `${origin}${CARRY_PATH}${packed[0]}` : "";
};

/** Reads a link, what follows its "#", a file, or a message with the link in it; null when it is not whole or not ours. */
export async function readCarried(given: string): Promise<Carried | null> {
  const [, how, sum, letters] = PACKED.exec(given) ?? [];
  if (!letters) return null;
  try {
    const packed = fromLetters(letters);
    const bytes = how === PLAIN ? packed : await through(packed, new DecompressionStream("deflate"));
    if (sumOf(bytes) !== sum) return null;
    const all = parsed(new TextDecoder().decode(bytes));
    return isRecord(all) && all.v === VERSION ? carriedFrom(all.main, undefined, all.parts, all.own, all.seen, all.plan) : null;
  } catch {
    return null;
  }
}

/** Puts these in the place of what is saved, all or nothing. */
function put(values: Record<string, string | null>): boolean {
  const before = new Map<string, string | null>();
  const set = (key: string, value: string | null) => (value === null ? window.localStorage.removeItem(key) : window.localStorage.setItem(key, value));
  try {
    for (const [key, value] of Object.entries(values)) {
      before.set(key, window.localStorage.getItem(key));
      set(key, value);
    }
    return true;
  } catch {
    // no room: what was there took less, and fits again once the rest is gone
    try {
      for (const key of before.keys()) window.localStorage.removeItem(key);
      before.forEach((value, key) => set(key, value));
    } catch {
      // storage unavailable: nothing was written either
    }
    return false;
  }
}

const NOTHING = "{}";
const unlessEmpty = (raw: string): string | null => (raw === NOTHING ? null : raw);

/** All that is saved here of a learner, in one text. */
const whole = (): string => JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, window.localStorage.getItem(k)])));

/** The learner carried here takes the place of this device's; false, and nothing changed, when it cannot be saved. */
export function choose(c: Carried): boolean {
  try {
    return put({
      [REPLACED_KEY]: learnerHere() && whole(),
      [PARTS_KEY]: JSON.stringify(partsCopy(c.state)),
      [OWN_KEY]: unlessEmpty(c.own),
      [SEEN_KEY]: unlessEmpty(c.seen),
      [PLAN_KEY]: c.plan,
      "ce:session:v1": null,
      [REVIEW_KEY]: JSON.stringify(reviewCopy(c.state)),
      // last: another tab reads everything again when this one changes
      [STORAGE_KEY]: JSON.stringify(savedState(c.state)),
    });
  } catch {
    return false;
  }
}

const oldValues = (): Record<string, string | null> | null => {
  try {
    const old = parsed(window.localStorage.getItem(REPLACED_KEY));
    return isRecord(old) ? Object.fromEntries(KEYS.map((k) => [k, typeof old[k] === "string" ? old[k] : null])) : null;
  } catch {
    return null;
  }
};

/** Who was here before, when another learner has taken their place. */
export function replaced(): Carried | null {
  const old = oldValues();
  return old && carriedAt((k) => old[k]);
}

/** The one replaced comes back as they were, and the other is kept in their place: what they learned since is not lost. */
export function putBack(): boolean {
  const old = oldValues();
  try {
    return old !== null && put({ [REPLACED_KEY]: whole(), ...old });
  } catch {
    return false;
  }
}

/** Whether both have learned exactly the same. */
export const sameLearner = (a: ProgressState, b: ProgressState): boolean => [savedState, partsCopy].every((of) => JSON.stringify(of(a)) === JSON.stringify(of(b)));

/** A link of this length still goes through every messenger; from about the second week on it is longer. */
const LONGEST_LINK = 2000;
/** What the phone's own "share" is given: the link, a file when the link is long, or nothing where there is no such thing. */
export const sendAs = (length: number, can: { share: boolean; files: boolean }): "link" | "file" | "copy" => (!can.share ? "copy" : length > LONGEST_LINK && can.files ? "file" : "link");

export interface Summary {
  days: number;
  words: number;
  /** when they last studied */
  last: string | null;
}

/** Fewer days and fewer words than the other: hardly the one to go on with. */
export const isBehind = (a: Summary, b: Summary): boolean => a.days <= b.days && a.words <= b.words && (a.days < b.days || a.words < b.words);

export function summaryOf(state: ProgressState, today: string): Summary {
  const day = state.streak.lastDay;
  const last = day === null ? null : day === today ? "hôm nay" : day === addDays(today, -1) ? "hôm qua" : `ngày ${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;
  return { days: daysStudied(state), words: Object.keys(state.srs).length, last };
}
