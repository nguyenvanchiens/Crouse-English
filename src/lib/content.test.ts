import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { FINAL_BANK_PER_CHAPTER } from "@/content/review";
import { TAUGHT_BEFORE } from "@/content/twins";
import type { Course, Exercise, LectureStep, Lesson, Step } from "@/content/types";
import { checkCorrection } from "./scoring";
import { getAllLessonParams, getCourse, getCourses, getLesson } from "./content";

describe("content accessors", () => {
  it("finds courses and returns null for unknown slugs", async () => {
    expect((await getCourse("tieng-anh-a1"))?.title).toBeTruthy();
    expect(await getCourse("nope")).toBeNull();
    expect(await getCourses({ goal: "toeic" })).toHaveLength(1);
    expect(await getCourses({ goal: "lo-trinh" })).toHaveLength(5);
  });
  it("builds lesson context with prev/next across modules", async () => {
    const first = await getLesson("tieng-anh-a1", "chao-hoi-va-gioi-thieu");
    expect(first).toMatchObject({ index: 0, prev: null });
    expect(first?.next?.slug).toBe("gia-dinh-va-do-vat");
    const crossing = await getLesson("tieng-anh-a1", "mot-ngay-cua-toi");
    expect(crossing?.prev?.slug, "chapter 1 ends with its review").toBe("on-tap-chuong-1");
    expect(crossing?.module.id).toBe("m2");
    const last = await getLesson("tieng-anh-a1", "kiem-tra-cuoi-khoa");
    expect(last?.next).toBeNull();
    expect(last?.index).toBe((last?.total ?? 0) - 1);
    expect(await getLesson("tieng-anh-a1", "nope")).toBeNull();
    expect(await getLesson("nope", "chao-hoi-va-gioi-thieu")).toBeNull();
  });
  it("lists every lesson of the open courses for static params", async () => {
    const params = await getAllLessonParams();
    const total = COURSES.filter((c) => c.status === "open").reduce((n, c) => n + c.modules.reduce((k, m) => k + m.lessons.length, 0), 0);
    expect(params).toHaveLength(total);
  });
});

/** Written like a word of a level below, with another meaning: đặt vé, đi ngang qua, keo kiệt, đưa tin. */
const OTHER_MEANING = new Set(["tieng-anh-a2/book", "tieng-anh-a2/past", "tieng-anh-b1/mean", "tieng-anh-b1/report"]);
/** Taught again at a later level: listed as known since the level below, or another word altogether. */
const again = (course: string, word: string) => Object.values(TAUGHT_BEFORE[course] ?? {}).some((words) => words.includes(word)) || OTHER_MEANING.has(`${course}/${word}`);

/** Every exercise item a step contains: exercise items, reading questions, dialogue questions. */
function itemsOf(s: Step): Exercise[] {
  if (s.type === "exercise") return s.items;
  if (s.type === "reading") return s.questions;
  if (s.type === "dialogue") return s.questions ?? [];
  return [];
}

function checkItem(e: Exercise) {
  if (e.kind === "multiple-choice" || e.kind === "listen-choose") {
    expect(e.answer, e.id).toBeGreaterThanOrEqual(0);
    expect(e.answer, e.id).toBeLessThan(e.options.length);
    expect(e.options.length, e.id).toBeGreaterThanOrEqual(3);
    expect(e.options.length, e.id).toBeLessThanOrEqual(4);
    expect(new Set(e.options).size, `${e.id} has duplicate options`).toBe(e.options.length);
  }
  if (e.kind === "fill-blank") {
    expect(e.prompt.split("___"), e.id).toHaveLength(2);
    expect(e.answers.length, e.id).toBeGreaterThan(0);
  }
  if (e.kind === "reorder") {
    expect(e.words.length, e.id).toBeGreaterThanOrEqual(3);
    expect(e.words.length, e.id).toBeLessThanOrEqual(12);
  }
  if (e.kind === "correct") {
    expect(e.answers.length, e.id).toBeGreaterThan(0);
    expect(checkCorrection(e.answers, e.wrong), `${e.id}: the wrong sentence must not be accepted`).toBe(false);
  }
}

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const unquoted = (text: string) => text.replace(/“[^”]*”/g, " ");
/** Nobody teaches these lessons in a classroom: whoever explains has no pupils, no marking, no "in my experience". */
const NARRATOR =
  /học trò|đứng lớp|(lớp|học viên|mẹo|kinh nghiệm|lời khuyên|cách luyện) (của )?tôi(?!\p{L})|(?<!\p{L})tôi (hay|thường|luôn|vẫn|dạy|dặn|giao|khuyên|bảo|chọn|cho từ|có một (mẹo|bài)|(thấy|gặp|chưa) (các bạn|người|nhiều|lỗi|lớp|học|ai)) |(kể|nói) với tôi|hỏi tôi|chấm bài|chữa (bài|email|biên bản)/iu;
