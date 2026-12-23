import { REVIEWS_IN_A_ROW } from "@/lib/due";
import { addDays, emptyState, vocabKey, type ProgressState } from "@/lib/progress-core";
import { live, summaries, type Learner, type Story } from "./sim";

/*
 *   npx vite-node --config vitest.config.ts tools/learner-sim/run.ts               every kind of learner, four of each, for half a year (about a minute)
 *   npx vite-node --config vitest.config.ts tools/learner-sim/run.ts quick topic   only the kinds with one of these words in their name
 *
 * It fails when a promise of the review is broken: see `fail`. With WHY=1 it prints each end screen that was not kept.
 */

/** A learner, and what the review must have reached with them when that is not the usual. */
interface Kind extends Learner {
  /** from this day on, no more than so many words more than a week late; null: never */
  late?: readonly [day: number, most: number] | null;
  /** on the last day, no more than so many words of full lessons never asked */
  unasked?: number;
  /** of the topic added, at least so many words asked by day 90 */
  topic?: number;
}
const LATE = [90, 10] as const;

/** Progress left by the site before it had one queue: two months of quick practice, 278 words long overdue. */
const oldPile = (): ProgressState => {
  const words = summaries.filter((c) => c.goal === "lo-trinh").flatMap((c) => c.modules.flatMap((m) => m.lessons).flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => vocabKey(c.slug, w.word)) : []))));
  const lessons = summaries.find((c) => c.slug === "tieng-anh-a1")!.modules.flatMap((m) => m.lessons).filter((l) => !l.final);
  return {
    ...emptyState(),
    srs: Object.fromEntries([...new Set(words)].slice(0, 278).map((k, i) => [k, { box: i % 4, due: addDays("2026-12-20", -(i % 40)) }])),
    practiced: Object.fromEntries(lessons.map((l) => [`tieng-anh-a1/${l.slug}`, { n: 2, best: 85, at: "2026-12-20T12:00:00.000Z", covered: true }])),
  };
};

/** Who gets a third of the questions wrong, and forgets fast. */
const SLOW = { right: 0.65, half: 0.9, gain: 1.75 };

const KINDS: Record<string, Kind> = {
  "quick, 1 a day": { sessions: 1 },
  "quick, 2 a day": { sessions: 2 },
  "quick, the pronunciation course first": { sessions: 1, start: () => ({ ...emptyState(), enrolled: ["phat-am-ipa"] }) },
  "quick, every other day": { sessions: 1, away: (d) => d % 2 === 1 },
  "quick, 65% right": { sessions: 1, ...SLOW },
  "quick, away for 20 days": { sessions: 1, away: (d) => d >= 40 && d < 60 },
  "quick, 65% right, away for 20 days": { sessions: 1, away: (d) => d >= 40 && d < 60, ...SLOW },
  // these three take on more than they then come to go over
  "quick, 65% right, 5 a day for two weeks, then 1": { sessions: (d) => (d < 14 ? 5 : 1), ...SLOW, late: [180, 10] },
  "quick, goes past every second review": { sessions: 1, skips: true, late: [90, 25] },
  "quick, an old pile of 278": { sessions: 1, start: oldPile, late: [180, 60] },
  "quick, a word of their own a week": { sessions: 1, ownEvery: 7 },
  "quick, topic added on day 10": { sessions: 1, topicOn: 10, topic: 20 },
  "full, 1 a day, 1 quick a day": { sessions: 1, full: () => true },
  "full instead of quick, 1 a day": { sessions: 1, inFull: true },
  "full, 2 lessons a week, 1 quick a day": { sessions: 1, full: (d) => d % 7 === 0 || d % 7 === 3 },
  "full, 2 a week, 1 quick, topic on day 10": { sessions: 1, full: (d) => d % 7 === 0 || d % 7 === 3, topicOn: 10, topic: 20 },
  "full, 2 a week, 1 quick, 65% right": { sessions: 1, full: (d) => d % 7 === 0 || d % 7 === 3, ...SLOW },
  "full, 2 a week, 1 quick, the reviews offered": { sessions: 1, extra: true, full: (d) => d % 7 === 0 || d % 7 === 3, unasked: 30 },
  "full, 1 a day, 2 quick a day": { sessions: 2, full: () => true },
  "hopeless, 1 a day": { sessions: 1, hopeless: true, late: null },
};

