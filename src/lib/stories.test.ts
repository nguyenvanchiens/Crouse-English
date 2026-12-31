import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { storyOf } from "@/content/stories";
import { SHELF } from "@/content/stories/shelf";
import type { Level } from "@/content/types";
import { topicsIn } from "./bank";
import { getCourses, summarizeCourse } from "./content";
import { REVIEW_AT } from "./due";
import { lessonsOf } from "./learn-path";
import { nextStep, practiceStart } from "./next-step";
import { MARKS_OF, partsOf } from "./part-marks";
import { addDays, applyLeaveMarks, applyStoryLater, applyStoryRead, emptyState, exerciseKey, lessonKey, parseState, partsCopy, savedState, STORY_PLACE, topicKey, vocabKey, type ProgressState } from "./progress-core";
import { BUSY_REST, isRead, minutesOf, parseStoryDraft, readText, sizeText, storiesRead, storyAfter, storyBefore, storyMarks, storyNow } from "./stories";
import { faultsOf } from "./story-check";
import { courseWords } from "./review-source";
import { storyPage, storySound } from "./story-page";
import { tomorrowOf } from "./tomorrow";
import { listsOf, wordBook } from "./word-book";

const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];
const all = (await getCourses()).filter((c) => c.status === "open");
const whole = all.find((c) => c.slug === "tieng-anh-a1")!;
const courses = all.map(summarizeCourse);
const course = (level: Level) => courses.find((c) => c.goal === "lo-trinh" && c.level === level)!;
const stories = SHELF.map((s) => storyOf(s.slug));
const TODAY = "2026-12-31";
const noon = (day: string) => new Date(`${day}T12:00:00`);

/** So many lessons of a level behind the learner, the chapters' reviews between them too, and their words not waiting. */
const after = (level: Level, lessons: number): ProgressState => {
  const c = course(level);
  let left = lessons;
  const done = lessonsOf(c).filter((l) => !l.final && (l.review ? left > 0 : left-- > 0));
  return {
    ...emptyState(),
    enrolled: [c.slug],
    placement: { level, startLevel: level, score: 50, takenAt: "2026-12-01T08:00:00.000Z" },
    practiced: Object.fromEntries(done.map((l) => [lessonKey(c.slug, l.slug), { n: 5, best: 90, at: "2026-12-20T08:00:00.000Z", covered: true }])),
    bunch: { at: "2026-12-30T08:00:00.000Z", off: [] },
  };
};

