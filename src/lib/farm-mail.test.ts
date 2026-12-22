import { describe, expect, it } from "vitest";
import { LETTERS, MAIL } from "@/content/mail";
import { answerMail, emptyMail, letterById, mailOn, mailWaiting, nextLetter, openMail, parseMail } from "./farm-mail";

describe("the mailbox", () => {
  it("has letters that read well: short, ids unique, the phrase in the letter, three answers", () => {
    expect(new Set(LETTERS.map((l) => l.id)).size).toBe(LETTERS.length);
    expect(LETTERS.length).toBeGreaterThanOrEqual(20);
    for (const l of LETTERS) {
      const words = l.en.split(/\s+/).length;
      expect(words).toBeGreaterThan(20);
      expect(words).toBeLessThan(70);
      // the phrase is taken from the letter (its words, ellipses and brackets aside)
      const core = l.phrase.en.replace(/[?!]$/, "").split(/…|\(|\)/)[0].trim().toLowerCase();
      expect(l.en.toLowerCase()).toContain(core);
      expect(l.q.options).toHaveLength(3);
      expect(l.vi.length).toBeGreaterThan(l.en.length * 0.6);
    }
    expect(MAIL.gift).toBeGreaterThan(0);
  });

  it("brings one letter a day, in order, the same all day", () => {
    let s = emptyMail();
    expect(mailWaiting(s, "2026-12-22")).toBe(true);
    s = mailOn(s, "2026-12-22");
    expect(s.letter).toBe(LETTERS[0].id);
    expect(mailOn(s, "2026-12-22")).toBe(s);
    s = openMail(s, "2026-12-22");
    expect(s.opened).toBe(true);
    expect(mailWaiting(s, "2026-12-22")).toBe(false);
    // opening again changes nothing
    expect(openMail(s, "2026-12-22")).toBe(s);
    // the next day: the next letter, waiting
    expect(mailWaiting(s, "2026-12-23")).toBe(true);
    s = openMail(s, "2026-12-23");
    expect(s.letter).toBe(LETTERS[1].id);
    expect(s.read).toEqual([LETTERS[0].id, LETTERS[1].id]);
    // a day missed does not skip a letter
    s = openMail(s, "2026-12-30");
    expect(s.letter).toBe(LETTERS[2].id);
  });

  it("goes round again once every letter is read", () => {
    const all = LETTERS.map((l) => l.id);
    expect(nextLetter(all).id).toBe(LETTERS[0].id);
    const s = mailOn({ ...emptyMail(), day: "2026-12-01", letter: all.at(-1)!, opened: true, read: all }, "2026-12-02");
    expect(s.letter).toBe(LETTERS[0].id);
    expect(s.read).toEqual([]);
  });

  it("counts only the first answer to the question", () => {
    let s = openMail(emptyMail(), "2026-12-22");
    const right = letterById(s.letter).q.answer;
    // not before it is opened
    expect(answerMail(emptyMail(), "2026-12-22", right).answered).toBeNull();
    s = answerMail(s, "2026-12-22", (right + 1) % 3);
    expect(s.answered).toBe(false);
    s = answerMail(s, "2026-12-22", right);
    expect(s.answered).toBe(false);
    const t = answerMail(openMail(emptyMail(), "2026-12-22"), "2026-12-22", right);
    expect(t.answered).toBe(true);
  });

  it("reads a saved mailbox safely", () => {
    expect(parseMail(null)).toEqual(emptyMail());
    expect(parseMail({ day: "2026-12-22", letter: "bug", opened: true, answered: true, read: ["bug", "nope", "bug"] })).toEqual({ day: "2026-12-22", letter: "bug", opened: true, answered: true, read: ["bug"] });
    expect(parseMail({ day: "yesterday", letter: "x", answered: "yes" })).toEqual(emptyMail());
  });
});