const only = process.argv.slice(2);
const DAYS = 180;
const AT = [14, 30, 60, 90, 180];
const EACH = 4;
/** Mistakes due at once, from the same day on as the words. */
const MISTAKES_MAX = 20;
const mean = (xs: number[]) => Math.round((10 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 10;
const broken: string[] = [];

for (const [name, learner] of Object.entries(KINDS)) {
  if (only.length > 0 && !only.some((w) => name.includes(w))) continue;
  const began = Date.now();
  const stories: Story[] = [];
  for (let i = 0; i < EACH; i++) stories.push(await live(learner, 4001 + i * 7919, DAYS, AT));
  const of = (f: (s: Story) => number) => mean(stories.map(f));
  console.log(`\n${name}  (${Math.round((Date.now() - began) / 1000)} s)`);
  console.table(
    Object.fromEntries(
      AT.map((d) => {
        const at = (f: (l: Story["looks"][number]) => number) => Math.round(of((s) => f(s.looks[d])));
        return [
          `day ${d}`,
          {
            "known/met": `${at((l) => l.known)}/${at((l) => l.met)}`,
            due: at((l) => l.due),
            "late >7 days": at((l) => l.late),
            "never asked": at((l) => l.taught),
            "mistakes due/kept/fixed": `${at((l) => l.mistakesDue)}/${at((l) => l.mistakes)}/${at((l) => l.fixed)}`,
            lessons: at((l) => l.lessons),
            levels: at((l) => l.levels),
            ...(learner.topicOn ? { "topic asked/left": `${at((l) => l.topic)}/${at((l) => l.added)}` } : {}),
          },
        ];
      }),
    ),
  );
  const named = stories.reduce((n, s) => n + s.named, 0);
  const asked = stories.reduce((n, s) => n + s.asked, 0);
  console.log(
    `reviews ${Math.round((100 * of((s) => s.reviews)) / of((s) => s.sessions))}% of sessions, ${Math.max(...stories.map((s) => s.row))} in a row at most; words promised for the next day and asked ${asked}/${named}, end screens kept ${stories.reduce((n, s) => n + s.kept, 0)}/${stories.reduce((n, s) => n + s.promises, 0)}`,
  );
  const fail = (what: string) => broken.push(`${name}: ${what}`);
  if (asked < named) fail(`${named - asked} words promised for the next day were not asked`);
  if (stories.some((s) => s.kept < s.promises)) fail("an end screen promised something else than the next day brought");
  if (stories.some((s) => s.row > REVIEWS_IN_A_ROW)) fail(`more than ${REVIEWS_IN_A_ROW} reviews in a row`);
  if (stories.some((s) => s.falseLevelUp > 0)) fail("a level up without a test passed");
  if (stories.some((s) => s.empty > 0)) fail("a session with nothing to ask");
  if (learner.hopeless && of((s) => s.looks[DAYS].levels) > 0) fail("a level passed with nothing ever right");
  const late = learner.late === undefined ? LATE : learner.late;
  for (const d of late ? AT.filter((x) => x >= late[0]) : []) {
    if (of((s) => s.looks[d].late) > late![1]) fail(`words left more than a week late on day ${d}`);
    if (of((s) => s.looks[d].mistakesDue) > MISTAKES_MAX) fail(`mistakes heaped up on day ${d}`);
  }
  if (of((s) => s.looks[90].topic) < (learner.topic ?? 0)) fail("the topic added is left aside");
  if (of((s) => s.looks[DAYS].taught) > (learner.unasked ?? Infinity)) fail("words of full lessons left never asked, though the reviews offered were taken");
}
console.log(broken.length === 0 ? "\nEvery promise was kept." : `\nBROKEN\n${broken.join("\n")}`);
process.exitCode = broken.length === 0 ? 0 : 1;
