import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { exerciseMeaning } from "@/content/meanings";
import { PLACEMENT_QUESTIONS } from "@/content/placement";
import type { Exercise } from "@/content/types";

/*
 * A question tests English only as long as its right option cannot be told by its looks. Every rule here is about the
 * way the options are written, never about their English.
 */
interface Choice { id: string; bank: string; options: string[]; answer: number }

const withOptions = (bank: string, xs: readonly { id: string }[]): Choice[] =>
  xs.flatMap((x) => ("options" in x && "answer" in x ? [{ id: x.id, bank, options: x.options as string[], answer: x.answer as number }] : []));

const open = COURSES.filter((c) => c.status === "open");
const lessons = open.flatMap((c) => c.modules.flatMap((m) => m.lessons).filter((l) => !l.review && !l.final).map((l) => ({ level: c.goal === "phat-am" ? "IPA" : c.level, l })));
const inLessons: { level: string; type: string; x: Exercise }[] = lessons.flatMap(({ level, l }) =>
  l.steps.flatMap((s) => (s.type === "exercise" ? s.items.map((x) => ({ level, type: "exercise", x })) : s.type === "reading" || s.type === "dialogue" ? (s.questions ?? []).map((x) => ({ level, type: s.type as string, x })) : [])),
);
const finals = open.flatMap((c) => (c.finalTest ?? []).map((x) => ({ level: c.slug, type: "final", x })));
const tests: Choice[] = [
  ...["A1", "A2", "B1", "B2", "C1"].flatMap((l) => withOptions(`placement ${l}`, PLACEMENT_QUESTIONS.filter((q) => q.level === l))),
  ...open.flatMap((c) => withOptions(`final ${c.slug}`, c.finalTest ?? [])),
];
const lessonChoices: Choice[] = inLessons.flatMap(({ level, type, x }) => withOptions(`${type} ${level}`, [x]));

/** Left as they are: nine that the free games ask as well, three whose length comes from the word itself. */
const LEFT = new Set(["a1-n15-1", "a1-n18-1", "a2-5-2", "a2-n10-2", "b1-n04-1", "b1-n14-1", "b1-n15-1", "b2-n17-2", "c1-n03-2", "a1-n20-2", "a1-n22-1", "pa-n05-4"]);

/** the right option is longer than every other one by a sixth, and by three letters or more: seen at a glance */
const standsOut = ({ options, answer }: Choice) => {
  const right = options[answer].length;
  const other = Math.max(...options.filter((_, i) => i !== answer).map((o) => o.length));
  return right >= other * 1.15 && right - other >= 3;
};

describe("the right option does not give itself away", () => {
  it("is never much longer than all the others", () => {
    expect([...tests, ...lessonChoices].filter((x) => !LEFT.has(x.id) && standsOut(x)).map((x) => x.id)).toEqual([]);
  });

  it("is the longest in no more than two questions of five of a test: taking the longest is no better than guessing", () => {
    const banks = [...new Set(tests.map((x) => x.bank))];
    const share = (bank: string) => {
      const xs = tests.filter((x) => x.bank === bank);
      const hits = xs.reduce((n, x) => {
        const most = Math.max(...x.options.map((o) => o.length));
        return n + (x.options[x.answer].length === most ? 1 / x.options.filter((o) => o.length === most).length : 0);
      }, 0);
      return hits / xs.length;
    };
    expect(banks.filter((b) => share(b) > 0.4)).toEqual([]);
  });
});

describe("what is said after an answer", () => {
  it("is there for every question of a lesson or a final test", () => {
    expect([...inLessons, ...finals].filter(({ x }) => !x.explain?.trim()).map(({ x }) => x.id)).toEqual([]);
  });

  it("never names an option by a letter or a place: options carry no letters and move about", () => {
    const named = /(?:[Cc]âu|[Đđ]áp án|[Ll]ựa chọn|[Ýý]) [A-D](?!\p{L})|(?:^|[.;,] )[A-D] (?:chỉ|không|đúng|sai|đánh|đổi|tuyệt|nói|là)(?!\p{L})|(?:[Cc]âu|[Ll]ựa chọn|[Đđ]áp án) (?:đầu|cuối)(?! (?:tiên|đoạn|bài))/u;
    const chosen = [...inLessons.filter((q) => q.type === "exercise"), ...finals].filter(({ x }) => "options" in x);
    expect(chosen.filter(({ x }) => named.test(x.explain ?? "")).map(({ x }) => x.id)).toEqual([]);
  });

  it("shows the right option itself in the sentence it translates", () => {
    const plain = (s: string) => s.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const wrong = [...inLessons, ...finals].filter(({ x }) => {
      const m = x.kind === "multiple-choice" ? exerciseMeaning(x.id) : undefined;
      return m && x.kind === "multiple-choice" && !plain(m.en).includes(plain(x.options[x.answer]));
    });
    expect(wrong.map(({ x }) => x.id)).toEqual([]);
  });
});
