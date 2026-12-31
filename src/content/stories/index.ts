import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Story } from "./types";

/** A story whole, from its file (made by tools/stories/build.ts). For the build alone: a browser gets the shelf, and the one story it opens. */
export const storyOf = (slug: string): Story => JSON.parse(readFileSync(join(process.cwd(), "src/content/stories/data", `${slug}.json`), "utf8")) as Story;
