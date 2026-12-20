/**
 * The office by the farm, as pure functions over a FarmState: each day a few work messages to answer (the same
 * all day, made from the day's date, those never answered right coming first), the replies to pick from in an
 * order of their own, and what an answer pays. A wrong reply costs nothing: it says why, and the task can be
 * answered again for less.
 */
import { MEETING, OFFICE_PAY, OFFICE_PER_DAY, OFFICE_TASKS, officeTask, type OfficeTask } from "@/content/office";
import { STAND_PARTS, STAND_PAY, STAND_QUESTIONS, STANDUPS, type StandPart, type Standup } from "@/content/standup";
import type { TalkLine } from "@/content/farm-talk";
import type { FarmState, OfficeDay } from "./farm";
import { seedOf } from "./farm-quests";
import { shuffled } from "./test-draw";

/** The day's tasks: those never answered right first, then the rest, in an order made from the day. */
export function makeOfficeDay(f: FarmState, day: string): OfficeDay {
  const rng = seedOf(`office:${day}`);
  const known = new Set(f.officeKnown);
  const fresh = shuffled(OFFICE_TASKS.filter((x) => !known.has(x.id)), rng);
  const again = shuffled(OFFICE_TASKS.filter((x) => known.has(x.id)), rng);
  // new ones before ones seen, and among each, no two of a kind while there are kinds enough
  const picks: OfficeTask[] = [];
  for (const pool of [fresh, again]) {
    for (const x of pool) if (picks.length < OFFICE_PER_DAY && !picks.some((p) => p.kind === x.kind)) picks.push(x);
    for (const x of pool) if (picks.length < OFFICE_PER_DAY && !picks.includes(x)) picks.push(x);
  }
  return { day, picks: picks.map((x) => x.id), done: {}, heard: {}, spoke: [], stand: {}, standSaid: [] };
}

/** The farm with today's office day in place (made now if it is another day's). */
export function withOffice(f: FarmState, day: string): FarmState {
  return f.office?.day === day ? f : { ...f, office: makeOfficeDay(f, day) };
}

export interface Reply extends TalkLine {
  ok: boolean;
  why?: string;
}

/** a task's three replies, in an order of their own (the same each time it is opened that day) */
export function repliesOf(task: OfficeTask, day: string): Reply[] {
  return shuffled<Reply>([{ ...task.right, ok: true }, ...task.wrong.map((w) => ({ ...w, ok: false }))], seedOf(`${day}:${task.id}`));
}

/**
 * A task answered right: on the first try (no wrong reply before it) or after one. Null when it is not one of
 * today's or was answered already. Pays coins (the caller pays them as points) and farm XP.
 */
export function answerOffice(f: FarmState, day: string, id: string, first: boolean): { farm: FarmState; coins: number; xp: number } | null {
  const g = withOffice(f, day);
  const o = g.office!;
  if (!o.picks.includes(id) || o.done[id] || !officeTask(id)) return null;
  const pay = first ? OFFICE_PAY.first : OFFICE_PAY.later;
  return {
    farm: {
      ...g,
      xp: g.xp + pay.xp,
      office: { ...o, done: { ...o.done, [id]: first ? "first" : "later" } },
      officeKnown: g.officeKnown.includes(id) ? g.officeKnown : [...g.officeKnown, id],
    },
    coins: pay.coins,
    xp: pay.xp,
  };
}

/* ---- the meeting room */

