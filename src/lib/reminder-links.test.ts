import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { withLink } from "../../scripts/reminder-links.mjs";

describe("the daily reminders' calendar files", () => {
  const files = readdirSync("public/nhac-hoc");
  const linked = files.map((f) => withLink(readFileSync(`public/nhac-hoc/${f}`, "utf8"), "https://hoc-tieng-anh.mot-ten-mien-kha-dai.example.com") as string);
  const unfold = (s: string) => s.replace(/\r\n /g, "").split("\r\n");

  it("link to today's practice, in the link field and in the description", () => {
    expect(files.length).toBe(9);
    for (const s of linked) {
      const url = "https://hoc-tieng-anh.mot-ten-mien-kha-dai.example.com/luyen";
      expect(unfold(s)).toContain(`URL:${url}`);
      expect(unfold(s)).toContain(`DESCRIPTION:Mở Crouse English và luyện nhanh 5 phút để giữ chuỗi ngày học.\\n${url}`);
    }
  });

  it("stay valid: CRLF lines of at most 75 bytes, and nothing else changed", () => {
    linked.forEach((s, i) => {
      for (const line of s.split("\r\n")) expect(Buffer.byteLength(line), line).toBeLessThanOrEqual(75);
      expect(s.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
      const before = unfold(readFileSync(`public/nhac-hoc/${files[i]}`, "utf8"));
      expect(unfold(s).filter((l) => !before.includes(l)).length).toBe(2);
      expect(before.filter((l) => !unfold(s).includes(l)).length).toBe(1);
    });
  });
});
