import { describe, expect, it } from "vitest";
import { FINAL_SLUG } from "@/content/review";
import { getCourses, summarizeCourse } from "./content";
import { badgeShelf, badges } from "./badges";
import { courseStanding } from "./learn-path";
import { nextStep } from "./next-step";
import {
  applyDailyGoal,
  applyStudyTime,
  courseProgress,
  emptyState,
  lastDays,
  parseState,
  studySeconds,
  todayKey,
  vocabKey,
} from "./progress-core";

const at = (day: string, h = 10) => new Date(`${day}T${String(h).padStart(2, "0")}:00:00`);

describe("study time and the daily goal", () => {
  it("adds active seconds to today and keeps the slice small", () => {
    let s = applyStudyTime(emptyState(), 30, at("2026-10-20"));
    s = applyStudyTime(s, 9999, at("2026-10-20"));
    expect(studySeconds(s, "2026-10-20")).toBe(330);
    expect(applyStudyTime(s, 0, at("2026-10-20"))).toBe(s);
  });

  it("reaching the goal counts the day for the streak, once", () => {
    let s = applyDailyGoal(emptyState(), 5);
    s = applyStudyTime(s, 200, at("2026-10-20"));
    expect(s.streak.current).toBe(0);
    s = applyStudyTime(s, 100, at("2026-10-20"));
    expect(s.streak).toEqual({ current: 1, lastDay: "2026-10-20" });
    expect(s.bestStreak).toBe(1);
    s = applyStudyTime(applyStudyTime(s, 300, at("2026-10-21")), 0, at("2026-10-21"));
    expect(s.streak.current).toBe(2);
    expect(s.bestStreak).toBe(2);
  });

  it("forgets study older than the kept window", () => {
    let s = applyStudyTime(emptyState(), 60, at("2026-01-01"));
    s = applyStudyTime(s, 60, at("2026-10-20"));
    expect(Object.keys(s.study)).toEqual(["2026-10-20"]);
  });

  it("only accepts the offered goals", () => {
    expect(applyDailyGoal(emptyState(), 20).dailyGoal).toBe(20);
    expect(applyDailyGoal(emptyState(), 7).dailyGoal).toBe(10);
  });

  it("reads saved study data defensively", () => {
    const raw = JSON.stringify({ version: 1, study: { "2026-10-20": 120, bad: 5, "2026-10-21": -3 }, dailyGoal: 15, bestStreak: 4 });
    const s = parseState(raw);
    expect(s.study).toEqual({ "2026-10-20": 120 });
    expect(s.dailyGoal).toBe(15);
    expect(s.bestStreak).toBe(4);
    const old = parseState(JSON.stringify({ version: 1 }));
    expect(old.dailyGoal).toBe(10);
    expect(old.study).toEqual({});
  });

  it("lists the last days oldest first, across a month end", () => {
    expect(lastDays("2026-11-02", 3)).toEqual(["2026-10-31", "2026-11-01", "2026-11-02"]);
    expect(todayKey(at("2026-11-02"))).toBe("2026-11-02");
  });
});

describe("badges", () => {
  it("are read from what was already done, ladder by ladder", () => {
    const s = { ...emptyState(), bestStreak: 8, lessons: { "a/b": { done: true, score: 100, completedAt: "2026-10-20T00:00:00Z" } } };
    const all = badges(s);
    const got = all.filter((b) => b.earned).map((b) => b.id);
    expect(got).toEqual(expect.arrayContaining(["lessons-1", "streak-3", "streak-7"]));
    expect(got).not.toContain("streak-30");
    const { next } = badgeShelf(all);
    // one next badge per family, the first unearned rung
    expect(next.find((b) => b.id.startsWith("streak-"))?.id).toBe("streak-30");
    expect(next.find((b) => b.id.startsWith("lessons-"))?.id).toBe("lessons-10");
    expect(new Set(next.map((b) => b.id.split("-")[0])).size).toBe(next.length);
  });

  it("a lesson put behind by quick practice counts like one done in full, each lesson once", () => {
    const practised = (keys: string[], covered: boolean) => Object.fromEntries(keys.map((k) => [k, { n: 2, best: 80, at: "2026-10-20T00:00:00Z", covered }]));
    const have = (s: Partial<ReturnType<typeof emptyState>>) => badges({ ...emptyState(), ...s }).find((b) => b.id === "lessons-10")!.have;
    expect(have({ practiced: practised(["a/1", "a/2", "a/3"], true) })).toBe(3);
    expect(have({ practiced: practised(["a/1", "a/2"], true), lessons: { "a/2": { done: true, score: 90, completedAt: "2026-10-20T00:00:00Z" } } })).toBe(2);
    expect(have({ practiced: practised(["a/1"], false) })).toBe(0);
    // a level's test counts here, as it always did: a badge already shown is never taken back
    const tried = (score: number) => ({ [`a/${FINAL_SLUG}`]: { done: true, score, completedAt: "2026-10-20T00:00:00Z" } });
    expect(have({ practiced: practised(["a/1"], true), lessons: tried(55) })).toBe(2);
    expect(have({ lessons: tried(90) })).toBe(1);
  });
});

describe("course summaries", () => {
  it("keep what progress needs and drop the lesson content", async () => {
    const [course] = (await getCourses()).filter((c) => c.status === "open" && c.wordBank?.length);
    const slim = summarizeCourse(course);
    const state = {
      ...emptyState(),
      lessons: { [`${course.slug}/${course.modules[0].lessons[0].slug}`]: { done: true, score: 90, completedAt: "2026-10-20T00:00:00Z" } },
      topics: [`${course.slug}/${course.wordBank![0].id}`],
    };
    // the next lesson is the trimmed one: compare what the pages show of it
    const view = (p: ReturnType<typeof courseProgress>) => ({ ...p, nextLesson: p.nextLesson && { slug: p.nextLesson.slug, title: p.nextLesson.title } });
    expect(view(courseProgress(slim, state))).toEqual(view(courseProgress(course, state)));
    expect({ ...courseStanding(slim, state), next: null }).toEqual({ ...courseStanding(course, state), next: null, test: { ...courseStanding(slim, state).test } });
    // and what a review holds: the words due, a lesson's and those of a topic added, not those of one left out; and the
    // rest of that lesson, never asked, its own words and those of its texts
    const taught = course.modules[0].lessons[0].steps.flatMap((s) => (s.type === "vocab" ? s.words : []));
    const words = [taught, course.wordBank![0].words, course.wordBank![1].words].map((l) => vocabKey(course.slug, l[0].word));
    const due = { ...state, srs: Object.fromEntries(words.map((k) => [k, { box: 1, due: "2026-10-20" }])) };
    const { review } = nextStep([course], due, "2026-10-20")!;
    expect(review).toMatchObject({ words: 2, mistakes: 0, taught: taught.length - 1, added: 4 });
    expect(nextStep([slim], due, "2026-10-20")!.review).toEqual(review);
    // the words of the topics are the same, though the order they are learned in is known to the summary alone
    expect(nextStep([slim], due, "2026-10-20")!.bunch!.total).toBe(nextStep([course], due, "2026-10-20")!.bunch!.total);
    expect(JSON.stringify(slim).length).toBeLessThan(JSON.stringify(course).length / 5);
  });
});
