import { describe, expect, it } from "vitest";
import { overPiece, whoSays } from "./scene-credit";

describe("whose voices", () => {
  it("are named over the piece a review ends with: real people by where they are from, never as heard before", () => {
    expect(overPiece({}, "Hỏi đường")).toBe("Nghe lại · Hỏi đường");
    // their passage has a story of its own; short, for it stands over the drawing on a small phone
    expect(overPiece({ real: true }, "Hỏi đường")).toBe("Người thật, trích từ VOA");
    expect(overPiece({ real: true, by: "nasa" }, "Khoa học")).toBe("Người thật, trích từ NASA");
    expect([whoSays({}), whoSays({ real: true }), whoSays({ real: true, by: "nasa" })]).toEqual(["Giọng máy", "Giọng người thật, trích từ VOA", "Giọng người thật, trích từ NASA"]);
  });
});
