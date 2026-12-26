import type { Level } from "@/content/types";
import { suggestCourseSlug } from "./course-utils";
import { foldText } from "./grammar";
import { LEVEL_ORDER } from "./learn-path";

/** The levels whose words have a page of their own (/tu-vung/<slug>). */
export const bankLevels: { level: Level; slug: string }[] = LEVEL_ORDER.map((level) => ({ level, slug: suggestCourseSlug(level) }));

/** Lower case, the marks as they were typed. */
const asTyped = (s: string) => s.normalize("NFC").toLowerCase().trim();
const wordsOf = (s: string) => s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

type Spelling = (s: string) => string;

interface Sought {
  word: string;
  meaning: string;
}
interface Topic<W> {
  id: string;
  title: string;
  words: W[];
}

/** A word as it is looked for: its English and its meaning, word by word, and each of its meanings whole. */
interface Entry<W> {
  word: W;
  en: string[];
  vi: string[];
  whole: string[];
}

const entryOf = <W extends Sought>(word: W, spell: Spelling): Entry<W> => {
  const [en, vi] = [word.word, word.meaning].map((s) => wordsOf(spell(s)));
  return { word, en, vi, whole: [en.join(" "), ...word.meaning.split(/[,;()]/).map((m) => wordsOf(spell(m)).join(" "))] };
};

/**
 * An English word may be begun only. A Vietnamese syllable is short, so up to three letters it is one of its own: "bố" is
 * not in "bốn".
 */
const has = ({ en, vi }: Entry<unknown>, asked: string): boolean => en.some((t) => t.startsWith(asked)) || vi.some((t) => (asked.length <= 3 ? t === asked : t.startsWith(asked)));

/**
 * Looks for a word in topics, in English or in Vietnamese: the topics that have some like it, with those words, the word
 * itself first. The topics' words are spelled for it once, at the first search.
 */
export function wordFinder<W extends Sought>(topics: Topic<W>[]): (query: string) => Topic<W>[] {
  const spelled = new Map<Spelling, Entry<W>[][]>();
  const entries = (spell: Spelling) => {
    const made = spelled.get(spell) ?? topics.map((t) => t.words.map((w) => entryOf(w, spell)));
    spelled.set(spell, made);
    return made;
  };
  const find = (query: string, spell: Spelling): Topic<W>[] => {
    const asked = wordsOf(spell(query));
    const itself = (e: Entry<W>) => e.whole.includes(asked.join(" "));
    const found = entries(spell).flatMap((words, i) => {
      const hits = words.filter((e) => asked.every((a) => has(e, a)));
      const first = hits.filter(itself);
      return hits.length > 0 ? [{ close: first.length > 0, topic: { ...topics[i], words: [...first, ...hits.filter((e) => !itself(e))].map((e) => e.word) } }] : [];
    });
    return [...found.filter((f) => f.close), ...found.filter((f) => !f.close)].map((f) => f.topic);
  };
  return (query) => {
    if (wordsOf(query).length === 0) return [];
    // who types the marks means them, unless they are wrong
    const exact = asTyped(query) === foldText(query) ? [] : find(query, asTyped);
    return exact.length > 0 ? exact : find(query, foldText);
  };
}
