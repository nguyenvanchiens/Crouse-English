import { MOCK_PASS, MOCK_SKILLS, type MockMark, type MockSkill } from "@/content/mock-exam";

/** What the learner marked, by `<skill>/<mark>`: how many were right; nothing for what is not marked yet. */
export type Marked = Readonly<Record<string, number>>;

export const markKey = (skill: MockSkill, mark: MockMark): string => `${skill.id}/${mark.id}`;
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const mostOf = (skill: MockSkill): number => sum(skill.marks.map((m) => m.of * m.each));

export interface MockResult {
  total: number;
  /** marks still to give */
  left: number;
  passed: boolean;
  /** the skills all marked that are under the pass mark themselves, the one that costs the most points first */
  weak: MockSkill[];
}

export function mockResult(marked: Marked): MockResult {
  const all = MOCK_SKILLS.map((skill) => {
    const given = skill.marks.map((m) => ({ m, n: marked[markKey(skill, m)] }));
    return { skill, left: given.filter((x) => x.n === undefined).length, points: sum(given.map(({ m, n }) => (n ?? 0) * m.each)), most: mostOf(skill) };
  });
  const total = sum(all.map((x) => x.points));
  return {
    total,
    left: sum(all.map((x) => x.left)),
    passed: total >= MOCK_PASS,
    weak: all
      .filter((x) => x.left === 0 && x.points < (x.most * MOCK_PASS) / 100)
      .sort((a, b) => b.most - b.points - (a.most - a.points))
      .map((x) => x.skill),
  };
}
