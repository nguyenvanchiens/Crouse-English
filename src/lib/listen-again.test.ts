import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { coursePieces } from "./lesson-pieces";
import { pieceToHear, type Piece } from "./listen-again";
import { packParts } from "./pack-parts";
import { seeded } from "./practice";
import { buildReview } from "./practice-build";
import { emptyState, lessonKey, vocabKey, type ProgressState } from "./progress-core";
import { courseWords } from "./review-source";
import { partsOf, wordBook } from "./word-book";

const courses = await getCourses();
const course = (slug: string) => courses.find((c) => c.slug === slug)!;
const A1 = course("tieng-anh-a1");
const lessons = A1.modules.flatMap((m) => m.lessons).filter((l) => l.parts);
const pieces = coursePieces(A1);
const of = (lesson: string) => pieces.filter((p) => p.lesson === lesson);
const [one, two] = lessons.map((l) => l.slug);
const key = (lesson: string) => lessonKey(A1.slug, lesson);

const studied = (marks: Record<string, string[]>): ProgressState => ({ ...emptyState(), parts: Object.fromEntries(Object.entries(marks).map(([l, m]) => [key(l), m])) });
const all = { [A1.slug]: pieces };

describe("the pieces a review can end with", () => {
  it("are the questions of the conversations and of the real people, each with the lines it is about and no other", () => {
    for (const l of lessons) {
      const { talk, hear } = packParts(A1, l)!;
      const asks = [...talk.asks.map((a) => ({ ...a, scene: talk.scene })), ...(hear?.asks ?? []).map((a) => ({ ...a, scene: hear!.scene }))];
      expect(of(l.slug).map((p) => p.exercise.id)).toEqual(asks.map((a) => a.exercise.id));
      for (const [i, p] of of(l.slug).entries()) {
        const { scene, from, to } = asks[i];
        expect(p.scene.lines).toEqual(scene.lines.slice(from, to));
        expect(p.scene.sound).toEqual({ ...scene.sound, times: scene.sound!.times.slice(from, to) });
        expect(p.scene.context).toBe(scene.context);
        expect(p.title).toBe(l.title);
        for (const at of p.scene.joins ?? []) expect(scene.joins).toContain(at + from);
      }
    }
    // some passage is made of two moments, and says so
    expect(pieces.some((p) => p.scene.joins?.length)).toBe(true);
    // the pronunciation course has them as well, a course without parts none
    expect(coursePieces(course("phat-am-ipa")).length).toBeGreaterThan(20);
    expect(coursePieces({ ...A1, modules: A1.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, parts: undefined })) })) })).toEqual([]);
  });
});

describe("the piece a review ends with", () => {
  it("comes from a part or a lesson behind the learner", () => {
    expect(pieceToHear(emptyState(), all, [])).toBeNull();
    expect(pieceToHear(studied({ [one]: ["words"] }), all, [])).toBeNull();
    expect(pieceToHear(studied({ [one]: ["words", "talk"] }), all, [])).toMatchObject({ lesson: one, of: "talk" });
    const full = { ...emptyState(), lessons: { [key(two)]: { done: true, steps: [], completedAt: "2026-12-01T00:00:00.000Z", bestScore: 90 } } } as unknown as ProgressState;
    expect(pieceToHear(full, all, [])?.lesson).toBe(two);
    const covered = { ...emptyState(), practiced: { [key(two)]: { n: 2, covered: "2026-12-01" } } } as unknown as ProgressState;
    expect(pieceToHear(covered, all, [])?.lesson).toBe(two);
  });

  it("is one never heard, before those heard in their lesson", () => {
    const s = studied({ [one]: ["words", "talk", "heard:talk", "hear", "heard:hear"], [two]: ["words", "talk", "hear", "heard:hear"] });
    expect(pieceToHear(s, all, [])).toMatchObject({ lesson: two, of: "talk" });
  });

  it("is another one each time, from the first lesson on, then the one asked the longest ago", () => {
    const s = studied({ [one]: ["words", "talk", "heard:talk"], [two]: ["words", "talk", "heard:talk"] });
    const talks = [...of(one), ...of(two)].filter((p) => p.of === "talk").map((p) => p.exercise.id);
    const seen: string[] = [];
    for (let i = 0; i < 2 * talks.length; i++) {
      const next = pieceToHear(s, all, seen)!.exercise.id;
      seen.splice(0, seen.length, ...seen.filter((x) => x !== next), next);
      expect(next, `review ${i + 1}`).toBe(talks[i % talks.length]);
    }
  });
});

describe("a review with a piece to hear", () => {
  const due = Object.fromEntries(courseWords(A1).lessons[one].map((w) => [vocabKey(A1.slug, w.w), { box: 1, due: "2026-12-20" }]));
  const state = { ...studied({ [one]: ["words", "talk", "heard:talk"] }), srs: due };
  const book = wordBook(partsOf(state, { [A1.slug]: courseWords(A1) }));
  const piece: Piece = pieceToHear(state, all, [])!;
  const review = (more: object, srs = due) => buildReview({ srs, today: "2026-12-24", tts: true, rng: seeded(1), book, ...more });

  it("asks it last, heard before it is read, and says which lesson it is from", () => {
    const plain = review({});
    const items = review({ piece });
    expect(items).toHaveLength(plain.length + 1);
    const last = items.at(-1)!;
    expect(last).toMatchObject({ kind: "scene", from: 0, to: piece.scene.lines.length, scene: piece.scene, exercise: { id: piece.exercise.id }, lesson: piece.title });
    expect("read" in last).toBe(false);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
  });

  it("is no review when there is nothing else in it", () => {
    expect(review({ piece }, {})).toEqual([]);
  });
});
