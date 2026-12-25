import { readFileSync } from "node:fs";
import { COURSES } from "@/content";
import { IN_TEXT } from "@/content/phrases";
import { packParts } from "@/lib/pack-parts";

/*
 * The reading texts of a course as a learner taps them, for whoever writes what their words mean (src/content/phrases.ts):
 *   npx vite-node --config vitest.config.ts tools/lesson-parts/gloss.ts <course> [lesson … or a .json of meanings by lesson, laid over those of the site]
 * After each word the first time it stands there, in braces, what it shows; [[…]] shows nothing and is neither a name
 * nor one of the small words of the grammar.
 */
const [course, ...rest] = process.argv.slice(process.argv.findIndex((a) => COURSES.some((x) => x.slug === a)));
for (const f of rest.filter((a) => a.endsWith(".json"))) Object.assign(IN_TEXT, JSON.parse(readFileSync(f, "utf8")));
const only = rest.filter((a) => !a.endsWith(".json"));

export const SMALL = new Set(
  ("i i'm you you're he he's she she's it it's its we we're they they're my your his her our their me him us them this that these those is isn't are aren't am was were be do does don't doesn't did " +
    "a an the and but or so of to in on at for from with by not no yes there have has had can can't when what where why how who been will won't they'll we'll i'll you'll i've we've hasn't haven't didn't weren't " +
    "wasn't couldn't i'd out goes shall going").split(" "),
);
const c = COURSES.find((x) => x.slug === course)!;
let silent = 0;
for (const l of c.modules.flatMap((m) => m.lessons)) {
  if (!l.parts || (only.length && !only.includes(l.slug))) continue;
  const seen = new Set<string>();
  console.log(`\n## ${l.slug}`);
  for (const p of packParts(c, l)!.read.glossed)
    console.log(
      p
        .map((x) => {
          if (!x.vi)
            return x.t.replace(/\p{L}+(?:['’-]\p{L}+)*/gu, (w) => (/^\p{Lu}/u.test(w) || SMALL.has(w.replace("’", "'").toLowerCase()) ? w : (silent++, `[[${w}]]`)));
          const k = x.t.toLowerCase();
          if (seen.has(k)) return x.t;
          seen.add(k);
          return `${x.t}{${x.vi}}`;
        })
        .join(""),
    );
}
console.log(`\n${silent} words say nothing`);
