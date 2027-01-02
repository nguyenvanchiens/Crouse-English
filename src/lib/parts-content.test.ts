import { describe, expect, it } from "vitest";
import clips from "@/content/audio/clips.json";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";
import type { DialogueStep, LessonParts, ReadingStep, ScenePiece } from "@/content/types";
import { CHANGED_COURSES, COURSE_PARTS, courseChanged, partsOf } from "./part-marks";
import { stretchOf } from "./scene";
import { normalize } from "./scoring";

/*
 * What the short sessions of a lesson are made of (content/parts), checked lesson by lesson:
 *   npx vitest run src/lib/parts-content.test.ts -t <lesson>
 */

const COURSE = "tieng-anh-a1";
const course = COURSES.find((c) => c.slug === COURSE)!;
const inCourse = course.modules.flatMap((m, i) => m.lessons.filter((l) => !l.review && !l.final).map((l) => ({ l, chapter: i + 1 })));
const all = LESSON_PARTS[COURSE];

const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
const EMOJI = /\p{Extended_Pictographic}/u;
/** Forms of a word that are not the word and an ending. */
const OTHER_FORMS: Record<string, string> = { child: "children", person: "people", woman: "women", man: "men" };
const standsIn = (text: string, word: string) => new RegExp(`\\b(${word}(s|es|ed|d|ing)?|${word.replace(/e$/, "")}ing|${OTHER_FORMS[word] ?? word})\\b`, "i").test(text);

