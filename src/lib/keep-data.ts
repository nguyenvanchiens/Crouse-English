import { isGamePage } from "./game-pages";
import type { ProgressState } from "./progress-core";

/** How many sessions, lessons and tests the learner has finished; a game, a course joined or half a session is none. */
export const thingsFinished = ({ practiced, reviews, lessons, placement }: ProgressState): number =>
  Object.values(practiced).reduce((n, p) => n + p.n, 0) + reviews.n + Object.keys(lessons).length + (placement ? 1 : 0);

/** How much was finished when the browser was last asked, since this page was opened. */
let asked = 0;

/**
 * Asks the browser not to clear what is saved when the device runs out of room. It decides by itself, by how much the
 * site is used, so it is asked again after each thing more; Firefox alone would put the question to the learner.
 */
export async function askToKeep(finished: number, path: string) {
  if (finished <= asked || isGamePage(path) || /Firefox\//.test(navigator.userAgent)) return;
  asked = finished;
  try {
    await navigator.storage.persist();
  } catch {
    // a browser that cannot: everything is saved as before
  }
}