describe("the stories the site has", () => {
  it("are eight a level, spread over its lessons, in the order they come", () => {
    for (const level of LEVELS) {
      const own = SHELF.filter((s) => s.level === level);
      expect(own, level).toHaveLength(8);
      expect(own.map((s) => s.after), level).toEqual([...own.map((s) => s.after)].sort((a, b) => a - b));
      const lessons = lessonsOf(course(level)).filter((l) => !l.review && !l.final).length;
      for (const s of own) expect(s.after <= lessons && s.after > 0, s.slug).toBe(true);
    }
    expect(SHELF.map((s) => s.level)).toEqual([...SHELF.map((s) => s.level)].sort());
  });

  it("have none of the faults a machine can find", () => {
    for (const s of stories) {
      const faults = faultsOf(s.slug, s.level, s.paras.map((p) => p.en), { ...s, paras: s.paras.map((p) => p.vi) }, s.source.kind === "own");
      expect(faults, s.slug).toEqual([]);
    }
  });

  it("have a recording whose name says what is in it, and none is left over", () => {
    const files = readdirSync("public/du-lieu/truyen").sort();
    expect(files).toEqual(stories.map((s) => `${s.slug}.${s.sound}.mp3`).sort());
    for (const s of stories) {
      const mp3 = readFileSync(`public${storySound(s)}`);
      expect(mp3.length, s.slug).toBe(s.bytes);
      expect(createHash("sha256").update(mp3).digest("hex").startsWith(s.sound), s.slug).toBe(true);
    }
  });

  it("know when each paragraph is read, at the pace people read", () => {
    for (const s of stories) {
      expect(s.at, s.slug).toHaveLength(s.paras.length);
      expect(s.at, s.slug).toEqual([...s.at].sort((a, b) => a - b));
      expect(s.at.at(-1)!, s.slug).toBeLessThan(s.seconds);
      const pace = (60 * SHELF.find((x) => x.slug === s.slug)!.words) / s.seconds;
      expect(pace > 80 && pace < 190, `${s.slug}: ${Math.round(pace)} words a minute`).toBe(true);
      s.paras.forEach((p, i) => {
        const seconds = (s.at[i + 1] ?? s.seconds) - s.at[i];
        // what the page adds in brackets is not said; ten seconds of music may follow the opening
        const n = p.en.replace(/\([^)]*\)/g, "").split(/\s+/).length;
        if (n > 15) expect(seconds / n > 0.2 && seconds / n < 1.3, `${s.slug}[${i}]: ${n} words in ${seconds.toFixed(1)} s`).toBe(true);
      });
    }
  });

  it("are the same on the shelf", () => {
    for (const [i, s] of stories.entries()) {
      const { slug, level, title, vi, lead, seconds } = SHELF[i];
      expect({ slug, level, title, vi, lead, seconds }).toEqual({ slug: s.slug, level: s.level, title: s.title, vi: s.vi, lead: s.lead, seconds: s.seconds });
    }
  });

  it("send a page whose text is the story's, with exercises no other has the id of", () => {
    const ids = stories.flatMap((s) => {
      const page = storyPage(s);
      expect(page.paras.map((p) => p.pieces.map((x) => x.t).join("")), s.slug).toEqual(s.paras.map((p) => p.en));
      return [...page.asks, ...page.drill].map((x) => exerciseKey(STORY_PLACE, x.id));
    });
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("the story of the day", () => {
  const first = SHELF[0];
  const at = after("A1", first.after);

  it("comes once enough lessons of its level are behind the learner", () => {
    expect(storyNow(course("A1"), after("A1", first.after - 1), TODAY)).toBeNull();
    expect(storyNow(course("A1"), at, TODAY)?.slug).toBe(first.slug);
    expect(nextStep(courses, at, TODAY)).toMatchObject({ reviewFirst: false, story: { slug: first.slug } });
    // "Luyện nhanh" stays a quick session
    expect(practiceStart(nextStep(courses, at, TODAY)!)).toMatch(/^\/luyen\//);
  });
  it("is one a day, read or put aside", () => {
    const most = after("A1", SHELF[2].after);
    const read = applyStoryRead(most, first.slug, noon(TODAY));
    expect(storyNow(course("A1"), read, TODAY)).toBeNull();
    expect(storyNow(course("A1"), read, "2027-01-01")?.slug).toBe(SHELF[1].slug);
    const later = applyStoryLater(most, first.slug, noon(TODAY));
    expect(storyNow(course("A1"), later, TODAY)).toBeNull();
    expect(storyNow(course("A1"), later, "2027-01-01")?.slug).toBe(SHELF[1].slug);
    expect(isRead(later, first.slug)).toBe(false);
    expect(storyAfter(read, first.slug)?.slug).toBe(SHELF[1].slug);
  });
  it("does not come in the course of sounds", () => {
    expect(storyNow(courses.find((c) => c.goal === "phat-am")!, at, TODAY)).toBeNull();
  });
  it("does not keep the learner from the test of their level", () => {
    // every lesson of A1 behind them with all its parts, and every word of its lists met
    const words = Object.fromEntries(listsOf(courseWords(whole)).flat().map((w) => [vocabKey(whole.slug, w.w), { box: 5, due: "2027-02-01" }]));
    const parts = Object.fromEntries(lessonsOf(whole).filter((l) => l.parts).map((l) => [lessonKey(whole.slug, l.slug), partsOf(l).flatMap((x) => [x, ...MARKS_OF[x]])]));
    const s = { ...after("A1", 99), srs: words, topics: topicsIn(whole).map((t) => topicKey(whole.slug, t.id)), parts };
    const next = nextStep(courses, s, TODAY)!;
    expect(storyNow(course("A1"), s, TODAY)).not.toBeNull();
    expect(next).toMatchObject({ reviewFirst: false, study: { kind: "test" }, story: null });
    expect(next.bunch?.now ?? false).toBe(false);
    expect(tomorrowOf({ state: s, book: wordBook([]), study: next.study, pack: null, today: TODAY, waiting: { taught: [], added: [] }, missing: false, ahead: () => null })).toMatchObject({ kind: "test" });
  });
  it("comes once a week while a review's worth of words is due, which it would not ask", () => {
    const keys = listsOf(courseWords(whole)).flat().map((w) => vocabKey(whole.slug, w.w));
    const most = after("A1", SHELF[2].after);
    // the first story read so many days ago, and right after a review
    const s = (n: number, ago: number): ProgressState => {
      const read = applyStoryRead(most, first.slug, noon(addDays(TODAY, -ago)));
      return { ...read, reviews: { ...read.reviews, run: 1 }, srs: Object.fromEntries(keys.slice(0, n).map((k) => [k, { box: 1, due: TODAY }])) };
    };
    const story = (n: number, ago: number) => nextStep(courses, s(n, ago), TODAY)!.story?.slug ?? null;
    expect(nextStep(courses, s(REVIEW_AT, 1), TODAY)!.reviewFirst).toBe(false);
    expect(story(REVIEW_AT, BUSY_REST - 1)).toBeNull();
    expect(story(REVIEW_AT, BUSY_REST)).toBe(SHELF[1].slug);
    expect(story(REVIEW_AT - 1, 1)).toBe(SHELF[1].slug);
    // and not at all while two reviews would not get through them
    const late = s(0, BUSY_REST);
    const { study } = nextStep(courses, late, TODAY)!;
    expect(storyBefore(study, late, TODAY, 2 * REVIEW_AT - 1)?.slug).toBe(SHELF[1].slug);
    expect(storyBefore(study, late, TODAY, 2 * REVIEW_AT)).toBeNull();
  });
  it("is told of the day before", () => {
    const told = tomorrowOf({ state: at, book: wordBook([]), study: nextStep(courses, at, TODAY)!.study, pack: null, today: "2026-12-30", waiting: { taught: [], added: [] }, missing: false, ahead: () => null });
    expect(told).toMatchObject({ kind: "story", story: `Đọc truyện: ${first.vi}` });
  });
});

describe("a story read", () => {
  const read = applyStoryRead(emptyState(), SHELF[0].slug, noon(TODAY));
  it("is a session and a day of study, counted once", () => {
    expect(read.streak).toMatchObject({ current: 1, lastDay: TODAY });
    expect(read.daily).toMatchObject({ day: TODAY, sessions: 1 });
    expect(applyStoryRead(read, SHELF[0].slug, noon("2027-01-01"))).toBe(read);
    expect(storiesRead(read)).toEqual({ stories: 1, words: SHELF[0].words });
    expect(readText(storiesRead(read))).toBe(`Bạn đã đọc 1 truyện, ${SHELF[0].words} từ tiếng Anh.`);
    expect(readText(storiesRead(emptyState()))).toBe("");
  });
  it("is kept with what else was done, and carried to another device", () => {
    const told = applyLeaveMarks(read, STORY_PLACE, SHELF[0].slug, ["asked", "told"]);
    const back = parseState(JSON.stringify(savedState(told)), null, JSON.stringify(partsCopy(told)));
    expect(storyMarks(back, SHELF[0].slug)).toEqual(["read", `day:${TODAY}`, "asked", "told"]);
  });
});

describe("what is said of a story, and where it was left", () => {
  it("says its size", () => {
    expect(sizeText({ ...SHELF[0], words: 1093, seconds: 396 })).toBe("1.093 từ, nghe 7 phút");
    expect(minutesOf({ seconds: 10 })).toBe(1);
  });
  it("reads the place back, and nothing broken", () => {
    expect(parseStoryDraft(JSON.stringify({ step: "ask", para: 3, asks: { i: 1 } }))).toEqual({ step: "ask", para: 3, asks: { i: 1 } });
    expect(parseStoryDraft(JSON.stringify({ step: "read", para: "x" }))).toEqual({ step: "read", para: 0 });
    for (const bad of [null, "", "{", "[]", '{"step":"end"}']) expect(parseStoryDraft(bad)).toBeNull();
  });
});
