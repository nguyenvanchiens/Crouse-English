import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { flattenLessons } from "./course-utils";
import { grammarIndex } from "./grammar";
import { SITE_PAGES, grammarLine, sitePaths, wordBankLine } from "./site-map";

const paths = sitePaths(COURSES);

describe("the list of pages for search engines", () => {
  it("has the pages a stranger can read, each once", () => {
    for (const p of ["/", "/khoa-hoc", "/khoa-hoc/tieng-anh-a1", "/ngu-phap", "/tu-vung/tieng-anh-c1", "/bang-ipa", "/thi", "/thi-thu-a1", "/thi-thu-c1"]) expect(paths, p).toContain(p);
    for (const e of grammarIndex(COURSES)) expect(paths).toContain(`/ngu-phap/${e.courseSlug}/${e.lessonSlug}`);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("leaves out courses that are not open and the learner's own pages", () => {
    for (const c of COURSES) expect(paths.includes(`/khoa-hoc/${c.slug}`), c.slug).toBe(c.status === "open");
    for (const p of ["/cua-toi", "/dang-nhap", "/doi-qua", "/mang-theo", "/offline", "/luyen", "/on-tap-tu-vung"]) expect(paths).not.toContain(p);
  });

  it("names only pages that are there and let themselves be found", () => {
    for (const p of SITE_PAGES) {
      const file = `src/app/(site)${p === "/" ? "" : p}/page.tsx`;
      expect(existsSync(file), p).toBe(true);
      expect(readFileSync(file, "utf8"), p).not.toMatch(/index: false/);
    }
  });
});

describe("what a page says of itself in a list of results", () => {
  const open = COURSES.filter((c) => c.status === "open");

  it("a grammar page: its own name, level and an example, short enough to be shown", () => {
    const lines = open.flatMap((c) =>
      flattenLessons(c).flatMap(({ lesson }) => lesson.steps.flatMap((s) => (s.type === "lecture" ? [{ title: s.title, line: grammarLine(s, c.level) }] : [])).slice(0, 1)),
    );
    expect(lines.length).toBeGreaterThan(100);
    for (const { title, line } of lines) {
      expect(line.startsWith(title), line).toBe(true);
      expect(line, title).not.toMatch(/\*\*|undefined/);
      expect(line.length, line).toBeLessThanOrEqual(230);
    }
    expect(new Set(lines.map((l) => l.line)).size).toBe(lines.length);
  });

  it("a word bank: how many words, and of what", () => {
    const a1 = open.find((c) => c.slug === "tieng-anh-a1")!;
    expect(wordBankLine(a1)).toBe(
      `${a1.wordBank!.reduce((n, t) => n + t.words.length, 0)} từ vựng tiếng Anh A1 theo ${a1.wordBank!.length} chủ đề, có phiên âm, nghĩa tiếng Việt và ví dụ: thông tin cá nhân & chào hỏi, gia đình & vật nuôi, quốc gia & quốc tịch…`,
    );
  });
});
