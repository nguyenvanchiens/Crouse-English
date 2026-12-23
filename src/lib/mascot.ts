import type { SessionSummary } from "./practice";

/** The poses of the site's buffalo calf (src/assets/mascot). */
export type Pose = "wave" | "cheer" | "fist" | "book";

/** On the result screen: joy when most answers were right the first time, encouragement after a hard session. */
export const resultPose = (s: Pick<SessionSummary, "scored" | "accuracy">): Pose => (s.scored > 0 && s.accuracy < 60 ? "fist" : "cheer");
