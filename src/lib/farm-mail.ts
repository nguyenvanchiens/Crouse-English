/**
 * The mailbox by the farmhouse: one letter a day, taken in order from the letters not read yet (round again once
 * all are read). Opening it pays its gift once; its question may be answered once, a right answer paying a little more.
 */
import { LETTERS, type Letter } from "@/content/mail";

export const MAIL_KEY = "ce:mail:v1";

export interface MailState {
  /** the day of the letter in the box (YYYY-MM-DD), its id, whether it was opened, and how its question went */
  day: string;
  letter: string;
  opened: boolean;
  answered: null | boolean;
  /** the letters read, in order */
  read: string[];
}

export const emptyMail = (): MailState => ({ day: "", letter: "", opened: false, answered: null, read: [] });

const known = (id: unknown): id is string => typeof id === "string" && LETTERS.some((l) => l.id === id);

export function parseMail(v: unknown): MailState {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    day: typeof o.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.day) ? o.day : "",
    letter: known(o.letter) ? o.letter : "",
    opened: o.opened === true,
    answered: o.answered === true ? true : o.answered === false ? false : null,
    read: Array.isArray(o.read) ? [...new Set(o.read.filter(known))] : [],
  };
}

export const letterById = (id: string): Letter => LETTERS.find((l) => l.id === id) ?? LETTERS[0];

/** the next letter to come: the first not read yet, or (all read) round again in order */
export function nextLetter(read: readonly string[]): Letter {
  return LETTERS.find((l) => !read.includes(l.id)) ?? LETTERS[read.length % LETTERS.length];
}

/** the mailbox on a day: a new day brings the next letter, unopened */
export function mailOn(s: MailState, day: string): MailState {
  if (s.day === day && s.letter) return s;
  // all read once: start the round again
  const read = s.read.length >= LETTERS.length ? [] : s.read;
  return { day, letter: nextLetter(read).id, opened: false, answered: null, read };
}

/** whether a letter waits unopened today (the flag up on the box) */
export const mailWaiting = (s: MailState, day: string) => !mailOn(s, day).opened;

/** today's letter opened */
export function openMail(s: MailState, day: string): MailState {
  const t = mailOn(s, day);
  return t.opened ? t : { ...t, opened: true, read: [...t.read, t.letter] };
}

/** today's question answered (only the first answer counts) */
export function answerMail(s: MailState, day: string, pick: number): MailState {
  const t = mailOn(s, day);
  if (!t.opened || t.answered !== null) return t;
  return { ...t, answered: pick === letterById(t.letter).q.answer };
}
