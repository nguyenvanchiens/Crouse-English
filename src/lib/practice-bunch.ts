import { apartFrom } from "./due";
import type { Item } from "./practice";
import { first, kit, spellable, type Ask, type BuildContext } from "./practice-build";
import { wordBook, type KeyedWord } from "./word-book";

/*
 * Puts together a session of new words from the word bank (which ones: bunch.ts). It opens with the words the learner
 * said they know, matched once, or with old words. Then four new words at a time: two cards, two questions, two cards,
 * two questions, and all four matched on a board, filled up with an old word. At the end each is asked a third time, in its
 * sentence, by ear or typed. So a word is met on its card and asked three times, further and further apart.
 */

/** A board has at least so many pairs. */
const LEAST = 3;
/** New words taught before they are matched, at most. */
const GROUP = 4;
/** Letters a word may have to be typed by who has just met it. */
const TYPED = 10;

type Way = "meaning" | "recall" | "listen" | "hear" | "gap" | "spell";
/** The ways to ask a word the first time and the last, by its place: the first that can be used and was not. */
const FIRST: readonly Way[] = ["meaning", "recall", "listen", "recall"];
const LAST: readonly (readonly Way[])[] = [["gap"], ["spell", "gap"], ["gap"], ["hear", "gap"]];
const ELSE: readonly Way[] = ["spell", "recall", "meaning"];

export function buildBunch({ fresh, known }: { fresh: readonly KeyedWord[]; known: readonly KeyedWord[] }, ctx: BuildContext): Item[] {
  const k = kit(ctx, ctx.book ?? wordBook([]));
  const words = fresh.map((x) => first(x, false));
  const due = apartFrom(k.due, [...fresh, ...known]);
  const used = new Map<string, Way[]>();

  /** One question on a word: the first of `ways` it was not asked in and that can be put here. */
  const ask = (x: Ask, ways: readonly Way[]): Item[] => {
    const before = used.get(x.key) ?? [];
    for (const way of [...ways, ...ELSE]) {
      if (before.includes(way) || (!ctx.tts && (way === "listen" || way === "hear"))) continue;
      const item = way === "gap" ? k.gap(x, words) : way === "spell" ? (spellable(x.word, TYPED) ? k.spell(x) : null) : k.quiz(way, x);
      if (!item) continue;
      used.set(x.key, [...before, way]);
      return [item];
    }
    return [];
  };
  /** Some words matched on one board, filled up from `spare`; those that cannot stand on it are asked by themselves. */
  const matched = (xs: readonly Ask[], spare: Ask[]): Item[] => {
    const on = k.fillBoard(xs, []);
    const enough = on.length + spare.length >= LEAST;
    const alone = enough ? xs.filter((x) => !on.includes(x)) : xs;
    return [...(enough ? [k.board(k.fillBoard(on, spare))] : []), ...alone.flatMap((x) => ask(x, ["meaning"]))];
  };

  const opening: Item[] = [];
  const mine = known.map((x) => first(x, false));
  while (mine.length > 0) opening.push(...matched(k.fillBoard([], mine), due));
  if (known.length === 0 && due.length >= LEAST) opening.push(k.board(k.fillBoard([], due)));

  const groups = words.length <= GROUP ? [words] : [words.slice(0, Math.ceil(words.length / 2)), words.slice(Math.ceil(words.length / 2))];
  const taught = groups.flatMap((group, g) => {
    // two by two, but three together
    const steps = group.length === GROUP ? [group.slice(0, 2), group.slice(2)] : [group];
    const cards = steps.flatMap((xs) => [...xs.map(k.teach), ...xs.flatMap((x) => ask(x, [FIRST[(g * GROUP + group.indexOf(x)) % FIRST.length]]))]);
    return [...cards, ...matched(group, due)];
  });
  return [...opening, ...taught, ...words.flatMap((x, i) => ask(x, LAST[i % LAST.length]))];
}
