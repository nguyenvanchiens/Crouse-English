import type { Exercise, FillBlankExercise, MultipleChoiceExercise } from "@/content/types";
import { checkFillBlank } from "./scoring";

/*
 * Questions answered as in an exam: all of them in sight at once, in any order, and marked together.
 */

export type SheetItem = MultipleChoiceExercise | FillBlankExercise;
export const isSheetItem = (x: Exercise): x is SheetItem => x.kind === "multiple-choice" || x.kind === "fill-blank";

export interface SheetState {
  /** the option picked, or what was typed, by the question's id */
  given: Record<string, number | string>;
  checked: boolean;
}
export const EMPTY_SHEET: SheetState = { given: {}, checked: false };

export const isGiven = (x: SheetItem, given: SheetState["given"]): boolean => (typeof given[x.id] === "string" ? (given[x.id] as string).trim() !== "" : given[x.id] !== undefined);
export function isRight(x: SheetItem, given: SheetState["given"]): boolean {
  const g = given[x.id];
  return x.kind === "multiple-choice" ? g === x.answer : typeof g === "string" && checkFillBlank(x.answers, g);
}
export const answerOf = (x: SheetItem): string => (x.kind === "multiple-choice" ? x.options[x.answer] : x.answers[0]);

/** Questions side by side; `list`: the options they all choose from, when they share them. */
export interface SheetGroup {
  list: string[] | null;
  items: SheetItem[];
}
/** The questions as they stand, those that share their options put together. */
export function groupsOf(items: readonly SheetItem[]): SheetGroup[] {
  const groups: SheetGroup[] = [];
  for (const x of items) {
    const list = x.kind === "multiple-choice" && x.inOrder ? x.options : null;
    const last = groups.at(-1);
    if (last && JSON.stringify(last.list) === JSON.stringify(list)) last.items.push(x);
    else groups.push({ list, items: [x] });
  }
  return groups;
}
/** Short enough to stand on the buttons themselves ("True"); longer ones are listed once, under letters. */
export const onButtons = (list: readonly string[]): boolean => list.every((o) => o.length <= 16);
export const LETTERS = "ABCDEFGH";
