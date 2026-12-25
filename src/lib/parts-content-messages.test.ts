import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { PARTS_A2 } from "@/content/parts/a2";
import { PARTS_B1 } from "@/content/parts/b1";
import { PARTS_B2 } from "@/content/parts/b2";
import { PARTS_C1 } from "@/content/parts/c1";
import { PARTS_IPA } from "@/content/parts/phat-am";
import type { DialogueStep, LessonParts, ReadingStep, ScenePiece } from "@/content/types";
import { stretchOf } from "./scene";
import { normalize } from "./scoring";

/*
 * What the short sessions are made of in the courses that practise sentences and end a lesson with a message
 * (content/parts/a2, b1, b2, c1, phat-am), checked lesson by lesson:
 *   npx vitest run src/lib/parts-content-messages.test.ts -t <lesson>
 */

/** `fresh`: the fewest words of the bank met before a lesson's texts; `must`: the words a learner has to write, from and to; `model`: those of the message shown afterwards; `heard`, `said`: the most words of what is heard, and of an answer to it. */
const LEVELS = [
  // before A1, and no word bank: the words of its lessons are the ones to say
  { slug: "phat-am-ipa", all: PARTS_IPA, fresh: 0, must: [15, 20], model: [25, 40], heard: 10, said: 9 },
  { slug: "tieng-anh-a2", all: PARTS_A2, fresh: 2, must: [20, 30], model: [30, 50], heard: 14, said: 14 },
  { slug: "tieng-anh-b1", all: PARTS_B1, fresh: 2, must: [30, 30], model: [45, 60], heard: 14, said: 14 },
  { slug: "tieng-anh-b2", all: PARTS_B2, fresh: 2, must: [35, 35], model: [55, 70], heard: 18, said: 16 },
  { slug: "tieng-anh-c1", all: PARTS_C1, fresh: 2, must: [40, 40], model: [65, 80], heard: 18, said: 16 },
] as const;

const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
const EMOJI = /\p{Extended_Pictographic}/u;
/** Forms of a word that are not the word and an ending. */
const OTHER_FORMS: Record<string, string> = {
  child: "children", person: "people", woman: "women", man: "men", lose: "lost", choose: "chose", spend: "spent", cut: "cut", catch: "caught",
  cancel: "cancelled", story: "stories", fall: "fell", life: "lives", choice: "choices", smile: "smiled", retire: "retired", rent: "rented", happen: "happened", move: "moved", climb: "climbed", order: "ordered", pack: "packed",
  transfer: "transferred",
};
const standsIn = (text: string, word: string) => new RegExp(`\\b(${word}(s|es|ed|d|r|er|ing)?|${word.replace(/e$/, "")}ing|${OTHER_FORMS[word] ?? word})\\b`, "i").test(text);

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