const PROMISE = /sẽ tự|tự (nhiên )?bật|không bao giờ (quên|sai|còn)|(một|hai|ba|vài|mấy) (tuần|tháng) (là|sau|thôi)|sau (một|hai|ba|vài|mấy) (tuần|tháng)|hết quên/iu;
const EXPLAINING = new Set(["body", "why", "points", "note", "explain", "tip"]);

/** Every sentence that explains something in a step, wherever it stands. */
function explanations(x: unknown, key = ""): string[] {
  if (typeof x === "string") return EXPLAINING.has(key) ? [x] : [];
  if (Array.isArray(x)) return x.flatMap((y) => explanations(y, key));
  return x && typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => explanations(v, k)) : [];
}

describe("content integrity", () => {
  it("writes Vietnamese accents as whole letters", async () => {
    // a mark stored apart from its letter ("ê" + "´") is drawn beside it by many fonts, and no search finds the word
    const files = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, () => Promise<string>> }).glob("../content/**/*.ts", { query: "?raw", import: "default" });
    const texts = await Promise.all(Object.entries(files).map(async ([file, load]) => [file, await load()] as const));
    expect(texts.length).toBeGreaterThan(150);
    const loose = texts.flatMap(([file, text]) => text.split("\n").filter((line) => line.normalize("NFC") !== line).map((line) => `${file}: ${line.trim().slice(0, 100)}`));
    expect(loose).toEqual([]);
  });
  it("explains without a teacher who does not exist", () => {
    let read = 0;
    const found: string[] = [];
    for (const c of COURSES) {
      for (const l of c.modules.flatMap((m) => m.lessons)) {
        for (const text of l.steps.flatMap((s) => explanations(s))) {
          read++;
          if (NARRATOR.test(unquoted(text))) found.push(`${c.slug}/${l.slug}: ${text.slice(0, 120)}`);
        }
      }
    }
    expect(read).toBeGreaterThan(4000);
    expect(found).toEqual([]);
  });
  it("has unique course slugs and lesson slugs per course", () => {
    expect(new Set(COURSES.map((c) => c.slug)).size).toBe(COURSES.length);
    for (const c of COURSES) {
      const slugs = c.modules.flatMap((m) => m.lessons.map((l) => l.slug));
      expect(new Set(slugs).size).toBe(slugs.length);
      expect(slugs).not.toContain("hoan-thanh");
      for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });
  it("has no lesson slug shared by two levels of the path", () => {
    const seen = new Map<string, string>();
    for (const c of COURSES.filter((x) => x.goal === "lo-trinh")) {
      for (const l of c.modules.flatMap((m) => m.lessons).filter((x) => !x.review && !x.final)) {
        expect(seen.get(l.slug), `${l.slug} is in ${seen.get(l.slug)} and ${c.slug}`).toBeUndefined();
        seen.set(l.slug, c.slug);
      }
    }
  });
  it("has at least one lesson in every course and full content in open courses", () => {
    for (const c of COURSES) {
      const lessons = c.modules.flatMap((m) => m.lessons);
      expect(lessons.length).toBeGreaterThan(0);
      if (c.status === "open") expect(lessons.every((l) => l.steps.length > 0)).toBe(true);
    }
  });
  it("has valid vocab, exercises and speaking data, with exercise ids unique everywhere", () => {
    const allIds = new Set<string>();
    for (const c of COURSES) {
      for (const l of c.modules.flatMap((m) => m.lessons)) {
        for (const s of l.steps) {
          if (s.type === "vocab") {
            for (const w of s.words) {
              expect(w.stress, `${l.slug}/${w.word}`).toBeGreaterThanOrEqual(0);
              expect(w.stress, `${l.slug}/${w.word}`).toBeLessThan(w.syllables.length);
            }
          }
          for (const e of itemsOf(s)) {
            expect(allIds.has(e.id), `duplicate exercise id ${e.id}`).toBe(false);
            allIds.add(e.id);
            checkItem(e);
          }
          if (s.type === "speaking") expect(s.sentences.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

/** Per-level size of the reading text, the writing task and the free speaking answer. */
const SPEC: Record<string, { reading: [number, number]; task: [number, number]; speak: number }> = {
  "phat-am-ipa": { reading: [50, 150], task: [15, 40], speak: 15 },
  "tieng-anh-a1": { reading: [60, 130], task: [20, 45], speak: 20 },
  "tieng-anh-a2": { reading: [100, 190], task: [35, 70], speak: 30 },
  "tieng-anh-b1": { reading: [230, 380], task: [80, 130], speak: 45 },
  "tieng-anh-b2": { reading: [400, 600], task: [140, 200], speak: 60 },
  "tieng-anh-c1": { reading: [400, 650], task: [220, 300], speak: 80 },
};

const LESSON_FILES = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, () => Promise<{ default: Lesson }>> }).glob("../content/lessons/{a1,a2,b1,b2,c1}/*.ts", {});
const slugOf = (file: string) => file.split("/").at(-1)!.replace(".ts", "");

const KINDS: Exercise["kind"][] = ["multiple-choice", "fill-blank", "reorder", "listen-choose", "correct"];

/** The format every lesson is written in: seven steps, their sizes, enough practice of every kind. */
function followsFormat(l: Lesson, course: string) {
  const spec = SPEC[course];
  const kinds = KINDS;
  expect(l.minutes).toBeGreaterThanOrEqual(15);
  expect(l.minutes).toBeLessThanOrEqual(40);
  expect(l.steps.map((s) => s.type)).toEqual(["lecture", "vocab", "dialogue", "reading", "exercise", "speaking", "task"]);
  const [lecture, vocab, dialogue, reading, exercise, speaking, task] = l.steps;

  const lec = lecture as LectureStep;
  expect(lec.blocks.length).toBeGreaterThanOrEqual(10);
  expect(lec.blocks.length).toBeLessThanOrEqual(20);
  const last = lec.blocks[lec.blocks.length - 1];
  expect(last.kind, "lecture ends with a Ghi nhớ summary").toBe("summary");
  if (last.kind === "summary") {
    expect(last.points.length).toBeGreaterThanOrEqual(3);
    expect(last.points.length).toBeLessThanOrEqual(6);
  }
  expect(lec.blocks.filter((b) => b.kind === "example").length).toBeGreaterThanOrEqual(3);
  expect(lec.blocks.some((b) => b.kind === "table")).toBe(true);
  expect(lec.blocks.filter((b) => b.kind === "mistake").length).toBeGreaterThanOrEqual(2);
  expect(lec.blocks.some((b) => b.kind === "tip")).toBe(true);
  expect(lec.blocks.filter((b) => b.kind === "habit"), "one thing to do on one's own").toHaveLength(1);
  for (const b of lec.blocks) {
    if (b.kind === "table") for (const row of b.rows) expect(row.length).toBe(b.headers.length);
    if (b.kind !== "text" && b.kind !== "tip" && b.kind !== "habit" && b.kind !== "summary") expect(JSON.stringify(b)).not.toContain("**");
    if (b.kind === "habit") {
      expect(b.body.length, "a habit is read in a moment").toBeLessThanOrEqual(340);
      expect(unquoted(b.body), "a habit speaks to the learner, not of a teacher").not.toMatch(/(?<!\p{L})tôi(?!\p{L})/iu);
      expect(unquoted(b.body), "a habit promises no result").not.toMatch(PROMISE);
    }
  }

  if (vocab.type !== "vocab") throw new Error("vocab step");
  expect(vocab.words.length).toBeGreaterThanOrEqual(6);
  expect(vocab.words.length).toBeLessThanOrEqual(8);
  for (const w of vocab.words) expect(w.word, "single-word vocab").not.toMatch(/\s/);

  if (dialogue.type !== "dialogue") throw new Error("dialogue step");
  expect(dialogue.lines.length, "dialogue length").toBeGreaterThanOrEqual(6);
  expect(dialogue.lines.length, "dialogue length").toBeLessThanOrEqual(14);
  expect(new Set(dialogue.lines.map((x) => x.speaker)), "both roles speak").toEqual(new Set(["A", "B"]));
  expect(dialogue.context.length).toBeGreaterThan(10);
  const dq = dialogue.questions ?? [];
  expect(dq.length, "dialogue comprehension questions").toBeGreaterThanOrEqual(2);
  expect(dq.length).toBeLessThanOrEqual(3);
  for (const q of dq) {
    expect(["listen-choose", "multiple-choice"]).toContain(q.kind);
    if (q.kind === "listen-choose") expect(q.question, `${q.id} asks a question about the audio`).toBeTruthy();
  }

  if (reading.type !== "reading") throw new Error("reading step");
  const n = words(reading.paragraphs.join(" "));
  expect(n, `reading length for ${course}`).toBeGreaterThanOrEqual(spec.reading[0]);
  expect(n, `reading length for ${course}`).toBeLessThanOrEqual(spec.reading[1]);
  expect(reading.questions.length).toBeGreaterThanOrEqual(4);
  expect(reading.questions.length).toBeLessThanOrEqual(6);
  for (const q of reading.questions) expect(["multiple-choice", "fill-blank"]).toContain(q.kind);
  expect(reading.glossary.length).toBeGreaterThanOrEqual(2);

  if (exercise.type !== "exercise") throw new Error("exercise step");
  expect(exercise.items).toHaveLength(14);
  for (const k of kinds) expect(exercise.items.filter((e) => e.kind === k).length, `${l.slug} needs 2 x ${k}`).toBeGreaterThanOrEqual(2);
  // most practice makes the learner produce English, not just recognise it
  const produced = exercise.items.filter((e) => e.kind === "fill-blank" || e.kind === "correct" || e.kind === "reorder").length;
  expect(produced, `${l.slug} needs 9+ fill/correct/reorder items`).toBeGreaterThanOrEqual(9);

  if (task.type !== "task") throw new Error("task step");
  expect(task.hints.length).toBeGreaterThanOrEqual(2);
  expect(task.checklist.length).toBeGreaterThanOrEqual(3);
  expect(task.checklist.length).toBeLessThanOrEqual(6);
  expect(task.minWords, `task length for ${course}`).toBeGreaterThanOrEqual(spec.task[0]);
  expect(task.minWords, `task length for ${course}`).toBeLessThanOrEqual(spec.task[1]);
  expect(words(task.model), "model answer meets its own word minimum").toBeGreaterThanOrEqual(task.minWords);

  if (speaking.type !== "speaking") throw new Error("speaking step");
  expect(speaking.sentences).toHaveLength(3);
  for (const s of speaking.sentences) expect(s.text, "spell numbers as words").not.toMatch(/\d/);
  expect(speaking.free, "free speaking question").toBeTruthy();
  expect(words(speaking.free!.model), "free speaking model length").toBeGreaterThanOrEqual(spec.speak);
}

/** British (non-rhotic) IPA: an r is only written before a vowel. */
const RHOTIC = /(ə|ː|eə|ɪə|ʊə)r(\/|\.?[ˈˌ]?[^aeiouæɑɒɔəɜɪʊʌ.ˈˌ])/;

describe("A1 to C1 path", () => {
  const path = COURSES.filter((c) => c.goal === "lo-trinh");
  const structured = COURSES.filter((c) => c.goal === "lo-trinh" || c.goal === "phat-am");
  const kinds = KINDS;

  it("has one open course per level, in order", () => {
    expect(path.map((c) => [c.slug, c.level])).toEqual([
      ["tieng-anh-a1", "A1"],
      ["tieng-anh-a2", "A2"],
      ["tieng-anh-b1", "B1"],
      ["tieng-anh-b2", "B2"],
      ["tieng-anh-c1", "C1"],
    ]);
    expect(path.every((c) => c.status === "open")).toBe(true);
  });

  it("puts the pronunciation course first as step 0", () => {
    expect(COURSES[0]).toMatchObject({ slug: "phat-am-ipa", goal: "phat-am", status: "open" });
  });

  it("does not re-teach a vocabulary word from an earlier level", () => {
    const earlier = new Map<string, string>();
    const dupes: string[] = [];
    for (const c of path) {
      const mine = c.modules.flatMap((m) => m.lessons).flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word.toLowerCase()) : [])));
      dupes.push(...mine.filter((w) => earlier.has(w) && !again(c.slug, w)).map((w) => `${c.slug}: ${w} (already in ${earlier.get(w)})`));
      for (const w of mine) earlier.set(w, c.slug);
    }
    expect(dupes).toEqual([]);
  });

  for (const c of structured) {
    const chapters = c.goal === "phat-am" ? 2 : 4;
    describe(c.slug, () => {
      const all: Lesson[] = c.modules.flatMap((m) => m.lessons);
      const regular = all.filter((l) => !l.review && !l.final);

      it(`has ${chapters} chapters of 4–6 lessons, each closed by a chapter review, then the final test`, () => {
        expect(c.modules).toHaveLength(chapters + 1);
        const final = c.modules[chapters];
        expect(final.lessons.map((l) => [l.slug, l.final])).toEqual([["kiem-tra-cuoi-khoa", true]]);
        c.modules.slice(0, chapters).forEach((m, i) => {
          expect(m.lessons.length).toBeGreaterThanOrEqual(5);
          expect(m.lessons.length).toBeLessThanOrEqual(7);
          expect(m.lessons.slice(0, -1).every((l) => !l.review)).toBe(true);
          expect(m.lessons[m.lessons.length - 1]).toMatchObject({ review: true, slug: `on-tap-chuong-${i + 1}` });
        });
      });

      it("has a final test of unseen items, written for it and covering every kind", () => {
        const course = c as Course;
        const bank = course.finalTest ?? [];
        // A1 has five more a chapter, asked the way the exam asks
        const size = FINAL_BANK_PER_CHAPTER + (c.slug === "tieng-anh-a1" ? 5 : 0);
        expect(bank).toHaveLength(size * chapters);
        // each chapter's slice has every kind, so every attempt covers every kind in every chapter
        for (let ch = 0; ch < chapters; ch++) {
          const slice = bank.slice(ch * size, (ch + 1) * size);
          for (const k of kinds) expect(slice.some((e) => e.kind === k), `chapter ${ch + 1} needs ${k}`).toBe(true);
        }
        expect(new Set(bank.map((e) => e.id)).size, "final ids").toBe(bank.length);
        const final = c.modules[chapters].lessons[0].steps[0];
        expect(final.type === "exercise" ? final.items : []).toEqual(bank);
        const lessonIds = new Set(regular.flatMap((l) => l.steps.flatMap((s) => itemsOf(s).map((e) => e.id))));
        for (const e of bank) {
          expect(lessonIds.has(e.id), `${e.id} is also a lesson item`).toBe(false);
          checkItem(e);
        }
        for (const k of kinds) expect(bank.some((e) => e.kind === k), `final test needs ${k}`).toBe(true);
        // the same question must not come back word for word from a lesson
        const prompts = new Set(regular.flatMap((l) => l.steps.flatMap((s) => itemsOf(s).map(promptOf))));
        for (const e of bank) expect(prompts.has(promptOf(e)), `${e.id} copies a lesson item`).toBe(false);
      });

      it("has no vocabulary word taught twice in the same course", () => {
        const w = regular.flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((x) => x.word.toLowerCase()) : [])));
        const dupes = w.filter((x, i) => w.indexOf(x) !== i);
        expect(dupes, `repeated vocab: ${dupes.join(", ")}`).toEqual([]);
      });

      it("writes vocabulary IPA the British way (no r before a consonant or at the end)", () => {
        const bad = regular.flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.filter((x) => RHOTIC.test(x.ipa)).map((x) => `${x.word} ${x.ipa}`) : [])));
        expect(bad).toEqual([]);
      });

      for (const r of all.filter((l) => l.review)) {
        it(`${r.slug} reviews 3 items per lesson covering every exercise kind`, () => {
          expect(r.steps.map((s) => s.type)).toEqual(["exercise"]);
          const items = r.steps[0].type === "exercise" ? r.steps[0].items : [];
          const lessonsInChapter = c.modules.find((m) => m.lessons.includes(r))!.lessons.length - 1;
          expect(items).toHaveLength(3 * lessonsInChapter);
          for (const k of kinds) expect(items.some((e) => e.kind === k), `${r.slug} needs ${k}`).toBe(true);
        });
      }

      for (const l of regular) it(`${l.slug} follows the lesson format`, () => followsFormat(l, c.slug));
    });
  }

  // a lesson written and not in its course yet is held to the same rules
  const inCourse = new Set(path.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.slug))));
  for (const [file, load] of Object.entries(LESSON_FILES).filter(([f]) => !inCourse.has(slugOf(f)))) {
    it(`${slugOf(file)} follows the lesson format before it is in its course`, async () => followsFormat((await load()).default, `tieng-anh-${file.split("/").at(-2)}`));
  }
});

