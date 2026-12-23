import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import { lessonOutcome } from "./lesson-outcome";
import { exerciseKey } from "./progress-core";
import { courseExercises } from "./review-source";

const courses = (await getCourses()).filter((c) => c.status === "open");
const A1 = courses.find((c) => c.slug === "tieng-anh-a1")!;
const itemsOf = (l: ReturnType<typeof lessonsOf>[number]) => l.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));

describe("what a lesson studied in full leaves for the review", () => {
  it("is its exercises as they went the first time", () => {
    const lesson = lessonsOf(A1)[1];
    const items = itemsOf(lesson);
    const out = lessonOutcome(A1, lesson, { [items[0].id]: true, [items[1].id]: false });
    // those not answered (a draft from before answers were kept) are left out
    expect(out.exercises).toEqual([
      { key: exerciseKey(A1.slug, items[0].id), ok: true },
      { key: exerciseKey(A1.slug, items[1].id), ok: false },
    ]);
    expect(out.weak).toBeUndefined();
  });

  it("the questions about a text or a dialogue stay with it", () => {
    const lesson = lessonsOf(A1).find((l) => l.steps.some((s) => s.type === "reading"))!;
    const asked = lesson.steps.flatMap((s) => (s.type === "reading" || s.type === "dialogue" ? s.questions ?? [] : []));
    expect(asked.length).toBeGreaterThan(0);
    expect(lessonOutcome(A1, lesson, Object.fromEntries(asked.map((q) => [q.id, false]))).exercises).toEqual([]);
  });

  it("one by ear is left out where the device cannot read aloud: it was read there, and could never be asked again", () => {
    const items = lessonsOf(A1).map(itemsOf).find((l) => l.some((x) => x.kind === "listen-choose"))!;
    const lesson = lessonsOf(A1).find((l) => itemsOf(l) === items || itemsOf(l)[0]?.id === items[0].id)!;
    const wrong = Object.fromEntries(items.map((x) => [x.id, false]));
    const byEar = items.filter((x) => x.kind === "listen-choose").map((x) => exerciseKey(A1.slug, x.id));
    const keys = (tts: boolean) => lessonOutcome(A1, lesson, wrong, tts).exercises!.map((x) => x.key);
    expect(keys(true)).toHaveLength(items.length);
    expect(keys(false)).toHaveLength(items.length - byEar.length);
    expect(keys(false).filter((k) => byEar.includes(k))).toEqual([]);
  });

  it("a mistake it files is always one the review can ask, from any lesson or chapter review", () => {
    for (const c of courses) {
      const bank = new Set(Object.values(courseExercises(c)).flatMap((l) => l.items.map((x) => exerciseKey(c.slug, x.id))));
      for (const l of lessonsOf(c).filter((x) => !x.final)) {
        const out = lessonOutcome(c, l, Object.fromEntries(itemsOf(l).map((x) => [x.id, false])));
        expect(out.exercises!.filter((x) => !bank.has(x.key)), `${c.slug}/${l.slug}`).toEqual([]);
      }
    }
  });

  it("a level test leaves the chapters to go over, and none of its questions", () => {
    const test = lessonsOf(A1).find((l) => l.final)!;
    const bank = itemsOf(test);
    const size = bank.length / 4;
    const answers = Object.fromEntries([0, 1, 2, 3].flatMap((ch) => bank.slice(ch * size, ch * size + 5).map((x, i): [string, boolean] => [x.id, ch !== 1 || i < 2])));
    const out = lessonOutcome(A1, test, answers);
    expect(out).toEqual({ weak: ["on-tap-chuong-2"] });
  });
});
