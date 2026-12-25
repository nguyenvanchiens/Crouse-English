import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import briefs from "./briefs.json";
import cast from "./cast.json";
import icons from "./icons.json";
import { coursePieces } from "@/lib/lesson-pieces";
import { packParts } from "@/lib/pack-parts";
import { PARTS } from "@/lib/part-marks";
import type { Face } from "@/lib/scene-faces";
import { facesIn, homePictures, lessonIcon, partIcon, sceneIntro, sceneNote, scenePicture } from "./index";
import scenes from "./scenes.json";
import words from "./words.json";

const FOLDER = "public/du-lieu/tranh/";
const lessons = COURSES.filter((c) => c.status === "open").flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ course: c.slug, l }))));

/** Conversations still without their drawing: every screen does without, until it is drawn. */
const TO_DRAW = [
  "lam-quen-bang-ipa", "nguyen-am-ngan-va-dai", "nguyen-am-doi", "phu-am-huu-thanh-vo-thanh", "nhung-am-nguoi-viet-hay-lan",
  "am-cuoi", "duoi-s-va-ed", "trong-am-tu", "nhan-cau-noi-am-ngu-dieu", "noi-am-va-giam-am",
  "tiec-nuoi-va-gia-dinh", "to-v-hay-v-ing", "thuyet-trinh", "mo-ta-so-lieu", "tu-noi-nang-cao",
  "nhuong-bo-va-doi-lap", "rut-gon-menh-de", "dam-phan-va-thuyet-phuc", "mao-tu", "nho-va-sai-bao",
  "cau-tao-tu-va-ket-hop-tu", "than-phien-va-xu-ly", "noi-tu-nhien", "tinh-luoc-va-thay-the", "tuong-lai-nang-cao",
  "cau-tao-tu", "tu-de-nham-va-ngon-ngu-uoc-luong", "dao-ngu-de-nhan-manh", "cau-che-va-nhan-manh", "dieu-kien-nang-cao",
  "bang-thai-cach", "lap-luan-va-phan-bien", "dong-tu-tuong-thuat", "bi-dong-nang-cao", "menh-de-quan-he-nang-cao",
  "ngon-ngu-tinh-te", "van-phong-hoc-thuat", "trang-tu-binh-luan", "viet-luan-va-tom-tat",
];

describe("the pictures of the lessons", () => {
  it("every lesson learned part by part has the scene of its conversation, but for those still to be drawn", () => {
    expect(lessons.filter(({ l }) => l.parts && !scenePicture(l.slug)).map(({ l }) => l.slug)).toEqual(TO_DRAW);
    for (const { l } of lessons) if (l.parts && !TO_DRAW.includes(l.slug)) expect(scenePicture(l.slug), l.slug).toMatch(new RegExp(`^/du-lieu/tranh/${l.slug}\\.[0-9a-f]{10}\\.webp$`));
    expect(scenePicture("no-such-lesson")).toBeNull();
  });

  it("every file named is there, and no other", () => {
    const sheets = [icons, ...Object.values(words)].flatMap((page) => Object.values(page as Record<string, { src: string }>));
    const named = [...Object.values(scenes), ...sheets.map((s) => s.src)].map((src) => src.replace("/du-lieu/tranh/", ""));
    for (const file of named) expect(existsSync(FOLDER + file), file).toBe(true);
    expect(readdirSync(FOLDER).sort()).toEqual([...named].sort());
  });

  it("an icon belongs to a lesson of its course, in a square of its own", () => {
    for (const [course, sheet] of Object.entries(icons as Record<string, { cols: number; rows: number; of: string[] }>)) {
      if (course === "chung") continue;
      const slugs = lessons.filter((x) => x.course === course).map((x) => x.l.slug);
      expect(slugs, course).toEqual(expect.arrayContaining(sheet.of));
      expect(new Set(sheet.of).size).toBe(sheet.of.length);
      expect(sheet.of.length).toBeLessThanOrEqual(sheet.cols * sheet.rows);
      for (const [i, slug] of sheet.of.entries()) expect(lessonIcon(course, slug)?.at).toBe(i);
    }
    expect(lessonIcon("tieng-anh-a1", "no-such-lesson")).toBeNull();
  });

  it("every lesson there is has one: the reviews and the final tests share theirs", () => {
    expect(lessons.filter(({ course, l }) => !lessonIcon(course, l.slug)).map(({ course, l }) => `${course}/${l.slug}`)).toEqual([]);
    const seen = new Map<string, string[]>();
    for (const { course, l } of lessons) {
      const { src, at } = lessonIcon(course, l.slug)!;
      seen.set(`${src} ${at}`, [...(seen.get(`${src} ${at}`) ?? []), l.slug]);
    }
    for (const slugs of seen.values()) if (slugs.length > 1) expect(slugs.every((s) => s.startsWith("on-tap-chuong")) || slugs.every((s) => s === "kiem-tra-cuoi-khoa"), slugs.join(" ")).toBe(true);
  });

  it("names the pictures the home page shows on the day of a lesson and on the next", () => {
    const a1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
    const [first, second] = a1.modules[0].lessons;
    const shown = homePictures(a1, first.slug);
    expect(shown).toEqual([lessonIcon(a1.slug, first.slug)!.src, lessonIcon(a1.slug, "kiem-tra-cuoi-khoa")!.src, scenePicture(first.slug), scenePicture(second.slug)]);
    // lessons without a scene, as a chapter's review, have the icons only
    expect(homePictures(a1, a1.modules.at(-1)!.lessons[0].slug)).toHaveLength(2);
    // a course with nothing left to do
    expect(homePictures(a1, null)).toHaveLength(2);
  });

  it("every part of a lesson has one of its own", () => {
    expect(new Set(PARTS.map((p) => partIcon(p)?.at)).size).toBe(PARTS.length);
    for (const p of PARTS) expect(partIcon(p)?.src).toMatch(/^\/du-lieu\/tranh\/icons-chung\./);
  });
});