for (const { slug: courseSlug, all, fresh, must, model, heard, said } of LEVELS) {
  const course = COURSES.find((c) => c.slug === courseSlug)!;
  const inCourse = course.modules.flatMap((m) => m.lessons.filter((l) => !l.review && !l.final).map((l) => ({ l })));
  const bank = new Set((course.wordBank ?? []).flatMap((t) => t.words.map((w) => w.word)));

  describe(`the parts of the lessons of ${course.level}`, () => {
    it("are there for every lesson of the course", () => {
      expect(inCourse.map((x) => x.l.slug).filter((s) => !all[s])).toEqual([]);
      expect(Object.keys(all).filter((s) => !inCourse.some((x) => x.l.slug === s))).toEqual([]);
    });

    it("teach every one of their words once, all of them from the course's word bank, and none that a lesson teaches", () => {
      const taught = new Set(inCourse.flatMap(({ l }) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word.toLowerCase()) : []))));
      const words = Object.values(all).flatMap((p) => [...(p.words.talk ?? []), ...p.words.read]);
      expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([]);
      expect(words.filter((w) => taught.has(w.toLowerCase()))).toEqual([]);
      expect(words.filter((w) => !bank.has(w))).toEqual([]);
    });

    it("have ids of their own", () => {
      const ids = Object.values(all).flatMap((p) => p.talk.replies.map((x) => x.id));
      expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    });
  });

  for (const { l } of inCourse) {
    const p = all[l.slug];
    if (!p) continue;
    const { slug } = l;
    const d = l.steps.find((s): s is DialogueStep => s.type === "dialogue")!;
    const r = l.steps.find((s): s is ReadingStep => s.type === "reading")!;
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

      it("has three things to answer, in English, with the meaning in the explanation", () => {
        const { replies } = p.talk;
        const prefix = (d.questions ?? [])[0].id.replace(/-d\d+$/, "");
        expect(replies.map((x) => x.id)).toEqual([1, 2, 3].map((n) => `${prefix}-p${n}`));
        expect(new Set(replies.map((x) => x.answer)).size, "the right one is not always in the same place").toBeGreaterThan(1);
        for (const x of replies) {
          expect(x.options, x.id).toHaveLength(3);
          expect(new Set(x.options.map(normalize)).size, x.id).toBe(3);
          for (const o of [x.audioText, ...x.options]) {
            expect(o, `${x.id} is in English`).not.toMatch(VIETNAMESE);
            expect(count(o), `${x.id}: short enough to hear once: ${o}`).toBeLessThanOrEqual(o === x.audioText ? heard : said);
          }
          const right = x.options[x.answer].length;
          const other = Math.max(...x.options.filter((_, i) => i !== x.answer).map((o) => o.length));
          expect(right > other * 1.17 && right - other > 2, `${x.id}: the right one is not told by its length`).toBe(false);
          expect(x.explain, `${x.id} is explained`).toMatch(VIETNAMESE);
        }
      });

      it("has its words in the texts they are met before", () => {
        const { talk = [], read } = p.words;
        expect(talk.length, "words of the conversation").toBeLessThanOrEqual(2);
        expect(read.length, "words of the reading text").toBeLessThanOrEqual(3);
        expect(talk.length + read.length, "words of the lesson's parts").toBeGreaterThanOrEqual(fresh);
        const lines = d.lines.map((x) => x.en).join(" ");
        expect(talk.filter((w) => !standsIn(lines, w)), "not in the conversation").toEqual([]);
        expect(read.filter((w) => !standsIn(r.paragraphs.join(" "), w)), "not in the reading text").toEqual([]);
      });

      it("lets the learner ask, and write a message in their own words", () => {
        const o = p.own;
        expect(p.hear, "no recording of real people").toBeUndefined();
        expect(o.title.length, "a short name").toBeLessThanOrEqual(34);
        expect(o.ask).toHaveLength(2);
        for (const c of o.ask) {
          expect(c.card, "as on an examiner's card").toMatch(/^[A-Z0-9 ,'–-]+\?$/);
          expect(c.cue).toMatch(VIETNAMESE);
          expect(new Set(c.en.map(normalize)).size, "every way of asking once").toBe(c.en.length);
          expect(c.en.length, "more than one way of asking").toBeGreaterThanOrEqual(2);
          for (const e of c.en) {
            expect(e, "a sentence").toMatch(/^[A-Z].*[?.]$/);
            expect(e).not.toMatch(VIETNAMESE);
          }
          expect(c.reply).not.toMatch(VIETNAMESE);
        }
        expect(o.check).toHaveLength(2);
        for (const c of o.check) expect(c, "a question to ask oneself").toMatch(/\?$/);
        expect("model" in o.write, "a message to write").toBe(true);
        if (!("model" in o.write)) return;
        expect(o.write.points).toHaveLength(3);
        expect(o.write.help.length, "words to use").toBeGreaterThanOrEqual(6);
        expect(o.write.help.length, "words to use").toBeLessThanOrEqual(12);
        for (const [en, vi] of o.write.help) {
          expect(en).not.toMatch(VIETNAMESE);
          expect(vi, en).toBeTruthy();
        }
        expect(o.write.minWords).toBeGreaterThanOrEqual(must[0]);
        expect(o.write.minWords).toBeLessThanOrEqual(must[1]);
        expect(count(o.write.model)).toBeGreaterThanOrEqual(model[0]);
        expect(count(o.write.model)).toBeLessThanOrEqual(model[1]);
        expect(count(o.write.model), "the model is longer than what is asked for").toBeGreaterThan(o.write.minWords);
      });
    });
  }
}
