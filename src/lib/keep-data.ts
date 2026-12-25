import type { ProgressState } from "./progress-core";

/** How many sessions, lessons and tests the learner has finished; a game, a course joined or half a session is none. */
export const thingsFinished = ({ practiced, reviews, lessons, placement }: ProgressState): number =>
  Object.values(practiced).reduce((n, p) => n + p.n, 0) + reviews.n + Object.keys(lessons).length + (placement ? 1 : 0);
