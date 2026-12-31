import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExamSet } from "./types";

/** A set whole, from its file (made by tools/exam-sets/build.ts). For the build alone: a browser gets the shelf, and the one set it opens. */
export const setOf = (slug: string): ExamSet => JSON.parse(readFileSync(join(process.cwd(), "src/content/exam-sets/data", `${slug}.json`), "utf8")) as ExamSet;
