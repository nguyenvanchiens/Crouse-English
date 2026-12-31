import { describe, expect, it } from "vitest";
import { SHELF } from "@/content/stories/shelf";
import type { LessonPart } from "@/content/types";
import type { Bunch } from "./bunch";
import { getCourses, outlineCourse } from "./content";
import { dueWords } from "./due";
import { lessonsOf, studyStep } from "./learn-path";
import { isScored, itemWords, seeded, type PackWord, type PracticePack } from "./practice";
import { buildReview, buildSession, sessionsBefore } from "./practice-build";
import { buildPack } from "./practice-pack";
import { addDays, CUSTOM_COURSE, emptyState, exerciseKey, lessonKey, STORY_PLACE, vocabKey, type ProgressState, type SrsCard } from "./progress-core";
import { courseWords } from "./review-source";
import { asWhole } from "./test-whole";
import { tomorrowOf } from "./tomorrow";
import { listsOf, wordBook, type Waiting } from "./word-book";

const TODAY = "2026-12-23";
const NEXT = addDays(TODAY, 1);
const courses = (await getCourses()).filter((c) => c.status === "open");
const A1 = courses.find((c) => c.slug === "tieng-anh-a1")!;
/** A course whose lessons are practised as a whole. */
const B2 = asWhole(courses.find((c) => c.slug === "tieng-anh-b2")!);
const study = lessonsOf(B2).filter((l) => !l.final);
const packOf = (lesson: string): PracticePack => buildPack(B2, lesson, courses)!;
const pack = packOf(study[2].slug);
const bookOf = (p: PracticePack) => wordBook([{ course: p.course, lists: [p.words] }, ...[A1, B2].map((c) => ({ course: c.slug, lists: listsOf(courseWords(c)) }))]);
const book = bookOf(pack);
const OLD = listsOf(courseWords(A1)).flat().map((w) => vocabKey(A1.slug, w.w));
const outline = [outlineCourse(B2)];
const covered = (upTo: number): ProgressState["practiced"] =>
  Object.fromEntries(study.slice(0, upTo).map((l, i) => [lessonKey(B2.slug, l.slug), { n: 2, best: 90, at: `2026-12-${String(i + 1).padStart(2, "0")}T08:00:00.000Z`, covered: true }]));
/** The stories put aside: what they say of the day after is in stories.test.ts. */
const noStories: ProgressState["parts"] = Object.fromEntries(SHELF.map((x) => [lessonKey(STORY_PLACE, x.slug), ["later"]]));
/** Just out of a session on the third lesson, the two before it behind the learner. */
const after = (over: Partial<ProgressState> = {}): ProgressState => ({
  ...emptyState(),
  parts: noStories,
  practiced: { ...covered(2), [lessonKey(B2.slug, pack.lesson)]: { n: 1, best: 90, at: `${TODAY}T08:00:00.000Z`, covered: false } },
  ...over,
});
const cards = (keys: string[], card: (i: number) => SrsCard): Record<string, SrsCard> => Object.fromEntries(keys.map((k, i) => [k, card(i)]));
const own = pack.words.map((w) => vocabKey(B2.slug, w.w));
const wrong = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [exerciseKey(B2.slug, `x${i}`), { box: 0, due: NEXT }]));
const none: Waiting = { taught: [], added: [] };
const read = (s: ProgressState, p: PracticePack | null = pack, waiting = none, missing = false, ahead: (reviewFirst: boolean, waiting: number) => Bunch | null = () => null) => tomorrowOf({ state: s, book, study: studyStep(outline, s), pack: p, today: TODAY, waiting, missing, ahead });
/** Words never asked, as the loader gives them. */
const never = (from: number, n: number) => OLD.slice(from, from + n).map((key) => ({ key, word: book.get(key)! }));

