import type { PracticePack } from "./practice";
import { NEW_PER_SESSION } from "./practice";
import { addDays, vocabKey, type SrsCard } from "./progress-core";

/** What a learner comes back to: the words asked again tomorrow, and the lesson's next new ones. */
export interface Tomorrow {
  again: string[];
  fresh: string[];
}

/** Read from the review cards a session has just left; at most `max` words asked again are named. */
export function tomorrowOf(pack: PracticePack, srs: Record<string, SrsCard>, today: string, max = 4): Tomorrow {
  const day = addDays(today, 1);
  const card = (w: string) => srs[vocabKey(pack.course, w)];
  const due = [...pack.words, ...pack.earlier].filter((x) => (card(x.w)?.due ?? "9999") <= day);
  return {
    again: due.slice(0, max).map((x) => x.w),
    fresh: pack.words.filter((x) => !card(x.w)).slice(0, NEW_PER_SESSION).map((x) => x.w),
  };
}
