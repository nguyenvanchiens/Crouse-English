import { describe, expect, it, vi } from "vitest";
import { chapter } from "@/content/review";
import type { Course, Lesson, VocabWord } from "@/content/types";

/*
 * Lessons and word topics added to a course that people had already begun (Lesson.late, WordTopic.late): the games go on
 * drawing what they drew, and the personal plan keeps its days. Checked on the real courses, once as they are without
 * any late lesson and once with one put in the middle of A1.
 */

const words = ["zulu", "yankee", "whisky", "victor", "uniform", "tango", "sierra", "romeo"];
const word = (w: string): VocabWord => ({ word: w, ipa: "/x/", meaning: `nghĩa ${w}`, example: `This is a ${w} here.`, syllables: [w], stress: 0 });
const late: Lesson = {
  slug: "bai-them-sau",
  title: "Bài thêm sau",
  minutes: 25,
  late: true,
  steps: [
    { type: "lecture", title: "Điểm ngữ pháp thêm", blocks: [{ kind: "summary", points: ["Một điểm."] }] },
    { type: "vocab", words: words.map(word) },
    { type: "dialogue", title: "Hội thoại thêm", context: "", roles: { A: "A", B: "B" }, lines: [{ speaker: "A", en: "This is a zulu here.", vi: "Đây là zulu." }] },
    { type: "exercise", items: [{ kind: "multiple-choice", id: "late-1", prompt: "A ___ zulu.", options: ["b", "c", "d"], answer: 0 }, { kind: "fill-blank", id: "late-2", prompt: "A ___.", answers: ["x"] }] },
  ],
};

const h = vi.hoisted(() => ({ added: false }));
vi.mock("./content", async (original) => {
  const real = await original<typeof import("./content")>();
  const change = (c: Course): Course => {
    const modules = c.modules.map((m, i) => ({ ...m, lessons: m.lessons.filter((l) => !l.late), i }));
    const without: Course = {
      ...c,
      modules: modules.map(({ i, ...m }) => {
        const lessons = m.lessons.filter((l) => !l.review);
        return lessons.length === m.lessons.length ? m : chapter(i + 1, m.title, lessons);
      }),
      wordBank: c.wordBank?.filter((t) => !t.late),
    };
    if (!h.added || c.slug !== "tieng-anh-a1") return without;
    const [first, ...rest] = without.modules;
    const lessons = first.lessons.filter((l) => !l.review);
    return {
      ...without,
      modules: [chapter(1, first.title, [lessons[0], late, ...lessons.slice(1)]), ...rest],
      wordBank: [...(without.wordBank ?? []), { id: "them-sau", title: "Thêm sau", late: true, words: [word("quebec")] }],
    };
  };
  return {
    ...real,
    getCourses: async (f: Parameters<typeof real.getCourses>[0]) => (await real.getCourses(f)).map(change),
    getCourse: async (slug: string) => {
      const c = await real.getCourse(slug);
      return c && change(c);
    },
  };
});

const { getCourse } = await import("./content");
const { GAME_LEVELS, loadGameData, loadPath, loadUnit } = await import("./game-data");
const { loadPlanInput, loadReviewBank } = await import("./plan-data");

async function snapshot() {
  const paths = await Promise.all(GAME_LEVELS.map(loadPath));
  return {
    data: await Promise.all(GAME_LEVELS.map(loadGameData)),
    paths,
    units: await Promise.all(paths[0].units.map((u) => loadUnit("A1", u.slug))),
    plan: await loadPlanInput(),
    bank: await loadReviewBank(),
  };
}

describe("a lesson added to a course later", async () => {
  h.added = false;
  const before = await snapshot();
  h.added = true;
  const after = await snapshot();
  const course = (await getCourse("tieng-anh-a1"))!;

  it("is in the course, and its questions are in the chapter's review", () => {
    expect(course.modules[0].lessons.map((l) => l.slug)).toContain("bai-them-sau");
    expect(JSON.stringify(course.modules[0].lessons.find((l) => l.review))).toContain("late-1-r");
  });

  it("changes nothing the games draw from: words, sentences, blanks, the units of the path", () => {
    expect(after.data).toEqual(before.data);
    expect(after.paths).toEqual(before.paths);
    expect(after.units).toEqual(before.units);
  });

  it("changes no day of the personal plan, nor what a past day goes over", () => {
    expect(after.plan).toEqual(before.plan);
    expect(after.bank).toEqual(before.bank);
  });
});