/** a line of the office's English, by a key that names it: a task's message or its right reply */
const LINES: { key: string; line: TalkLine }[] = OFFICE_TASKS.flatMap((t) => [
  { key: `${t.id}:msg`, line: t.msg },
  { key: `${t.id}:right`, line: t.right },
]);
/** small words not worth a blank: hearing them right says little */
const SMALL = new Set("the a an and or but to of in on at for with this that it is are was be can could would will you your i we our my me us its it's i'm i'll we'll let's just".split(" "));
const bare = (w: string) => w.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "");
/** the words of a line worth hearing: four letters or more, not a small word, not a name in code */
const keyWords = (en: string) => en.split(/\s+/).map((w, i) => ({ i, w: bare(w) })).filter(({ w }) => w.length >= 4 && !SMALL.has(w) && /^[a-z']+$/.test(w));

export interface ListenItem {
  key: string;
  line: TalkLine;
  /** the line's words, as written */
  words: string[];
  /** which word is hidden */
  blank: number;
  answer: string;
  /** four words to pick from, the answer among them */
  options: string[];
}

/** today's lines to hear: each with one word hidden, and four to pick from (the others from the office's lines) */
export function listenItems(day: string): ListenItem[] {
  const rng = seedOf(`listen:${day}`);
  const pool = [...new Set(LINES.flatMap((l) => keyWords(l.line.en).map((k) => k.w)))];
  return shuffled(LINES.filter((l) => keyWords(l.line.en).length > 0), rng)
    .slice(0, MEETING.listen)
    .map(({ key, line }) => {
      const words = line.en.split(/\s+/);
      const keys = keyWords(line.en);
      const pick = keys[Math.floor(rng() * keys.length)];
      const near = shuffled(pool.filter((w) => w !== pick.w && Math.abs(w.length - pick.w.length) <= 2), rng).slice(0, 3);
      return { key, line, words, blank: pick.i, answer: pick.w, options: shuffled([pick.w, ...near], rng) };
    });
}

/** today's replies to say out loud: short right replies, twelve words at most */
export function speakItems(day: string): { key: string; line: TalkLine }[] {
  const pool = LINES.filter((l) => l.key.endsWith(":right") && l.line.en.split(/\s+/).length <= 12);
  return shuffled(pool, seedOf(`speak:${day}`)).slice(0, MEETING.speak);
}

/** a line heard right: on the first pick or after a miss. Null when it is not one of today's or was done. */
export function answerListen(f: FarmState, day: string, key: string, first: boolean): { farm: FarmState; coins: number; xp: number } | null {
  const g = withOffice(f, day);
  const o = g.office!;
  if (o.heard[key] || !listenItems(day).some((x) => x.key === key)) return null;
  const pay = first ? MEETING.pay.listenFirst : MEETING.pay.listenLater;
  return { farm: { ...g, xp: g.xp + pay.xp, office: { ...o, heard: { ...o.heard, [key]: first ? "first" : "later" } } }, coins: pay.coins, xp: pay.xp };
}

/** a reply said: heard by the browser, or said where it cannot listen (self) and marked done, for less */
export function answerSpeak(f: FarmState, day: string, key: string, self: boolean): { farm: FarmState; coins: number; xp: number } | null {
  const g = withOffice(f, day);
  const o = g.office!;
  if (o.spoke.includes(key) || !speakItems(day).some((x) => x.key === key)) return null;
  const pay = self ? MEETING.pay.speakSelf : MEETING.pay.speak;
  return { farm: { ...g, xp: g.xp + pay.xp, office: { ...o, spoke: [...o.spoke, key] } }, coins: pay.coins, xp: pay.xp };
}

/** how many of the meeting room's lines are still to do today */
export const meetingLeft = (f: FarmState, day: string) =>
  f.office?.day === day ? MEETING.listen - Object.keys(f.office.heard).length + MEETING.speak - f.office.spoke.length : MEETING.listen + MEETING.speak;


/** how many of today's tasks are still to answer */
export const officeLeft = (f: FarmState, day: string) => (f.office?.day === day ? f.office.picks.filter((id) => !f.office!.done[id]).length : OFFICE_PER_DAY);

/* ---- the daily stand-up */

/** days since 1970 of a "YYYY-MM-DD" day: the stand-ups go round in turn, none again before all have come */
const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) || 0;

/** the day's stand-up */
export const standupOf = (day: string): Standup => STANDUPS[((dayNumber(day) % STANDUPS.length) + STANDUPS.length) % STANDUPS.length];

/** what the team lead asks for a part, the same all day */
export const standQuestion = (day: string, part: StandPart) => {
  const qs = STAND_QUESTIONS[part];
  return qs[dayNumber(day) % qs.length];
};

export interface StandChoice {
  en: string;
  ok: boolean;
  why?: string;
}

/** a part's three lines to pick from, in an order of their own (the same each time it is opened that day) */
export function standChoices(day: string, part: StandPart): StandChoice[] {
  const s = standupOf(day)[part];
  return shuffled<StandChoice>([{ en: s.right.en, ok: true }, ...s.wrong.map((w) => ({ en: w.en, ok: false, why: w.why }))], seedOf(`stand:${day}:${part}`));
}

/** a part answered right: on the first pick or after a miss. Null when answered already. */
export function answerStand(f: FarmState, day: string, part: StandPart, first: boolean): { farm: FarmState; coins: number; xp: number } | null {
  const g = withOffice(f, day);
  const o = g.office!;
  if (o.stand[part] || !STAND_PARTS.includes(part)) return null;
  const pay = first ? STAND_PAY.pickFirst : STAND_PAY.pickLater;
  return { farm: { ...g, xp: g.xp + pay.xp, office: { ...o, stand: { ...o.stand, [part]: first ? "first" : "later" } } }, coins: pay.coins, xp: pay.xp };
}

/** a part's line said out loud: heard by the browser, or said where it cannot listen (self), for less. Only once answered. */
export function sayStand(f: FarmState, day: string, part: StandPart, self: boolean): { farm: FarmState; coins: number; xp: number } | null {
  const g = withOffice(f, day);
  const o = g.office!;
  if (!o.stand[part] || o.standSaid.includes(part)) return null;
  const pay = self ? STAND_PAY.saySelf : STAND_PAY.say;
  return { farm: { ...g, xp: g.xp + pay.xp, office: { ...o, standSaid: [...o.standSaid, part] } }, coins: pay.coins, xp: pay.xp };
}

/** how many of the stand-up's parts are still to answer today */
export const standLeft = (f: FarmState, day: string) => (f.office?.day === day ? STAND_PARTS.filter((p) => !f.office!.stand[p]).length : STAND_PARTS.length);
