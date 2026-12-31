import { describe, expect, it } from "vitest";
import { slipsIn } from "./slips";
import { fixedText, slipsTitle } from "./slips-text";

/** The text once every slip in it has been put right with the button, one after the other. */
function pressed(text: string): string {
  for (let i = 0; i < 20; i++) {
    const next = slipsIn(text).map((s) => fixedText(text, s)).find((x) => x !== null);
    if (next === undefined || next === null) return text;
    text = next;
  }
  throw new Error(`it does not come to an end: ${text}`);
}

describe("putting a slip right with one tap", () => {
  it("changes that place and nothing else", () => {
    expect(fixedText("I am go home.", { from: 2, to: 7, better: "go" })).toBe("I go home.");
    expect(fixedText("I like very much coffee.", { from: 0, to: 6, better: null })).toBeNull();
    expect(fixedText("He goes to home.", { from: 8, to: 10, better: "" })).toBe("He goes home.");
    expect(fixedText("I go home to.", { from: 10, to: 12, better: "" })).toBe("I go home.");
  });
  it("offers no button where the learner has to choose", () => {
    expect(fixedText("a b", { from: 0, to: 1, better: "x/y" })).toBeNull();
    expect(fixedText("a b", { from: 0, to: 1, better: "have … been" })).toBeNull();
  });
  it("leaves a text the checker has nothing more to say of", () => {
    for (const text of ["We help each others every day.", "I have went to Hue. She don't like coffee.", "He is agree with me and I am agree too."]) {
      expect(slipsIn(text).length, text).toBeGreaterThan(0);
      expect(slipsIn(pressed(text)).filter((s) => fixedText(text, s) !== null), text).toEqual([]);
    }
  });
  it("says how many there are", () => {
    expect(slipsTitle(0)).toBe("Không thấy lỗi thường gặp nào");
    expect(slipsTitle(1)).toBe("Có 1 chỗ nên sửa");
    expect(slipsTitle(4)).toBe("Có 4 chỗ nên sửa");
  });
});
