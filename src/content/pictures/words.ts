import type { LessonIcon } from "./index";
import words from "./words.json";

/*
 * The pictures of the new words of A1, one sheet a lesson (tools/pictures/words.py: what each was asked for). Apart from
 * the other pictures, so that a page that shows only those does not carry this table.
 */

type Sheets = Record<string, Record<string, { src: string; cols: number; rows: number; of: string[] }>>;

/** The picture of a new word on the sheet of its lesson; null for one that no drawing shows plainly. */
export function wordPicture(course: string, lesson: string, word: string): LessonIcon | null {
  const sheet = (words as Sheets)[course]?.[lesson];
  const at = sheet?.of.indexOf(word) ?? -1;
  return at < 0 ? null : { src: sheet.src, cols: sheet.cols, rows: sheet.rows, at };
}