describe("what waits tomorrow", () => {
  describe("with new words from the word bank to come", () => {
    const topic = { id: "gia-dinh", title: "Gia đình" };
    const bunch = (n: number, now = true): Bunch => ({ now, words: Array.from({ length: n }, (_, i) => ({ key: `k/w${i}`, w: `w${i}`, course: B2.slug, topic: topic.id })), course: B2, topic, met: 0, total: 40 });
    it("they open the day, the first four by name", () => {
      expect(read(after(), pack, none, false, () => bunch(23))).toEqual({ kind: "bunch", again: [], more: 0, mistakes: 0, fresh: [], added: 0, next: null, bunch: { count: 8, topic: "Gia đình", words: ["w0", "w1", "w2", "w3"] } });
      expect(read(after(), pack, none, false, () => bunch(3))!.bunch).toEqual({ count: 3, topic: "Gia đình", words: ["w0", "w1", "w2"] });
      // also after the last level, where only reviews are left otherwise
      expect(tomorrowOf({ state: after(), book, study: { kind: "done", course: B2 }, pack: null, today: TODAY, waiting: none, missing: false, ahead: () => bunch(9) })).toMatchObject({ kind: "bunch" });
    });
    it("or follow the review that opens it: they are asked for with what waits then", () => {
      const heard: [boolean, number][] = [];
      const s = after({ srs: cards(OLD.slice(0, 24), () => ({ box: 1, due: NEXT })) });
      const told = read(s, pack, none, false, (first, waiting) => (heard.push([first, waiting]), bunch(23)));
      expect(told).toMatchObject({ kind: "review", more: 20, bunch: { count: 8 } });
      expect(heard).toEqual([[true, 24]]);
    });
    it("are not named when it is not their turn", () => {
      expect(read(after(), pack, none, false, () => bunch(23, false))).toMatchObject({ kind: "lesson", bunch: null });
    });
  });

  it("names the first of tomorrow's old words, the weakest first, whatever course they come from", () => {
    const srs = {
      ...cards(OLD.slice(0, 5), (i) => ({ box: 3 - Math.min(i, 3), due: TODAY })),
      [OLD[9]]: { box: 0, due: addDays(TODAY, 2) },
      [own[0]]: { box: 0, due: NEXT },
    };
    const t = read(after({ srs }))!;
    const w = (k: string) => book.get(k)!.w;
    expect(t.kind).toBe("lesson");
    expect(new Set(t.again.slice(0, 3))).toEqual(new Set([w(OLD[3]), w(OLD[4]), w(own[0])]));
    expect(t.again[3]).toBe(w(OLD[2]));
    expect(t.again).not.toContain(w(OLD[9]));
  });

  it("then the lesson's next new words, those sure to be taught: a word the learner adds before then may take one place", () => {
    const met = cards(own.slice(0, 3), () => ({ box: 1, due: NEXT }));
    expect(read(after({ srs: met }))!.fresh).toEqual(pack.words.slice(3, 6).map((w) => w.w));
    const many = { ...met, ...cards(OLD.slice(0, 11), () => ({ box: 1, due: NEXT })) };
    expect(read(after({ srs: many }))!.fresh).toEqual(pack.words.slice(3, 5).map((w) => w.w));
  });

  it("a review when twenty-two or more will wait, and then no new word", () => {
    const t = read(after({ srs: cards(OLD.slice(0, 24), () => ({ box: 1, due: NEXT })) }))!;
    // and what it comes before
    expect(t).toMatchObject({ kind: "review", more: 20, fresh: [], next: { title: study[2].title, part: null, text: null, same: true } });
    expect(t.again.length).toBe(4);
    // of a big pile, as many as it asks: the others wait for a later one
    expect(read(after({ srs: cards(OLD.slice(0, 50), () => ({ box: 1, due: NEXT })) }))).toMatchObject({ kind: "review", more: 26 });
    expect(read(after({ srs: cards(OLD.slice(0, 50), () => ({ box: 1, due: NEXT })), mistakes: wrong(9) }))).toMatchObject({ kind: "review", more: 22, mistakes: 4 });
    // mistakes wait too, counted apart from the words, and no more of them than are asked
    expect(read(after({ srs: cards(OLD.slice(0, 19), () => ({ box: 1, due: NEXT })), mistakes: wrong(3) }))).toMatchObject({ kind: "review", more: 15, mistakes: 3 });
    expect(read(after({ srs: cards(OLD.slice(0, 19), () => ({ box: 1, due: NEXT })), mistakes: wrong(9) }))).toMatchObject({ kind: "review", more: 15, mistakes: 4 });
    // four in a row were just done: the lesson has its turn
    expect(read(after({ srs: cards(OLD.slice(0, 40), () => ({ box: 1, due: NEXT })), reviews: { n: 4, best: 90, at: `${TODAY}T09:00:00.000Z`, run: 4 } }))!.kind).toBe("lesson");
  });

  it("words of a full lesson never asked, after the few that are due, and how many of those the learner added", () => {
    const s = after({ srs: cards(OLD.slice(0, 2), () => ({ box: 1, due: NEXT })) });
    const t = read(s, pack, { taught: never(50, 12), added: never(80, 5) })!;
    expect(new Set(t.again.slice(0, 2))).toEqual(new Set(OLD.slice(0, 2).map((k) => book.get(k)!.w)));
    expect(t.again.slice(2)).toEqual(never(50, 2).map((x) => x.word.w));
    expect(t).toMatchObject({ fresh: pack.words.slice(0, 3).map((w) => w.w), added: 1 });
    // twenty-two of them make it a review, which has room for some of the learner's own as well
    const r = read(after(), pack, { taught: never(50, 22), added: never(80, 5) })!;
    expect(r).toMatchObject({ kind: "review", more: 4, fresh: [], added: 4 });
    expect(r.again).toEqual(never(50, 4).map((x) => x.word.w));
  });

  it("the next lesson by its title, once this one is behind the learner", () => {
    const s = after({ practiced: covered(3), srs: cards(own, () => ({ box: 1, due: NEXT })) });
    const next = { title: study[3].title, part: null, text: null, same: false };
    expect(read(s)).toMatchObject({ kind: "lesson", fresh: [], next });
    // after a review as well, which has no lesson of its own
    expect(read(s, null)).toMatchObject({ kind: "lesson", next });
  });

  it("the next part of a lesson learned part by part, by the title of its text", () => {
    const [first, second] = lessonsOf(A1);
    const p = buildPack(A1, first.slug, courses)!;
    const done = (parts: LessonPart[], srs: ProgressState["srs"] = {}): ProgressState => ({
      ...emptyState(),
      parts: { [lessonKey(A1.slug, first.slug)]: parts },
      practiced: { [lessonKey(A1.slug, first.slug)]: { n: parts.length, best: 90, at: `${TODAY}T08:00:00.000Z`, covered: parts.length > 1 } },
      srs: { ...cards(p.words.map((w) => vocabKey(A1.slug, w.w)), () => ({ box: 3, due: "2027-01-05" })), ...srs },
    });
    const told = (s: ProgressState, from: PracticePack | null) => tomorrowOf({ state: s, book: bookOf(p), study: studyStep([outlineCourse(A1)], s), pack: from, today: TODAY, waiting: none, missing: false, ahead: () => null });
    const talk = { title: first.title, part: "talk", text: first.parts!.talk };
    expect(told(done(["words"]), p)).toMatchObject({ kind: "lesson", next: { ...talk, same: true } });
    // told after a review, or before one
    expect(told(done(["words"]), null)).toMatchObject({ kind: "lesson", next: { ...talk, same: false } });
    expect(told(done(["words"], cards(OLD.slice(20, 60), () => ({ box: 1, due: NEXT }))), p)).toMatchObject({ kind: "review", next: { ...talk, same: true } });
    // the last one done: the next lesson
    expect(told(done(["words", "talk", "hear", "read", "own"]), p)).toMatchObject({ kind: "lesson", next: { title: second.title, part: "words", text: null, same: false } });
    // no old word and no new one waits: the text is still to come
    expect(told(done(["words", "talk", "hear", "read"]), p)).toMatchObject({ kind: "lesson", again: [], fresh: [], added: 0, next: { part: "own", text: first.parts!.own, same: true } });
  });

  it("the chapter to go over after a test failed", () => {
    const chapter = study.find((l) => l.review)!;
    const s = after({ practiced: covered(study.length), srs: cards(own, () => ({ box: 1, due: NEXT })), tests: { [B2.slug]: { at: `${TODAY}T08:00:00.000Z`, score: 50, weak: [chapter.slug], revised: [] } } });
    expect(studyStep(outline, s)).toMatchObject({ kind: "chapter", lesson: { slug: chapter.slug } });
    expect(read(s)).toMatchObject({ kind: "lesson", next: { title: chapter.title, part: null, text: null, same: false } });
  });

  it("the level test when that is what comes next, with no word it would not ask", () => {
    const s = after({ practiced: covered(study.length), srs: cards(own, () => ({ box: 1, due: NEXT })) });
    expect(read(s)).toEqual({ kind: "test", again: [], more: 0, mistakes: 0, fresh: [], added: 0, next: null, bunch: null });
  });

  it("only mistakes, for who has nothing left to study", () => {
    const s = after({ mistakes: wrong(2) });
    expect(tomorrowOf({ state: s, book, study: { kind: "done", course: B2 }, pack: null, today: TODAY, waiting: none, missing: false, ahead: () => null })).toEqual({ kind: "review", again: [], more: 0, mistakes: 2, fresh: [], added: 0, next: null, bunch: null });
    // a lesson's session may have no place for one: none is named
    expect(read(after({ mistakes: wrong(2) }))).toMatchObject({ kind: "lesson", mistakes: 0 });
  });

  it("nothing, when nothing waits", () => {
    const met = Object.fromEntries(own.map((k) => [k, { box: 3, due: "2027-01-05" }]));
    expect(read(after({ srs: met }))).toBeNull();
  });

  it("nothing either when some old words did not load: they may come first", () => {
    const s = after({ srs: cards(OLD.slice(0, 5), () => ({ box: 1, due: NEXT })) });
    expect(read(s)).not.toBeNull();
    expect(read(s, pack, none, true)).toBeNull();
  });

  it("no word the learner added after a chapter's practice, which has no place for them", () => {
    const chapter = study.findIndex((l) => l.review);
    const p = packOf(study[chapter].slug);
    const met = cards(p.words.map((w) => vocabKey(B2.slug, w.w)), () => ({ box: 3, due: "2027-01-05" }));
    const s: ProgressState = { ...emptyState(), parts: noStories, practiced: { ...covered(chapter), [lessonKey(B2.slug, p.lesson)]: { n: 1, best: 90, at: `${TODAY}T08:00:00.000Z`, covered: false } }, srs: { ...met, ...cards(OLD.slice(0, 2), () => ({ box: 1, due: NEXT })) } };
    expect(studyStep(outline, s)).toMatchObject({ kind: "lesson", lesson: { slug: p.lesson } });
    expect(tomorrowOf({ state: s, book: bookOf(p), study: studyStep(outline, s), pack: p, today: TODAY, waiting: { taught: [], added: never(80, 5) }, missing: false, ahead: () => null })).toMatchObject({ kind: "lesson", added: 0 });
  });

  it("nor calls a word new after a chapter's practice that a full lesson has taught: it is asked with the old ones", () => {
    const chapter = study.findIndex((l) => l.review);
    const p = packOf(study[chapter].slug);
    const [one, two, three, ...rest] = p.words.map((word) => ({ key: vocabKey(B2.slug, word.w), word }));
    const s: ProgressState = { ...emptyState(), parts: noStories, practiced: { ...covered(chapter), [lessonKey(B2.slug, p.lesson)]: { n: 1, best: 90, at: `${TODAY}T08:00:00.000Z`, covered: false } }, srs: cards(rest.map((x) => x.key), () => ({ box: 3, due: "2027-01-05" })) };
    const told = tomorrowOf({ state: s, book: bookOf(p), study: studyStep(outline, s), pack: p, today: TODAY, waiting: { taught: [one, two], added: [] }, missing: false, ahead: () => null });
    expect(told).toMatchObject({ kind: "lesson", again: [one.word.w, two.word.w], fresh: [three.word.w] });
  });

  it("names an old word written like a new one of the lesson, whose turn then comes later; not when it is the lesson's last", () => {
    const twin = vocabKey(A1.slug, pack.words[0].w);
    const with2 = wordBook([{ course: B2.slug, lists: [pack.words] }, { course: A1.slug, lists: [[{ ...pack.words[0], vi: "nghĩa khác" }], ...listsOf(courseWords(A1))] }]);
    const srs = { [twin]: { box: 0, due: NEXT }, [OLD[0]]: { box: 1, due: NEXT } };
    const told = (s: ProgressState) => tomorrowOf({ state: s, book: with2, study: studyStep(outline, s), pack, today: TODAY, waiting: none, missing: false, ahead: () => null })!;
    const t = told(after({ srs }));
    expect(t.again).toEqual([pack.words[0].w, with2.get(OLD[0])!.w]);
    expect(t.fresh).toEqual(pack.words.slice(1, 4).map((w) => w.w));
    const last = told(after({ srs: { ...srs, ...cards(own.slice(1), () => ({ box: 2, due: "2027-01-05" })) } }));
    expect(last).toMatchObject({ again: [with2.get(OLD[0])!.w], fresh: [pack.words[0].w] });
    // nor when it is the last of four: the lesson teaches it too, if nothing is added before then
    const four = told(after({ srs: { ...srs, ...cards(own.slice(4), () => ({ box: 2, due: "2027-01-05" })) } }));
    expect(four).toMatchObject({ again: [with2.get(OLD[0])!.w], fresh: pack.words.slice(1, 4).map((w) => w.w) });
  });

  it("the same with a word of a full lesson never asked", () => {
    const waiting: Waiting = { taught: [{ key: vocabKey(A1.slug, pack.words[0].w), word: pack.words[0] }], added: [] };
    expect(read(after(), pack, waiting)).toMatchObject({ again: [pack.words[0].w], fresh: pack.words.slice(1, 4).map((w) => w.w) });
    const last = after({ srs: cards(own.slice(1), () => ({ box: 2, due: "2027-01-05" })) });
    expect(read(last, pack, waiting)).toMatchObject({ again: [], fresh: [pack.words[0].w] });
  });

  it("promises no word of the learner's own written like a new one of the lesson: it waits", () => {
    const twin = { key: vocabKey(CUSTOM_COURSE, pack.words[0].w), word: pack.words[0] };
    expect(read(after(), pack, { taught: [], added: [twin] })!.added).toBe(0);
  });

  it("is kept, though the learner adds a word before then: every word it names is asked the next day, every new one taught", () => {
    let checked = 0;
    const extra: PackWord = { w: "gizmo", ipa: "", vi: "món đồ nhỏ" };
    for (const lesson of [pack, packOf(study[5].slug), packOf(study[0].slug), packOf(study.find((l) => l.review)!.slug)]) {
      const words = wordBook([
        { course: lesson.course, lists: [lesson.words] },
        { course: CUSTOM_COURSE, lists: [[extra]] },
        // some of the lesson's words were taught by the course before as well
        { course: A1.slug, lists: [lesson.words.map((w) => ({ ...w, vi: `nghĩa khác ${w.w}` }))] },
        ...[A1, B2].map((c) => ({ course: c.slug, lists: listsOf(courseWords(c)) })),
      ]);
      const mine = lesson.words.map((w) => vocabKey(B2.slug, w.w));
      // every size up to a full review, then a few heaps
      for (const n of [...Array.from({ length: 24 }, (_, i) => i), 30, 45]) {
        for (const met of new Set([0, 2, 5, mine.length - 3, mine.length])) {
          const s: ProgressState = {
            ...emptyState(),
            practiced: { ...covered(study.findIndex((l) => l.slug === lesson.lesson)), [lessonKey(B2.slug, lesson.lesson)]: { n: 1, best: 90, at: `${TODAY}T08:00:00.000Z`, covered: false } },
            srs: {
              ...cards(OLD.slice(n, 2 * n), (i) => ({ box: i % 6, due: addDays(NEXT, -(i % 5)) })),
              ...cards(mine.slice(0, met), (i) => ({ box: i % 2, due: addDays(NEXT, i < 5 ? 0 : 9) })),
              ...cards(lesson.words.slice(0, (n + met) % 3).map((w) => vocabKey(A1.slug, w.w)), () => ({ box: 0, due: NEXT })),
            },
          };
          // a chapter's words were taught by its lessons, some of these done in full
          const full = lesson.review ? lesson.words.slice(met, met + ((n * 2) % 5)).map((word) => ({ key: vocabKey(B2.slug, word.w), word })) : [];
          const waiting: Waiting = { taught: [...never(OLD.length - 40, (n * 5 + met) % 19), ...full], added: never(OLD.length - 10, (n * 3 + met) % 7) };
          const old = new Set([...dueWords(s.srs, NEXT, (k) => words.get(k) !== undefined), ...waiting.taught.map((x) => x.key)]);
          // told after the lesson itself, or after a review, which does not know the lesson's words
          for (const from of [lesson, null]) {
            const t = tomorrowOf({ state: s, book: words, study: studyStep(outline, s), pack: from, today: TODAY, waiting, missing: false, ahead: () => null });
            if (!t) continue;
            // as it was, and with a word of their own that goes before the topics' ones
            for (const added of [waiting.added, [{ key: vocabKey(CUSTOM_COURSE, extra.w), word: extra }, ...waiting.added]]) {
              const common = { srs: s.srs, today: NEXT, tts: true, rng: seeded(n * 7 + met), book: words, taught: waiting.taught, added };
              const items = t.kind === "review" ? buildReview(common) : buildSession(lesson, { ...common, seen: [], stt: true, sessions: sessionsBefore(s, B2.slug, lesson.lesson) });
              const at = `${lesson.lesson}, ${n} old, ${met} met, ${added.length} added${from ? "" : ", after a review"}`;
              const asked = new Set(items.filter(isScored).flatMap(itemWords));
              const again = [...asked].filter((k) => old.has(k));
              for (const w of t.again) expect(again.map((k) => words.get(k)!.w), `${at}: ${w}`).toContain(w);
              if (t.kind === "review" && added === waiting.added) expect(again.length, at).toBe(t.again.length + t.more);
              const taught = items.flatMap((x) => (x.kind === "teach" ? [x] : []));
              expect(taught.map((x) => x.word.w), at).toEqual(expect.arrayContaining(t.fresh));
              const theirs = new Set(added.map((x) => x.key));
              expect(taught.filter((x) => theirs.has(x.key)).length, at).toBeGreaterThanOrEqual(t.added);
            }
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(400);
  }, 60_000);
});