/** Every text a learner reads in the parts, with where it is. */
function textsOf(p: LessonParts): [string, string][] {
  const out: [string, string][] = [];
  const walk = (x: unknown, at: string) => {
    if (typeof x === "string") out.push([at, x]);
    else if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${at}[${i}]`));
    else if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) walk(y, at ? `${at}.${k}` : k);
  };
  walk(p, "");
  return out.filter(([at]) => !/\.(id|kind|ask\[\d+\])$/.test(at));
}

function checkPieces(pieces: ScenePiece[], lines: number, ids: string[]) {
  expect(pieces.length, "two or three pieces").toBeGreaterThanOrEqual(2);
  expect(pieces.length, "two or three pieces").toBeLessThanOrEqual(3);
  pieces.forEach((p, i) => expect(p.to - (pieces[i - 1]?.to ?? 0), `piece ${i + 1} has two lines or more`).toBeGreaterThanOrEqual(2));
  expect(pieces[pieces.length - 1].to, "the last piece goes to the end").toBe(lines);
  expect(pieces.every((p) => p.ask.length > 0), "every piece is asked about").toBe(true);
  expect(pieces.flatMap((p) => p.ask).sort(), "every question is asked once").toEqual([...ids].sort());
}

describe("the courses learned part by part", () => {
  it("are those that have the content for it", () => {
    expect(Object.keys(LESSON_PARTS)).toEqual(Object.keys(COURSE_PARTS));
  });

  it("are remembered by what was behind a learner when they changed, and so is every course that got a lesson later", () => {
    const later = COURSES.filter((c) => c.modules.some((m) => m.lessons.some((l) => l.late))).map((c) => c.slug);
    const changes = CHANGED_COURSES.map(courseChanged);
    expect([...new Set([...Object.keys(COURSE_PARTS), ...later])].filter((c) => !changes.includes(c))).toEqual([]);
    // each change is an entry of its own, of a course there is
    expect(new Set(CHANGED_COURSES).size).toBe(CHANGED_COURSES.length);
    expect(changes.filter((c) => !COURSES.some((x) => x.slug === c))).toEqual([]);
  });

  it.each(Object.entries(COURSE_PARTS))("%s: every lesson has the parts its course is said to have, with short names", (slug, parts) => {
    const lessons = COURSES.find((c) => c.slug === slug)!.modules.flatMap((m) => m.lessons).filter((l) => !l.review && !l.final);
    expect(lessons.filter((l) => partsOf(l).join() !== parts.join()).map((l) => l.slug)).toEqual([]);
    const sessions = lessons.flatMap((l) => (["hear", "drill", "own"] as const).flatMap((p) => l.parts?.[p] ?? []));
    expect(sessions.filter((name) => name.length > 34)).toEqual([]);
  });
});

describe("the parts of the A1 lessons", () => {
  it("are there for every lesson of the course", () => {
    expect(inCourse.map((x) => x.l.slug).filter((s) => !all[s])).toEqual([]);
    expect(Object.keys(all).filter((s) => !inCourse.some((x) => x.l.slug === s))).toEqual([]);
  });

  it("teach every one of their words once, and none that a lesson teaches", () => {
    const taught = new Set(inCourse.flatMap(({ l }) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word.toLowerCase()) : []))));
    const words = Object.values(all).flatMap((p) => [...(p.words.talk ?? []), ...(p.words.hear ?? []), ...p.words.read]);
    expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([]);
    expect(words.filter((w) => taught.has(w.toLowerCase()))).toEqual([]);
  });

  it("have ids of their own", () => {
    const ids = Object.values(all).flatMap((p) => [...p.talk.replies, ...(p.hear ? [...p.hear.questions, p.hear.message] : []), ...(p.read.statement ? [p.read.statement] : [])].map((x) => x.id));
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
  });
});

for (const { l, chapter } of inCourse) {
  const p = all[l.slug];
  if (!p) continue;
  const { slug } = l;
  // every A1 lesson has its real people
  const hear = p.hear!;
  describe(slug, () => {
    it("has every text, in the right language", () => {
      for (const [at, text] of textsOf(p)) {
        expect(text.trim(), `${at} is empty`).not.toBe("");
        expect(text, `${at}: no emoji`).not.toMatch(EMOJI);
        expect(text, `${at}: no " · "`).not.toContain(" · ");
        expect(text, `${at}: no spaces around`).toBe(text.trim());
        expect(text, `${at}: no double space`).not.toMatch(/ {2}/);
      }
    });

    it("asks about the conversation piece by piece, each question about what has been heard", () => {
      const d = l.steps.find((s): s is DialogueStep => s.type === "dialogue")!;
      const questions = d.questions ?? [];
      checkPieces(p.talk.pieces, d.lines.length, questions.map((q) => q.id));
      p.talk.pieces.forEach((piece, i) => {
        const from = p.talk.pieces[i - 1]?.to ?? 0;
        for (const id of piece.ask) {
          const q = questions.find((x) => x.id === id)!;
          if (q.kind !== "listen-choose") continue;
          const s = stretchOf(d.lines.map((x) => x.en), q.audioText);
          expect(s, `${id}: its audioText is said in the conversation`).not.toBeNull();
          expect(s!.to, `${id}: heard by the end of its piece`).toBeLessThan(piece.to);
          expect(s!.to, `${id}: the answer is in its own piece`).toBeGreaterThanOrEqual(from);
        }
      });
    });

    it("has things to answer, in English, with the meaning in the explanation", () => {
      expect(p.talk.replies.length).toBeGreaterThanOrEqual(2);
      expect(p.talk.replies.length).toBeLessThanOrEqual(4);
      expect(new Set(p.talk.replies.map((r) => r.answer)).size, "the right one is not always in the same place").toBeGreaterThan(1);
      for (const r of p.talk.replies) {
        expect(r.id).toMatch(/-p\d$/);
        expect(r.options, r.id).toHaveLength(3);
        expect(new Set(r.options).size, r.id).toBe(3);
        for (const o of [r.audioText, ...r.options]) {
          expect(o, `${r.id} is in English`).not.toMatch(VIETNAMESE);
          expect(count(o), `${r.id}: short enough to hear once: ${o}`).toBeLessThanOrEqual(12);
        }
        expect(r.explain, `${r.id} is explained`).toMatch(VIETNAMESE);
      }
    });

    it("has the recording's own words, their meaning, and a question for every piece", () => {
      const clip = (clips as unknown as Record<string, { lines: number[][] }>)[slug];
      expect(clip, "there is a recording").toBeTruthy();
      expect(hear.lines).toHaveLength(clip.lines.length);
      for (const l of hear.lines) {
        expect(l.en).not.toMatch(VIETNAMESE);
        expect(l.vi, `the meaning of "${l.en}"`).not.toBe("");
      }
      checkPieces(hear.pieces, hear.lines.length, hear.questions.map((q) => q.id));
      expect(hear.title.length, "a short name").toBeLessThanOrEqual(34);
      for (const q of hear.questions) {
        expect(q.id).toMatch(/-h\d$/);
        expect(q.options, q.id).toHaveLength(3);
        expect(new Set(q.options).size, q.id).toBe(3);
        expect(q.prompt.length, `${q.id}: a short question`).toBeLessThanOrEqual(90);
        for (const o of q.options) expect(o.length, `${q.id}: a short option: ${o}`).toBeLessThanOrEqual(48);
        expect(q.explain, `${q.id} is explained`).toBeTruthy();
      }
      expect(new Set(hear.questions.map((q) => q.answer)).size, "the right one is not always in the same place").toBeGreaterThan(1);
    });

    it("has a short message to hear", () => {
      const m = hear.message;
      expect(m.id).toMatch(/-m1$/);
      expect(m.question).toBeTruthy();
      expect(m.audioText).not.toMatch(VIETNAMESE);
      expect(count(m.audioText)).toBeGreaterThanOrEqual(12);
      expect(count(m.audioText)).toBeLessThanOrEqual(40);
      expect(m.options, m.id).toHaveLength(3);
      expect(m.explain).toBeTruthy();
      expect(hear.messageVi).toMatch(VIETNAMESE);
    });

    it("has its five words in the texts they are met before", () => {
      const r = l.steps.find((s): s is ReadingStep => s.type === "reading")!;
      const { talk = [], hear: heard = [], read } = p.words;
      expect(talk.length + heard.length + read.length).toBe(5);
      const lines = l.steps.flatMap((s) => (s.type === "dialogue" ? s.lines.map((x) => x.en) : [])).join(" ");
      const said = [...hear.lines.map((x) => x.en), hear.message.audioText].join(" ");
      expect(talk.filter((w) => !standsIn(lines, w)), "not in the conversation").toEqual([]);
      expect(heard.filter((w) => !standsIn(said, w)), "not in the recording or the message").toEqual([]);
      expect(p.words.read.filter((w) => !standsIn(r.paragraphs.join(" "), w)), "not in the reading text").toEqual([]);
    });

    it("has a statement in English from the third chapter on", () => {
      if (chapter < 3) return expect(p.read.statement).toBeUndefined();
      const s = p.read.statement!;
      expect(s, "a statement").toBeTruthy();
      expect(s.id).toMatch(/-s1$/);
      expect(s.options).toEqual(["True", "False", "They don't say"]);
      expect(s.prompt).not.toMatch(VIETNAMESE);
      expect(s.meaning?.vi, "what it means").toMatch(VIETNAMESE);
      expect(s.explain).toMatch(VIETNAMESE);
    });

    it("lets the learner ask, and write in their own words", () => {
      const o = p.own;
      expect(o.title.length, "a short name").toBeLessThanOrEqual(34);
      expect(o.ask).toHaveLength(2);
      for (const c of o.ask) {
        expect(c.card, "as on an examiner's card").toMatch(/^[A-Z0-9 ,'–-]+\?$/);
        expect(c.cue).toMatch(VIETNAMESE);
        expect(new Set(c.en.map(normalize)).size, "every way of asking once").toBe(c.en.length);
        for (const e of c.en) {
          expect(e, "a sentence").toMatch(/^[A-Z].*[?.]$/);
          expect(e).not.toMatch(VIETNAMESE);
        }
        expect(c.reply).not.toMatch(VIETNAMESE);
      }
      expect(o.check).toHaveLength(2);
      for (const c of o.check) expect(c, "a question to ask oneself").toMatch(/\?$/);
      if (chapter < 4) {
        expect("frames" in o.write, "sentences to fill in").toBe(true);
        if (!("frames" in o.write)) return;
        expect(o.write.frames).toHaveLength(chapter === 3 ? 4 : 3);
        for (const f of o.write.frames) {
          expect(f.vi, "the gap in the meaning").toContain("…");
          const whole = `${f.before} ${f.sample}${f.after}`.trim();
          expect(whole, "a whole sentence").toMatch(/^[A-Z].*[.?!]$/);
          expect(whole).not.toMatch(VIETNAMESE);
          expect(count(whole), whole).toBeLessThanOrEqual(12);
          expect(f.help.length, "words for this gap").toBeLessThanOrEqual(12);
          expect(new Set(f.help.map(([en]) => en)).size, `${whole}: each word once`).toBe(f.help.length);
          for (const [en] of f.help) {
            const filled = `${f.before} ${en}${f.after}`.trim();
            expect(filled).not.toMatch(VIETNAMESE);
            expect(filled, "a sentence, no word twice in a row").not.toMatch(/\b(\w+) \1\b|\b(a|an|my|the) (a|an|my|the)\b/i);
          }
        }
        expect(o.write.frames.flatMap((f) => f.help).length, "words to use").toBeGreaterThanOrEqual(5);
      } else {
        expect("model" in o.write, "a short message to write").toBe(true);
        if (!("model" in o.write)) return;
        expect(o.write.points).toHaveLength(3);
        expect(o.write.help.length, "words to use").toBeGreaterThanOrEqual(6);
        expect(o.write.help.length, "words to use").toBeLessThanOrEqual(12);
        for (const [en] of o.write.help) expect(en).not.toMatch(VIETNAMESE);
        expect(o.write.minWords).toBeGreaterThanOrEqual(15);
        expect(o.write.minWords).toBeLessThanOrEqual(20);
        expect(count(o.write.model)).toBeGreaterThanOrEqual(25);
        expect(count(o.write.model)).toBeLessThanOrEqual(42);
      }
    });
  });
}
