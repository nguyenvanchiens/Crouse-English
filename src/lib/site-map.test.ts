import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { flattenLessons } from "./course-utils";
import { grammarIndex } from "./grammar";
import { siteLd } from "./site";
import { SITE_PAGES, grammarLine, headTitle, lessonLine, lessonMeta, practiceMeta, sitePaths, wordBankLine } from "./site-map";

const paths = sitePaths(COURSES);

describe("the list of pages for search engines", () => {
  it("has the pages a stranger can read, each once", () => {
    for (const p of ["/", "/khoa-hoc", "/khoa-hoc/tieng-anh-a1", "/ngu-phap", "/tu-vung/tieng-anh-c1", "/bang-ipa", "/thi", "/thi-thu-a1", "/thi-thu-c1"]) expect(paths, p).toContain(p);
    for (const e of grammarIndex(COURSES)) expect(paths).toContain(`/ngu-phap/${e.courseSlug}/${e.lessonSlug}`);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("leaves out courses that are not open and the learner's own pages", () => {
    for (const c of COURSES) if (c.status === "soon") expect(paths.filter((p) => p.startsWith("/tu-vung/") || p.startsWith("/ngu-phap/")).some((p) => p.includes(c.slug)), c.slug).toBe(false);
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

  it("a title says first what the page is about, and the rest only where a list of results has room for it", () => {
    expect(headTitle("Gia đình của tôi", "Tiếng Anh A1")).toBe("Gia đình của tôi | Tiếng Anh A1");
    const long = "Question tags: đuôi phủ định, đuôi khẳng định và ngữ điệu (B1)";
    expect(headTitle(long, "Sổ tay ngữ pháp")).toBe(long);
  });

  it("a lesson: its grammar, its words and questions, no two the same", () => {
    const all = open.flatMap((c) => flattenLessons(c).map(({ module: m, lesson: l }) => ({ c, l, line: lessonLine(c, m, l) })));
    expect(all.length).toBe(139);
    for (const { c, l, line } of all) {
      const where = `${c.slug}/${l.slug}: ${line}`;
      expect(line, where).not.toMatch(/\*\*|undefined|NaN|\b0 (từ|câu)/);
      expect(line.length, where).toBeLessThanOrEqual(260);
      const lecture = l.steps.find((s) => s.type === "lecture");
      if (lecture?.type === "lecture") expect(line.startsWith(lecture.title), where).toBe(true);
    }
    expect(new Set(all.map((x) => x.line)).size).toBe(all.length);
    const lineOf = (slug: string) => all.find((x) => x.c.slug === "tieng-anh-a1" && (slug === "final" ? x.l.final : x.l.slug === slug))!.line;
    expect(lineOf("chao-hoi-va-gioi-thieu")).toMatch(/^.+: bài học tiếng Anh A1 giảng bằng tiếng Việt, \d+ từ mới, hội thoại có tiếng, \d+ câu bài tập chấm ngay\. Miễn phí\.$/);
    expect(lineOf("final")).toBe("Bài kiểm tra cuối khóa tiếng Anh A1: 20 câu, khoảng 25 phút, chấm điểm ngay, làm lại bao nhiêu lần cũng được. Miễn phí.");
  });

  it("a lesson's explanation is found on its grammar page, a test and a review on their own; one without content is not to be found", () => {
    const a1 = open.find((c) => c.slug === "tieng-anh-a1")!;
    const metaOf = (course: typeof a1, is: (l: (typeof a1.modules)[0]["lessons"][0]) => boolean | undefined) => {
      const m = course.modules.find((x) => x.lessons.some(is))!;
      return lessonMeta(course, m, m.lessons.find(is)!);
    };
    expect(metaOf(a1, (l) => l.slug === "gia-dinh-cua-toi")).toMatchObject({ title: "Gia đình của tôi | Tiếng Anh A1", alternates: { canonical: "/ngu-phap/tieng-anh-a1/gia-dinh-cua-toi" } });
    expect(metaOf(a1, (l) => l.final)).not.toHaveProperty("alternates");
    expect(metaOf(a1, (l) => l.review)).not.toHaveProperty("alternates");
    expect(metaOf(COURSES.find((c) => c.slug === "ielts")!, () => true)).toMatchObject({ robots: { index: false } });
    for (const c of open) for (const m of c.modules) for (const l of m.lessons) {
      const own = lessonMeta(c, m, l).alternates?.canonical;
      if (own) expect(paths, `${c.slug}/${l.slug}`).toContain(own);
    }
  });

  it("a quick practice names its lesson", () => {
    const a1 = open.find((c) => c.slug === "tieng-anh-a1")!;
    expect(practiceMeta(a1, flattenLessons(a1)[0].lesson)).toEqual({
      title: "Luyện nhanh: Chào hỏi và giới thiệu | Tiếng Anh A1",
      description: "Luyện nhanh 5 phút tiếng Anh A1 theo bài “Chào hỏi và giới thiệu”: từ mới, nghe, ghép câu và nói, chấm ngay từng câu. Miễn phí, không cần tài khoản.",
      robots: { index: false },
    });
  });

  it("a word bank: how many words, and of what", () => {
    const a1 = open.find((c) => c.slug === "tieng-anh-a1")!;
    expect(wordBankLine(a1)).toBe(
      `${a1.wordBank!.reduce((n, t) => n + t.words.length, 0)} từ vựng tiếng Anh A1 theo ${a1.wordBank!.length} chủ đề, có phiên âm, nghĩa tiếng Việt và ví dụ: thông tin cá nhân & chào hỏi, gia đình & vật nuôi, quốc gia & quốc tịch…`,
    );
  });
});

describe("what the home page tells a search engine", () => {
  it("is the name of the site and its root address, as Google asks for the name above a result", () => {
    expect(siteLd("https://hoc.example.com")).toEqual({ "@context": "https://schema.org", "@type": "WebSite", name: "Crouse English", alternateName: "Crouse", url: "https://hoc.example.com/" });
  });
});
