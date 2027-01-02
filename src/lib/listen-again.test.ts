import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { coursePieces } from "./lesson-pieces";
import { endedWith, piecesToHear, type Piece } from "./listen-again";
import { packParts } from "./pack-parts";
import { seeded, type Item, type Scene } from "./practice";
import { buildReview, buildSession } from "./practice-build";
import { buildPack } from "./practice-pack";
import { SESSION_SECONDS, sessionSeconds } from "./practice-time";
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
    expect(piecesToHear(emptyState(), all, [])).toEqual([]);
    expect(piecesToHear(studied({ [one]: ["words"] }), all, [])).toEqual([]);
    expect(piecesToHear(studied({ [one]: ["words", "talk"] }), all, [])[0]).toMatchObject({ lesson: one, of: "talk" });
    const full = { ...emptyState(), lessons: { [key(two)]: { done: true, steps: [], completedAt: "2026-12-01T00:00:00.000Z", bestScore: 90 } } } as unknown as ProgressState;
    expect(piecesToHear(full, all, [])[0].lesson).toBe(two);
    const covered = { ...emptyState(), practiced: { [key(two)]: { n: 2, covered: "2026-12-01" } } } as unknown as ProgressState;
    expect(piecesToHear(covered, all, [])[0].lesson).toBe(two);
  });

  it("is of no part still to come in the lesson they are at, though the lesson is behind them after two", () => {
    const at = (marks: string[], more: object = {}) => ({ ...studied({ [one]: marks }), practiced: { [key(one)]: { n: 2, covered: true } }, ...more }) as unknown as ProgressState;
    const parts = (s: ProgressState) => [...new Set(piecesToHear(s, all, []).map((p) => p.of))].sort();
    expect(parts(at(["words", "talk"]))).toEqual(["talk"]);
    expect(parts(at(["words", "talk", "hear"]))).toEqual(["hear", "talk"]);
    // the rest left for good, or the lesson behind them before it had parts
    expect(parts(at(["words", "talk", "skip"]))).toEqual(["hear", "talk"]);
    expect(parts(at(["words"], { before: [key(one)] }))).toEqual(["hear", "talk"]);
    // from A2 on real people have no part of their own: nothing would ever bring them
    const a2 = course("tieng-anh-a2");
    const theirs = coursePieces(a2).filter((p) => p.of === "hear");
    const s = { ...emptyState(), parts: { [lessonKey(a2.slug, theirs[0].lesson)]: ["words", "talk"] }, practiced: { [lessonKey(a2.slug, theirs[0].lesson)]: { n: 2, covered: true } } } as unknown as ProgressState;
    expect(piecesToHear(s, { [a2.slug]: theirs }, []).length).toBeGreaterThan(0);
  });

  it("is one never heard, before those heard in their lesson", () => {
    const s = studied({ [one]: ["words", "talk", "heard:talk", "hear", "heard:hear"], [two]: ["words", "talk", "hear", "heard:hear"] });
    expect(piecesToHear(s, all, [])[0]).toMatchObject({ lesson: two, of: "talk" });
  });

  it("is of the level they are at now, before an earlier one: the courses come latest first", () => {
    const [first, last] = pieces.map((p) => p.lesson).filter((l, i, ls) => ls.indexOf(l) === i);
    // A1's pieces stand for another course's as well, with questions of their own
    const both = { "tieng-anh-b1": pieces.map((p) => ({ ...p, exercise: { ...p.exercise, id: `b1:${p.exercise.id}` } })), [A1.slug]: pieces };
    const marks = (course: string, lesson: string, more: string[]) => ({ [lessonKey(course, lesson)]: ["words", "talk", ...more] });
    const s = { ...emptyState(), parts: { ...marks(A1.slug, first, []), ...marks("tieng-anh-b1", first, ["heard:talk"]), ...marks("tieng-anh-b1", last, []) } };
    const talks = (l: string) => of(l).filter((p) => p.of === "talk").map((p) => p.exercise.id);
    // in the course those never heard first; A1's come after both
    expect(piecesToHear(s, both, []).map((p) => p.exercise.id)).toEqual([...[...talks(last), ...talks(first)].map((id) => `b1:${id}`), ...talks(first)]);
  });

  it("may be any of those behind them, but of those asked before only the older half: not the same one again because it is short", () => {
    const s = studied({ [one]: ["words", "talk", "heard:talk"], [two]: ["words", "talk", "heard:talk"] });
    const ids = (seen: string[]) => piecesToHear(s, all, seen).map((p) => p.exercise.id);
    const talks = ids([]);
    expect(talks.length).toBeGreaterThan(3);
    const [a, b, c, ...others] = talks;
    expect(ids([c, a, b])).toEqual([...others, c, a]);
    expect(ids(talks)).toEqual(talks.slice(0, Math.ceil(talks.length / 2)));
    expect(ids([a]).at(-1)).toBe(a);
  });

  it("is another one each time, from the first lesson on, then the one asked the longest ago", () => {
    const s = studied({ [one]: ["words", "talk", "heard:talk"], [two]: ["words", "talk", "heard:talk"] });
    const talks = [...of(one), ...of(two)].filter((p) => p.of === "talk").map((p) => p.exercise.id);
    const seen: string[] = [];
    for (let i = 0; i < 2 * talks.length; i++) {
      const next = piecesToHear(s, all, seen)[0].exercise.id;
      seen.splice(0, seen.length, ...seen.filter((x) => x !== next), next);
      expect(next, `review ${i + 1}`).toBe(talks[i % talks.length]);
    }
  });
});

