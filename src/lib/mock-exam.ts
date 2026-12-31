import type { MockExam, MockMark, MockSkill } from "@/content/mock-exams/types";
import type { Course } from "@/content/types";

/** What the learner marked, by `<skill>/<mark>`: how many were right; nothing for what is not marked yet. */
export type Marked = Readonly<Record<string, number>>;

/** Under this share of its points a skill is one to go over: what telc asks of the whole, too. */
const ENOUGH = 0.6;

export const markKey = (skill: MockSkill, mark: MockMark): string => `${skill.id}/${mark.id}`;
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const mostOf = (skill: MockSkill): number => sum(skill.marks.map((m) => m.of * m.each));

/** How many of its points the learner gives by judging: where there is no answer to count. */
export const byYourself = ({ skills }: MockExam): number => sum(skills.flatMap((s) => s.marks.filter((m) => m.levels).map((m) => m.of * m.each)));

/** The page of the mock exam of a course's level; the pronunciation course has none. */
export const mockHref = (course: Course): string | null => (course.goal === "lo-trinh" ? `/thi-thu-${course.level.toLowerCase()}` : null);

export const points = (n: number): string => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

export interface MockResult {
  total: number;
  /** the points there are */
  most: number;
  /** marks still to give */
  left: number;
  passed: boolean;
  /** what is missing to pass, by the parts of the exam passed each on its own */
  short: { name?: string; missing: number }[];
  /** the skills all marked that are under the pass mark themselves, the one that costs the most points first */
  weak: MockSkill[];
}

export function mockResult(exam: MockExam, marked: Marked): MockResult {
  const all = exam.skills.map((skill) => {
    const given = skill.marks.map((m) => ({ m, n: marked[markKey(skill, m)] }));
    return { skill, left: given.filter((x) => x.n === undefined).length, points: sum(given.map(({ m, n }) => (n === undefined ? 0 : (m.worth?.[n] ?? n * m.each)))), most: mostOf(skill) };
  });
  const short = exam.pass.flatMap(({ skills, need, name }) => {
    const missing = need - sum(all.filter((x) => skills.includes(x.skill.id)).map((x) => x.points));
    return missing > 0 ? [{ ...(name ? { name } : {}), missing }] : [];
  });
  return {
    total: sum(all.map((x) => x.points)),
    most: sum(all.map((x) => x.most)),
    left: sum(all.map((x) => x.left)),
    passed: short.length === 0,
    short,
    weak: all
      .filter((x) => x.left === 0 && x.points < x.most * ENOUGH)
      .sort((a, b) => b.most - b.points - (a.most - a.points))
      .map((x) => x.skill),
  };
}

const both = (parts: readonly string[]) => parts.join(" và ");

/** What passes: "Từ 60/100 điểm là đạt." */
export function passText({ pass, skills }: MockExam): string {
  const rules = pass.map((p) => ({ ...p, of: `${points(p.need)}/${points(sum(skills.filter((s) => p.skills.includes(s.id)).map(mostOf)))} điểm` }));
  return rules.length === 1 ? `Từ ${rules[0].of} là đạt.` : `Đạt khi ${both(rules.map((r) => `${r.name} từ ${r.of}`))}.`;
}

/** What is missing: "Còn thiếu 9 điểm ở phần nói để đạt." */
export const shortText = ({ short }: MockResult): string => `Còn thiếu ${both(short.map((s) => `${points(s.missing)} điểm${s.name ? ` ở ${s.name}` : ""}`))} để đạt.`;
