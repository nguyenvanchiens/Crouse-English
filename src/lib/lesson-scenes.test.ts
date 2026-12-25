import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { flattenLessons } from "./course-utils";
import { lessonScenes } from "./lesson-scenes";
import { packParts } from "./pack-parts";

const A1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
const lessons = flattenLessons(A1).map((x) => x.lesson);
const lesson = (slug: string) => lessons.find((l) => l.slug === slug)!;
const questionsOf = (slug: string) => lesson(slug).steps.flatMap((s) => (s.type === "dialogue" ? (s.questions ?? []) : []));

describe("what the full lesson plays of a lesson learned by ear", () => {
  const dentist = lessonScenes(A1, lesson("thoi-gian-va-lich-hen"))!;
  const hear = dentist.hear!;

  it("is nothing in a lesson that is not", () => {
    expect(lessonScenes(A1, lesson("on-tap-chuong-1"))).toBeUndefined();
    const ipa = COURSES.find((c) => c.slug === "phat-am-ipa")!;
    expect(lessonScenes(ipa, ipa.modules[0].lessons[0])).toBeUndefined();
  });

  it("knows the lines each question is about: those it says again, else the piece it is asked after", () => {
    // d1 and d3 are heard in one line each, d2 is about the four in the middle
    expect(dentist.talk.about).toEqual({ "a1-n06-d1": [3, 4], "a1-n06-d2": [4, 8], "a1-n06-d3": [10, 11] });
    expect(dentist.talk.scene.lines[3].en).toBe("Sorry, I have a meeting on Tuesday. What about Thursday?");
    // four lines, one after another
    expect(lessonScenes(A1, lesson("nho-giup-va-khi-khong-khoe"))!.talk.about["a1-n21-d2"]).toEqual([4, 8]);
    expect(hear.about).toEqual({ "a1-n06-h1": [0, 4], "a1-n06-h2": [4, 10] });
  });

  it("has something to play again for every question of every lesson", () => {
    const learned = lessons.filter((l) => l.parts);
    expect(learned).toHaveLength(22);
    for (const l of learned) {
      const s = lessonScenes(A1, l)!;
      for (const [part, questions] of [[s.talk, questionsOf(l.slug)], [s.hear!, s.hear!.questions]] as const) {
        expect(questions.length, l.slug).toBeGreaterThan(1);
        expect(Object.keys(part.about).sort(), l.slug).toEqual(questions.map((q) => q.id).sort());
        for (const [from, to] of Object.values(part.about)) expect(from >= 0 && from < to && to <= part.scene.lines.length, `${l.slug} ${from}-${to}`).toBe(true);
      }
    }
  });

  it("brings the page the scenes, the replies and the questions about the real people, and nothing else of the short sessions", () => {
    const all = packParts(A1, lesson("thoi-gian-va-lich-hen"))!;
    expect(Object.keys(dentist).sort()).toEqual(["hear", "replies", "talk"]);
    expect(dentist.talk.scene).toEqual(all.talk.scene);
    expect(dentist.replies).toEqual(all.talk.replies);
    expect(hear).toEqual({ scene: all.hear!.scene, about: hear.about, questions: all.hear!.asks.map((a) => a.exercise) });
  });
});
