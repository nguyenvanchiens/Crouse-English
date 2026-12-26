import type { TryPart } from "@/content/tries/types";

export interface Tally {
  right: number;
  answered: number;
  all: number;
  /** the parts with a wrong answer */
  weak: TryPart[];
}

/** `answers`: what was picked, by the id of its question. */
export function tally(parts: readonly TryPart[], answers: Readonly<Record<string, number>>): Tally {
  const all = parts.flatMap((p) => p.questions);
  const done = all.filter((q) => q.id in answers);
  return {
    right: done.filter((q) => answers[q.id] === q.answer).length,
    answered: done.length,
    all: all.length,
    weak: parts.filter((p) => p.questions.some((q) => q.id in answers && answers[q.id] !== q.answer)),
  };
}