describe("a review with a piece to hear", () => {
  const due = Object.fromEntries(courseWords(A1).lessons[one].map((w) => [vocabKey(A1.slug, w.w), { box: 1, due: "2026-12-20" }]));
  const state = { ...studied({ [one]: ["words", "talk", "heard:talk"] }), srs: due };
  const book = wordBook(partsOf(state, { [A1.slug]: courseWords(A1) }));
  const piece: Piece = piecesToHear(state, all, [])[0];
  const review = (more: object, srs = due) => buildReview({ srs, today: "2026-12-24", tts: true, rng: seeded(1), book, ...more });

  it("asks it last, heard before it is read, and says which lesson it is from", () => {
    const plain = review({});
    const items = review({ pieces: [piece] });
    expect(items).toHaveLength(plain.length + 1);
    const last = items.at(-1)!;
    expect(last).toMatchObject({ kind: "scene", from: 0, to: piece.scene.lines.length, scene: piece.scene, exercise: { id: piece.exercise.id }, lesson: piece.title });
    expect("read" in last).toBe(false);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
  });

  /** as long as this in seconds, sound and question */
  const lasting = (seconds: number, more: Partial<Scene> = {}): Piece => ({ ...piece, exercise: { ...piece.exercise, id: `of-${seconds}` }, scene: { ...piece.scene, ...more, lines: piece.scene.lines.slice(0, 1), sound: { ...piece.scene.sound!, times: [[0, seconds - 14]] } } });

  it("takes the first one there is time for", () => {
    const left = SESSION_SECONDS - sessionSeconds(review({}));
    const last = (...pieces: Piece[]) => (review({ pieces }).at(-1) as { exercise?: { id: string } }).exercise?.id;
    expect(left).toBeGreaterThan(20);
    expect(last(lasting(left + 1), lasting(left), lasting(16))).toBe(`of-${left}`);
    // real people may take it half a minute over
    expect(last(lasting(left + 31, { real: true }), lasting(left + 30, { real: true }))).toBe(`of-${left + 30}`);
    expect(review({ pieces: [lasting(left + 31, { real: true })] })).toEqual(review({}));
  });

  it("is no review when there is nothing else in it", () => {
    expect(review({ pieces: [piece] }, {})).toEqual([]);
  });

  it("ends a chapter's practice as well, where there is time for it, and no other session of a lesson", () => {
    const chapter = buildPack(A1, "on-tap-chuong-1")!;
    const ctx = { srs: due, today: "2026-12-24", tts: true, stt: true, seen: [], sessions: 1, book };
    const plain = buildSession(chapter, { ...ctx, rng: seeded(1) });
    const items = buildSession(chapter, { ...ctx, rng: seeded(1), pieces: [piece] });
    const kinds = (xs: Item[]) => xs.map((x) => x.kind);
    expect(kinds(items).at(-1)).toBe("scene");
    // at most two exercises give way to it, and nothing else
    expect(kinds(items).filter((x) => x !== "exercise" && x !== "scene")).toEqual(kinds(plain).filter((x) => x !== "exercise"));
    expect(plain.length + 1 - items.length).toBeLessThanOrEqual(2);
    expect(items.at(-1)).toMatchObject({ exercise: { id: piece.exercise.id }, lesson: piece.title });
    expect(sessionSeconds(items)).toBeLessThanOrEqual(SESSION_SECONDS);
    const long = { ...piece, scene: { ...piece.scene, sound: { ...piece.scene.sound!, times: [[0, 200]] as [number, number][] }, lines: piece.scene.lines.slice(0, 1) } };
    expect(kinds(buildSession(chapter, { ...ctx, rng: seeded(1), pieces: [long] }))).toEqual(kinds(plain));
    const lesson = buildPack(A1, one)!;
    expect(buildSession(lesson, { ...ctx, rng: seeded(1), pieces: [piece] }).some((x) => x.kind === "scene")).toBe(false);
  });
});

describe("the question a session ended with", () => {
  it("is told apart from the lesson's own", () => {
    const { scene, exercise, title } = pieces[0];
    const at = { kind: "scene" as const, scene, from: 0, to: scene.lines.length, exercise };
    expect(endedWith([{ id: "a", ...at }, { id: "b", ...at, exercise: { ...exercise, id: "other" }, lesson: title }])).toEqual(["other"]);
  });
});
