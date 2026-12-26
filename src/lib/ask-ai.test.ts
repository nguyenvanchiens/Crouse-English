import { describe, expect, it } from "vitest";
import { askToCorrect, askToTalk } from "./ask-ai";

describe("what a learner pastes into a chat with an AI", () => {
  it("their text whole, with the task it was written for", () => {
    const said = askToCorrect("  Hi Mai,\nI am go to Hue.  ", "Viết tin nhắn rủ bạn đi chơi.");
    expect(said).toContain("Đề bài: Viết tin nhắn rủ bạn đi chơi.");
    expect(said).toContain("Bài của mình:\nHi Mai,\nI am go to Hue.\n\n");
    expect(said).toContain("bằng tiếng Việt");
  });
  it("a talk at their level, about what that level learned to talk of", () => {
    const [a1, c1] = [askToTalk("A1"), askToTalk("C1")];
    expect(a1).toContain("trình độ A1");
    expect(c1).toContain("trình độ C1");
    expect(a1.replaceAll("A1", "")).not.toBe(c1.replaceAll("C1", ""));
  });
});