function promptOf(e: Exercise): string {
  switch (e.kind) {
    case "multiple-choice":
    case "fill-blank":
      return `${e.kind}:${e.prompt}`;
    case "listen-choose":
      return `${e.kind}:${e.audioText}:${e.question ?? ""}`;
    case "reorder":
      return `${e.kind}:${e.words.join(" ")}`;
    case "correct":
      return `${e.kind}:${e.wrong}`;
  }
}

describe("word banks and self-study", () => {
  const path = COURSES.filter((c) => c.goal === "lo-trinh");

  for (const c of path) {
    it(`${c.slug} has a word bank of at least 400 words in topics of 20+`, () => {
      const topics = c.wordBank ?? [];
      expect(topics.length).toBeGreaterThanOrEqual(8);
      expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length);
      for (const t of topics) {
        expect(t.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(t.words.length, t.id).toBeGreaterThanOrEqual(20);
        for (const w of t.words) {
          // "of course": two words that are learned as one
          expect(w.word, `${t.id}: single word`).toMatch(/^[A-Za-z][A-Za-z'-]*( [a-z]+)?$/);
          expect(w.stress, `${t.id}/${w.word}`).toBeGreaterThanOrEqual(0);
          expect(w.stress, `${t.id}/${w.word}`).toBeLessThan(w.syllables.length);
          expect(w.ipa, `${t.id}/${w.word}`).toMatch(/^\/.+\/$/);
          expect(RHOTIC.test(w.ipa), `${t.id}/${w.word} ${w.ipa} is rhotic`).toBe(false);
          expect(w.meaning.length, w.word).toBeGreaterThan(0);
          expect(w.example.toLowerCase(), `${w.word}: example uses the word`).toContain(w.word.toLowerCase().slice(0, Math.max(3, w.word.length - 3)));
        }
      }
      expect(topics.reduce((n, t) => n + t.words.length, 0)).toBeGreaterThanOrEqual(400);
    });
  }

  it("never repeats a word across lessons and word banks of the whole path", () => {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    const add = (course: string, w: string, where: string) => {
      const k = w.toLowerCase();
      if (seen.has(k) && !again(course, k)) dupes.push(`${k}: ${seen.get(k)} and ${where}`);
      else if (!seen.has(k)) seen.set(k, where);
    };
    for (const c of path) {
      for (const l of c.modules.flatMap((m) => m.lessons)) for (const s of l.steps) if (s.type === "vocab") for (const w of s.words) add(c.slug, w.word, `${c.slug}/${l.slug}`);
      for (const t of c.wordBank ?? []) for (const w of t.words) add(c.slug, w.word, `${c.slug}#${t.id}`);
    }
    expect(dupes).toEqual([]);
  });

  it("lists as known since a level below only words that both that level and the later course teach", () => {
    const taughtIn = (slug: string) => {
      const c = path.find((x) => x.slug === slug)!;
      return new Set([...c.modules.flatMap((m) => m.lessons).flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words : []))), ...(c.wordBank ?? []).flatMap((t) => t.words)].map((w) => w.word.toLowerCase()));
    };
    for (const [slug, before] of Object.entries(TAUGHT_BEFORE)) {
      const here = taughtIn(slug);
      const listed = Object.values(before).flat();
      expect(new Set(listed).size, slug).toBe(listed.length);
      for (const [level, words] of Object.entries(before)) {
        const there = taughtIn(level);
        expect(words.filter((w) => !here.has(w)), `${slug}: not taught there`).toEqual([]);
        expect(words.filter((w) => !there.has(w)), `${slug}: not taught at ${level}`).toEqual([]);
      }
    }
  });

  for (const c of COURSES.filter((x) => x.goal === "lo-trinh" || x.goal === "phat-am")) {
    it(`${c.slug} has a self-study plan with real resources`, () => {
      const s = c.selfStudy;
      expect(s, "selfStudy").toBeTruthy();
      expect(s!.weeklyHours).toBeGreaterThan(0);
      expect(s!.routine.length).toBeGreaterThanOrEqual(3);
      expect(s!.resources.length).toBeGreaterThanOrEqual(4);
      for (const r of s!.resources) expect(r.url).toMatch(/^https:\/\//);
      expect(new Set(s!.resources.map((r) => r.kind)).size, "mixes skills").toBeGreaterThanOrEqual(3);
    });
  }
});
