import type { ReorderExercise } from "@/content/types";
import { checkReorder } from "./scoring";

/*
 * The other ways round a sentence can be put with the same words, for "Dịch câu này sang tiếng Anh": who follows the
 * Vietnamese and says the time first is as right as who says it last.
 */

/** Where something is asked to be done, "please" is as good at the other end: "Please close the door", "Close the door, please". */
const REQUEST = /^(?:can|could|may|open|read|show|tell|give|call|close|come|help|sit|stand|take|turn|write)\b/i;

const DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)day";
const PART = "(?:morning|afternoon|evening|night)";
const HOUR = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
/** When something happens, or how often: it stands at either end of a statement. */
const WHEN = [
  `(?:tomorrow|yesterday)(?: ${PART})?`,
  "today|tonight|(?:right )?now|at the moment",
  `this (?:${PART}|week|weekend|month|year)`,
  `(?:last|next) (?:${DAY}|night|week|weekend|month|year|summer)`,
  `every (?:${DAY}|${PART}|day|week|weekend|month|year|summer)`,
  `(?:once|twice|${HOUR} times) a (?:day|week|month|year)`,
  "in the (?:morning|afternoon|evening)|at (?:night|noon|the weekend|weekends)",
  `on (?:weekdays|weekends|${DAY}s?(?: ${PART})?)`,
  `at (?:(?:a )?(?:quarter|half|five|ten|twenty|twenty-five) (?:past|to) )?${HOUR}(?: (?:o'clock|fifteen|thirty|forty-five))?`,
].join("|");
/** Somebody or something, and what they do, in one piece: "See you on Monday" cannot begin with its day. */
const STATEMENT = "(?:(?:i|you|he|she|it|we|they|there)(?:'\\w+)?|my|your|his|her|our|their|the|an?|this|these) [^,]+?";
/** What the time belongs to is only a part of these: "My class is on Friday", "This is the phone I bought last week", "I promise to call you tonight". */
const BOUND = /\b(?:is|are|am|was|were|until|till|before|after|since|by)$|'(?:s|re|m)$|^this is\b|\b(?:that|unless|if|until|who|where|which|because|when|regarding|looking forward|promise)\b/i;

const THERE = "there(?:'s|'re| is| are| was| were| isn't| aren't| wasn't| weren't) [^,]+?";
const WHERE = "(?:in|on|at|near|next to|behind|under|opposite|in front of) (?:the|my|your|his|her|our|their|this|an?) [^,]+?";

const inOrder = (first: string, last: string) => new RegExp(`^(${first}),? (${last})([.!]?)$`, "i");
/** `body`: which of the two halves the sentence itself is. */
const ORDERS = [
  { re: inOrder(STATEMENT, WHEN), body: 1 },
  { re: inOrder(THERE, WHERE), body: 1 },
  { re: inOrder(WHEN, STATEMENT), body: 2 },
  { re: inOrder(WHERE, THERE), body: 2 },
];

/** The sentence with its time, or the place where something is, moved to its other end. */
function turned(en: string): string[] {
  const plain = en.trim().replace(/[‘’]/g, "'");
  for (const { re, body } of ORDERS) {
    const m = re.exec(plain);
    if (m && !BOUND.test(m[body])) return [`${m[2]} ${m[1]}${m[3]}`];
  }
  return [];
}

/** Whether the words are put in an order that is right: the sentence's own, or one of those that say the same. */
export const rightOrder = (x: Pick<ReorderExercise, "words" | "also">, attempt: string[]): boolean => [x.words, ...(x.also ?? [])].some((w) => checkReorder(w, attempt));

/** A sentence, then the other ways it can be said with the same words, as far as a rule can tell (the rest: build-lines.json). */
export function waysToSay(en: string): string[] {
  const [, body, end] = /^please (.+?)([.!]?)$/i.exec(en) ?? [];
  // at the end of two halves it would ask for the second; "Please find attached" is always said so
  if (body) return /,|^find attached/i.test(body) ? [en] : [en, `${body} please${end}`];
  const [, asked, mark] = /^(.+?),? please([.?!]?)$/i.exec(en) ?? [];
  if (asked) return REQUEST.test(asked) ? [en, `please ${asked}${mark}`] : [en];
  return [en, ...turned(en)];
}
