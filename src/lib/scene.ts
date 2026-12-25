import { normalize } from "./scoring";

/*
 * A conversation or a talk to listen to: which of its lines a question is about, and which one is being said. Pure
 * functions; the sound itself is played by lib/sound.ts.
 */

/** Lines of a conversation, the first and the last of them included. */
export interface Stretch {
  from: number;
  to: number;
}

/** The lines in which `said` is heard: one, a part of one, or some one after another. Null when it is nowhere. */
export function stretchOf(lines: readonly string[], said: string): Stretch | null {
  const words = (text: string) => normalize(text).split(" ").filter(Boolean);
  const wanted = words(said);
  if (wanted.length === 0) return null;
  const all = lines.flatMap((line, i) => words(line).map((word) => ({ word, i })));
  for (let at = 0; at + wanted.length <= all.length; at++) {
    if (wanted.every((w, k) => all[at + k].word === w)) return { from: all[at].i, to: all[at + wanted.length - 1].i };
  }
  return null;
}

/** The line being said at second `t`, or said last; -1 before the first. `times`: when each line starts and ends. */
export const lineAt = (times: readonly (readonly [number, number])[], t: number): number => times.findLastIndex(([start]) => start <= t);

/** Playing one of two people: their next line from `from` on, the end when they have no more. `b`: they play the second. */
export function turnFrom(lines: readonly { b?: boolean }[], from: number, b: boolean): number {
  const at = lines.findIndex((l, i) => i >= from && (l.b === true) === b);
  return at === -1 ? lines.length : at;
}
