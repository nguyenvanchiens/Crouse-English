import { AT, daysOf, KINDS, seedOf } from "./kinds";
import { live, type Story } from "./sim";

/** One of the processes of run.ts: lives the learners it is asked for, one after the other. */

/** Which learner: their kind, and which of that kind. */
export interface Job {
  kind: string;
  learner: number;
}
export interface Lived extends Job {
  story: Story;
}

process.on("message", ({ kind, learner }: Job) => {
  void live(KINDS[kind], seedOf(learner), daysOf(KINDS[kind]), AT).then((story) => process.send!({ kind, learner, story } satisfies Lived));
});
// the timers of lib/review-data would keep it for some seconds more
process.on("disconnect", () => process.exit());
process.send!("ready");
