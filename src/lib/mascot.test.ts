import { describe, expect, it } from "vitest";
import type { Pose } from "./mascot";
import { levelPose, PART_POSE, resultPose } from "./mascot";
import { PARTS } from "./part-marks";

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

describe("the calf at its work", () => {
  it("has a pose of its own for every part of a lesson", () => {
    expect(new Set(PARTS.map((p): Pose => PART_POSE[p])).size).toBe(PARTS.length);
  });
  it("and one for every level, and for the pronunciation course", () => {
    expect((["A1", "A2", "B1", "B2", "C1"] as const).map((level) => levelPose({ goal: "lo-trinh", level }))).toEqual(["level-a1", "level-a2", "level-b1", "level-b2", "level-c1"]);
    expect(levelPose({ goal: "phat-am", level: "A1" })).toBe("level-ipa");
    expect(levelPose({ goal: "ielts", level: "B2" })).toBeNull();
  });
});
