import type { Course, LessonPart } from "@/content/types";
import type { SessionSummary } from "./practice";

/** The poses of the site's buffalo calf (src/assets/mascot). */
export type Pose =
  | "wave" | "cheer" | "fist" | "book"
  // at each part of a lesson
  | "cards" | "chat" | "listen" | "build" | "read" | "write"
  // a level reached, a course completed, something that did not work
  | "flag" | "cap" | "puzzled"
  // on its way through the levels
  | "level-a1" | "level-a2" | "level-b1" | "level-b2" | "level-c1" | "level-ipa";

/** On the result screen: joy when most answers were right the first time, encouragement after a hard session. */
export const resultPose = (s: Pick<SessionSummary, "scored" | "accuracy">): Pose => (s.scored > 0 && s.accuracy < 60 ? "fist" : "cheer");

export const PART_POSE: Record<LessonPart, Pose> = { words: "cards", talk: "chat", hear: "listen", drill: "build", read: "read", own: "write" };

/** The calf on a course's card; null for one that is no level of the way to C1 nor the pronunciation course. */
export const levelPose = ({ goal, level }: Pick<Course, "goal" | "level">): Pose | null =>
  goal === "phat-am" ? "level-ipa" : goal === "lo-trinh" ? (`level-${level.toLowerCase()}` as Pose) : null;
