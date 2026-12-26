import type { Course } from "@/content/types";
import { BUNCH, type Bunch, type NewWord } from "./bunch";
import { levelName, type StepText } from "./step-text";

/** What a session of new words is called, on every page alike, and the words offered at its start. */

/** How long one takes, by practice-time.ts: 5.1 minutes with nothing to go over, 6.5 with fifteen words known already. */
const TIME = "6 phút";

const sizeOf = (b: Bunch): number => Math.min(BUNCH, b.words.length);

export const bunchText = (b: Bunch): StepText => ({
  kicker: `Từ mới · ${levelName(b.course)}`,
  title: `${sizeOf(b)} từ mới: ${b.topic.title}`,
  note: null,
  action: `Học ${sizeOf(b)} từ · ${TIME}`,
});
/** On a link that leads to one. */
export const learnWords = (b: Bunch): string => `Học ${sizeOf(b)} từ mới`;

/** How many of a level's words by topic were met. */
export const metLine = ({ course, met, total }: { course: Course; met: number; total: number }): string => `Từ theo chủ đề của ${levelName(course)}: đã gặp ${met}/${total}`;

/** The title once it is over: `fresh` words learned, `known` ones only asked. */
export const bunchDone = (fresh: number, known: number, perfect: boolean): string => (perfect ? "Không sai câu nào!" : fresh > 0 ? `Thêm ${fresh} từ mới!` : `Đã kiểm lại ${known} từ!`);

/**
 * The eight words offered, each in its place: one that the learner knows (`known`, by key, in the order they said so)
 * gives its place to the next one to come, so nothing else moves under the thumb. Null: no word is left for that place.
 */
export function chosen(words: readonly NewWord[], known: readonly string[]): (NewWord | null)[] {
  const places: (NewWord | null)[] = words.slice(0, BUNCH);
  const rest = words.slice(BUNCH).filter((x) => !known.includes(x.key));
  const later = known.filter((k) => !places.some((x) => x?.key === k));
  let taken = 0;
  for (const k of known) {
    if (later.includes(k)) continue;
    places[places.findIndex((x) => x?.key === k)] = rest[taken++] ?? null;
  }
  return places;
}
