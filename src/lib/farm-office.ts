/**
 * The office by the farm, as pure functions over a FarmState: each day a few work messages to answer (the same
 * all day, made from the day's date, those never answered right coming first), the replies to pick from in an
 * order of their own, and what an answer pays. A wrong reply costs nothing: it says why, and the task can be
 * answered again for less.
 */
import { OFFICE_PAY, OFFICE_PER_DAY, OFFICE_TASKS, officeTask, type OfficeTask } from "@/content/office";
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
  return { day, picks: picks.map((x) => x.id), done: {} };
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

/** how many of today's tasks are still to answer */
export const officeLeft = (f: FarmState, day: string) => (f.office?.day === day ? f.office.picks.filter((id) => !f.office!.done[id]).length : OFFICE_PER_DAY);
