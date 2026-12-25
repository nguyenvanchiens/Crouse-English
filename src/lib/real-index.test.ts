import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { REAL } from "@/content/real";
import { flattenLessons } from "./course-utils";
import { handbookGroups, ownGroup } from "./handbook";
import { applyLeaveMarks, applyPlacement, emptyState } from "./progress-core";
import { realIndex } from "./real-index";
import { heardHere, howLong, linesSeen, realHref } from "./real-list";

const all = realIndex(COURSES);

describe("the page of real people", () => {
  it("has every passage of the levels, each once, in the order of the lessons", () => {
    const levels = COURSES.filter((c) => c.goal === "lo-trinh");
    const wanted = levels.flatMap((c) => flattenLessons(c).filter(({ lesson }) => REAL[c.slug]?.[lesson.slug] || lesson.parts?.hear).map(({ lesson }) => `${c.slug}/${lesson.slug}`));
    expect(wanted.length).toBeGreaterThan(100);
    expect(all.map((e) => `${e.courseSlug}/${e.lessonSlug}`)).toEqual(wanted);
  });

  it("tells of each what it is, who speaks, and how long it is", () => {
    for (const e of all) {
      expect(e.title, e.lessonSlug).toBeTruthy();
      expect(e.who.length, e.lessonSlug).toBeGreaterThan(0);
      expect(new Set(e.who).size, e.lessonSlug).toBe(e.who.length);
      expect(e.seconds, e.lessonSlug).toBeGreaterThan(8);
      expect(e.seconds, e.lessonSlug).toBeLessThan(90);
    }
  });

  it("says a length as people do", () => {
    expect(howLong(24.4)).toBe("24 giây");
    expect(howLong(59.6)).toBe("1 phút");
    expect(howLong(63)).toBe("1 phút 3 giây");
  });

  it("goes level by level", () => {
    const groups = handbookGroups(all);
    expect(groups.map((g) => g.name)).toEqual(["A1", "A2", "B1", "B2", "C1"]);
    expect(groups.flatMap((g) => g.entries)).toEqual(all);
    // one source a level: it is named once, over the list
    for (const g of groups) expect(new Set(g.entries.map((e) => e.by)).size, g.name).toBe(1);
  });

  it("opens on the learner's own level, A1 for a newcomer", () => {
    const groups = handbookGroups(all);
    expect(ownGroup(groups, emptyState())?.name).toBe("A1");
    expect(ownGroup(groups, applyPlacement(emptyState(), "B2", "B2", 60, new Date()))?.name).toBe("B2");
  });

  it("each has its page", () => {
    expect(realHref(all[0])).toBe(`/nghe/${all[0].courseSlug}/${all[0].lessonSlug}`);
    for (const p of ["", "/[course]/[lesson]"]) expect(existsSync(`src/app/(site)/nghe${p}/page.tsx`), p).toBe(true);
  });

  it("knows what was heard to its end, here or in a lesson, and whose lines were seen: a part done by reading them as well", () => {
    const [a, b, c] = all;
    const s = applyLeaveMarks(applyLeaveMarks(emptyState(), a.courseSlug, a.lessonSlug, ["heard:hear"]), b.courseSlug, b.lessonSlug, ["hear"]);
    expect([a, b, c].map((e) => heardHere(s, e))).toEqual([true, false, false]);
    expect([a, b, c].map((e) => linesSeen(s, e))).toEqual([true, true, false]);
  });
});
