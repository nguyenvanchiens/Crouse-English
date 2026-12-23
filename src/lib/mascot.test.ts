import { describe, expect, it } from "vitest";
import { resultPose } from "./mascot";

describe("the buffalo calf on the result screen", () => {
  it("jumps for joy when most answers were right the first time", () => {
    expect(resultPose({ scored: 10, accuracy: 100 })).toBe("cheer");
    expect(resultPose({ scored: 10, accuracy: 60 })).toBe("cheer");
  });
  it("cheers the learner on, rather than celebrating, after a hard session", () => {
    expect(resultPose({ scored: 10, accuracy: 59 })).toBe("fist");
    expect(resultPose({ scored: 10, accuracy: 0 })).toBe("fist");
  });
  it("is glad of a session that had nothing to score", () => {
    expect(resultPose({ scored: 0, accuracy: 0 })).toBe("cheer");
  });
});