const heard = COURSES.filter((c) => c.status === "open").flatMap((c) =>
  c.modules.flatMap((m) =>
    m.lessons.flatMap((l) => {
      const parts = packParts(c, l);
      return parts ? [{ slug: l.slug, talk: parts.talk.scene, hear: parts.hear?.scene }] : [];
    }),
  ),
);

describe("who is where in a drawing", () => {
  const speakers = (lines: { who: string }[]) => [...new Set(lines.map((l) => l.who))].sort();

  it("everybody who speaks in a drawn conversation has a place in it, and nobody else has", () => {
    const drawn = heard.filter((x) => x.talk.picture);
    expect(drawn.length).toBeGreaterThan(20);
    for (const { slug, talk } of drawn) expect(facesIn(talk.picture).map((f) => f.who).sort(), slug).toEqual(speakers(talk.lines));
    expect(Object.keys(cast).sort()).toEqual(drawn.map((x) => x.slug).sort());
  });

  it("names them from left to right, inside the drawing", () => {
    for (const [slug, faces] of Object.entries(cast as Record<string, Face[]>)) {
      const at = faces.map((f) => f.at);
      expect(at, slug).toEqual([...at].sort((a, b) => a - b));
      expect(Math.min(...at), slug).toBeGreaterThan(0);
      expect(Math.max(...at), slug).toBeLessThan(100);
    }
  });

  it("knows how high each face is, but for who is only heard", () => {
    for (const [slug, faces] of Object.entries(cast as Record<string, Face[]>)) {
      for (const { who, high, phone } of faces) {
        if (phone) expect(high, `${slug}: ${who}`).toBeUndefined();
        else expect(high, `${slug}: ${who}`).toBeGreaterThan(10);
      }
    }
  });

  it("nobody is in a drawing that is not there", () => {
    expect(facesIn(undefined)).toEqual([]);
    expect(facesIn("/du-lieu/tranh/no-such-lesson.0123456789.webp")).toEqual([]);
  });
});

describe("what a short session says before a conversation", () => {
  it("every lesson learned part by part has a few words for its conversation and for its real people, short enough to stand over a question", () => {
    expect(heard.length).toBeGreaterThan(20);
    for (const { slug, talk, hear } of heard) {
      const { [slug]: brief } = briefs as Record<string, { talk: string; hear?: string }>;
      expect(brief, slug).toBeDefined();
      expect([sceneIntro(talk), hear && sceneIntro(hear)], slug).toEqual([brief.talk, brief.hear]);
      for (const text of [brief.talk, brief.hear ?? ""]) expect(text.length, text).toBeLessThanOrEqual(70);
    }
    expect(Object.keys(briefs).sort()).toEqual(heard.map((x) => x.slug).sort());
  });

  it("a piece that a review ends with is introduced in the same words", () => {
    const a1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
    const pieces = coursePieces(a1).filter((p) => p.lesson === "mo-ta-nguoi");
    expect(new Set(pieces.map((p) => p.of))).toEqual(new Set(["talk", "hear"]));
    for (const p of pieces) expect(sceneIntro(p.scene)).toBe(briefs["mo-ta-nguoi"][p.of as "talk" | "hear"]);
  });

  it("a conversation without them keeps its own introduction", () => {
    expect(sceneIntro({ title: "", context: "Hai người gặp nhau ở ga.", lines: [] })).toBe("Hai người gặp nhau ở ga.");
  });

  it("what a long introduction taught besides is kept for the lines, with its conversation only", () => {
    const taught = heard.filter((x) => sceneNote(x.talk));
    expect(taught.map((x) => x.slug)).toEqual(["so-tuoi-va-so-dien-thoai", "mua-sam-va-mau-sac"]);
    for (const { hear } of taught) expect(sceneNote(hear!)).toBeNull();
  });
});
