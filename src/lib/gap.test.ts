import { describe, expect, it } from "vitest";
import { gapOf, grade, isScored, itemAudio, itemWords, retriesOf, seeded, silent, type Item, type PackWord } from "./practice";
import { secondsOf } from "./practice-time";

const depend: PackWord = { w: "depend", ipa: "/dɪˈpend/", vi: "tùy thuộc", ex: "Our plans depend on the weather.", exVi: "Kế hoạch của chúng tôi tùy vào thời tiết." };
const gap: Extract<Item, { kind: "gap" }> = {
  id: "gap-0",
  kind: "gap",
  word: depend,
  key: "tieng-anh-b1/depend",
  prompt: gapOf(depend)!,
  options: ["agree", "depend", "belong", "insist"],
  answer: 1,
};

describe("a word's example with the word taken out", () => {
  it("leaves a gap where the word stands", () => {
    expect(gapOf(depend)).toBe("Our plans ___ on the weather.");
  });
  it("takes a word of two parts, and one with a hyphen, whole", () => {
    expect(gapOf({ ...depend, w: "of course", ex: "She said of course she would come." })).toBe("She said ___ she would come.");
    expect(gapOf({ ...depend, w: "co-operate", ex: "The two teams co-operate well." })).toBe("The two teams ___ well.");
  });
  it("is none where the word is not there as it is written, or more than once", () => {
    for (const ex of ["Depend on me.", "It depends on you.", "They depend on us and we depend on them.", "A self-depend thing.", "The depend's end.", undefined])
      expect(gapOf({ ...depend, ex }), String(ex)).toBeNull();
  });
  it("is none where the meaning has the English word in it", () => {
    expect(gapOf({ ...depend, w: "jazz", ex: "We listened to jazz all night.", exVi: "Chúng tôi nghe nhạc Jazz cả đêm." })).toBeNull();
    expect(gapOf({ ...depend, w: "an", ex: "I ate an egg.", exVi: "Tôi ăn một quả trứng." })).toBe("I ate ___ egg.");
  });
  it("is none without what the sentence means", () => {
    expect(gapOf({ ...depend, exVi: undefined })).toBeNull();
  });
});

describe("filling the gap", () => {
  it("is right with the word, and reads the whole sentence", () => {
    const g = grade(gap, { kind: "choice", index: 1 });
    expect(g).toMatchObject({ ok: true, answer: "depend", say: "Our plans depend on the weather." });
  });
  it("is wrong with another, and says what the word means", () => {
    expect(grade(gap, { kind: "choice", index: 0 })).toMatchObject({ ok: false, answer: "depend", meaning: "tùy thuộc" });
    expect(grade(gap, { kind: "choice", index: -1 }).ok).toBe(false);
  });
  it("counts as asking the word", () => {
    expect(itemWords(gap)).toEqual(["tieng-anh-b1/depend"]);
    expect(isScored(gap)).toBe(true);
  });
  it("comes back once after a mistake with its options in a new order", () => {
    const [again] = retriesOf(gap, { kind: "choice", index: 0 }, seeded(3)) as (typeof gap)[];
    expect(again.id).toBe("gap-0-again");
    expect([...again.options].sort()).toEqual([...gap.options].sort());
    expect(again.options[again.answer]).toBe("depend");
  });
  it("needs no sound", () => {
    expect(silent(gap)).toBe(gap);
    expect(itemAudio(gap)).toBeNull();
  });
  it("takes a little longer than a word by itself", () => {
    expect(secondsOf(gap)).toBe(13);
  });
});
