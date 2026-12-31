import type { Exercise } from "@/content/types";
import { applyOrder, shuffled, type Rng } from "./test-draw";

/** The answers of the exam to "is it so in the text?" always stand in this order. */
const JUDGED: readonly string[] = ["True", "False", "They don't say", "Not in the text"];

/** A question with its options in another order, so that a second go is not answered from the place of the first. */
export function turned<T extends Exercise>(x: T, rng: Rng): T {
  if (!("options" in x) || ("inOrder" in x && x.inOrder) || x.options.every((o) => JUDGED.includes(o))) return x;
  return applyOrder(x, shuffled(x.options.map((_, i) => i), rng));
}
