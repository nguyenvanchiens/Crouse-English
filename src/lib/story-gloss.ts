import { COURSES } from "@/content";
import { OFTEN } from "@/content/in-text/often";
import { PHRASES } from "@/content/phrases";
import type { Level } from "@/content/types";
import { glossText } from "./gloss";
import { wordsOf } from "./pack-parts";
import type { GlossPiece } from "./practice";
import { VERB_OF } from "./slip-words";

/*
 * A story cut into words that say what they mean when they are tapped: its own glossary first, then every word its
 * level and the levels below teach. Put together at build time.
 */

/** "knew" is of "know" */
const VERB_FORMS = Object.fromEntries([...VERB_OF].filter(([form, v]) => form !== v.base).map(([form, v]) => [form, v.base]));

const entries = (words: Record<string, string>) => Object.entries(words).map(([w, vi]) => ({ w, vi }));

export function storyGloss(level: Level, paragraphs: readonly string[], gloss: Record<string, string>): GlossPiece[][] {
  const course = COURSES.find((c) => c.level === level && c.goal === "lo-trinh")!;
  return glossText(
    paragraphs,
    Object.entries(gloss).map(([word, meaning]) => ({ word, meaning })),
    [...entries(PHRASES), ...entries(OFTEN), ...wordsOf(course)],
    VERB_FORMS,
  );
}

/** The smallest words of the grammar, which nobody taps. */
const SMALL = new Set(
  `i i'm you you're he he's she she's it it's its we we're they they're my your his her our their me him us them this that these those is isn't are aren't am was wasn't were weren't be been being do does
don't doesn't did didn't a an the and but or so if than then too to of in on at by for from with into out up down off over not no yes oh ah what when where why how who whom whose which can can't could couldn't will won't
would wouldn't should shouldn't shall may might must mustn't i'd you'd he'd she'd we'd they'd i'll you'll he'll she'll we'll they'll it'll i've you've we've they've that's there there's here here's let's what's who's
have has had haven't hasn't hadn't mine yours hers ours theirs myself yourself himself herself itself ourselves themselves one two three four five six seven eight nine ten as mr mrs miss dr o'clock am pm`.split(/\s+/),
);

/** The words of a text that a tap explains nothing of: neither a name nor one of the smallest words. */
export function unknownIn(level: Level, paragraphs: readonly string[], gloss: Record<string, string>): string[] {
  const seen = new Map<string, { small: boolean; word: string }>();
  for (const pieces of storyGloss(level, paragraphs, gloss)) {
    let before = "";
    for (const { t, vi } of pieces) {
      if (!vi) {
        for (const m of t.matchAll(/\p{L}+(?:['-]\p{L}+)*/gu)) {
          const word = m[0].replace(/'s$/, "");
          const low = word.toLowerCase();
          if (SMALL.has(low) || low.length < 2) continue;
          const lead = before + t.slice(0, m.index);
          // a capital inside a sentence is a name's
          const small = /^\p{Ll}/u.test(word) || (/(?:^|[.!?:]["']?\s*|["'])$/.test(lead.trimEnd()) && word !== word.toUpperCase());
          const known = seen.get(low);
          if (!known) seen.set(low, { small, word });
          else if (/^\p{Ll}/u.test(word)) known.small = true;
          else if (!small) known.small = false;
        }
      }
      before += t;
    }
  }
  return [...seen].filter(([, x]) => x.small).map(([low]) => low);
}
