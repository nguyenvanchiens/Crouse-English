import { fork } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { REVIEWS_IN_A_ROW } from "@/lib/due";
import { PARTS } from "@/lib/part-marks";
import { SESSION_SECONDS } from "@/lib/practice-time";
import { A2_ONE_A_DAY, A2_TWO_A_DAY, AT, B1_ONE_A_DAY, B1_TWO_A_DAY, B2_ONE_A_DAY, B2_TWO_A_DAY, C1_ONE_A_DAY, C1_TWO_A_DAY, DAYS, daysOf, EACH, KINDS, ONE_A_DAY, TWO_A_DAY, type Kind } from "./kinds";
import type { AtTest, Look, SessionKind, Story, Took } from "./sim";
import type { Job, Lived } from "./worker";

/*
 *   npx vite-node --config vitest.config.ts tools/learner-sim/run.ts               every kind of learner, four of each, for half a year (about a minute); EACH=16 for more of each
 *   npx vite-node --config vitest.config.ts tools/learner-sim/run.ts quick topic   only the kinds with one of these words in their name
 *
 * It fails when a promise of the site is broken: by an end screen or by where the main button leads, written down as
 * the learners go (see sim.ts and watch.ts), or in what a kind of learner has reached (see `limits`). With WHY=1 it
 * prints every case, not only the first of each. With SITE=folder the learners study on the code of another copy of
 * this repo: to compare two versions of the rules, or to see that a rule broken on purpose is noticed.
 */

/** Processes that live the learners, beside this one. */
const WORKERS = 5;

/** Unless a kind of learner says otherwise (see kinds.ts). */
const LATE = [90, 10] as const;
const MISTAKES = 20;
const UNTAUGHT = 10;
/** Of ten words due, nine are asked no more than so many days after their day. */
const WAITED = 2;
/** Of ten sessions put together, nine take no longer than this: "about five minutes"; a message takes one more, and so does a text of B1; those of B2 and C1 take up to two. */
const LONGEST: Record<string, number> = { A1: 1.2 * SESSION_SECONDS, A2: 1.25 * SESSION_SECONDS, B1: 1.3 * SESSION_SECONDS, B2: 1.4 * SESSION_SECONDS, C1: 1.4 * SESSION_SECONDS };

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(process.env.SITE ?? join(here, "../.."));
/** A session of new words shows eight of them and asks each three times: "6 phút" on the button (bunch-text.ts). */
const LONGEST_BUNCH = 1.27 * SESSION_SECONDS;
const only = process.argv.slice(2);
const kinds = Object.entries(KINDS).filter(([name]) => only.length === 0 || only.some((w) => name.includes(w)));

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: readonly number[]) => sum(xs) / xs.length;
/** What this share of them does not go over. */
const within = (xs: readonly number[], share: number) => [...xs].sort((a, b) => a - b)[Math.max(0, Math.ceil(share * xs.length) - 1)];
const one = (x: number) => (Math.round(10 * x) / 10).toFixed(1);
const minutes = (seconds: number) => one(seconds / 60);
const percent = (part: number, of: number) => `${Math.round((100 * part) / of)}%`;
/** "207-213", or "4" when they are all the same. */
const range = (xs: readonly number[]): string => [...new Set([Math.min(...xs), Math.max(...xs)])].join("-");
/** The first and the last of some shares, as "480/626". */
const range2 = (xs: readonly string[]): string => [...new Set([...xs].sort())].filter((_, i, all) => i === 0 || i === all.length - 1).join("-");
const planned = (took: readonly Took[]) => took.map(([x]) => x);
const played = (took: readonly Took[]) => took.map(([, x]) => x);
const tookOf = (stories: readonly Story[], kind?: SessionKind) => stories.flatMap((s) => (kind ? (s.took[kind] ?? []) : Object.values(s.took).flat()));
const waitedOf = (stories: readonly Story[]) => stories.flatMap((s) => Object.entries(s.waited).flatMap(([late, n]) => Array<number>(n).fill(Number(late))));
const testsOf = (stories: readonly Story[]) => stories.flatMap((s) => (s.test ? [s.test] : []));

const levelOf = (kind: Kind) => kind.level ?? "A1";

/** What a kind of learner must have reached. */
function limits(kind: Kind, stories: readonly Story[], fail: (what: string) => void) {
  const at = (day: number, f: (l: Look) => number) => mean(stories.map((s) => f(s.looks[day])));
  const unkept = sum(stories.map((s) => s.named - s.asked));
  if (unkept > 0) fail(`${unkept} words promised for the next day were not asked`);
  const row = Math.max(...stories.map((s) => s.row));
  if (row > REVIEWS_IN_A_ROW) fail(`${row} reviews in a row, more than ${REVIEWS_IN_A_ROW}`);
  if (kind.hopeless && at(DAYS, (l) => l.levels) > 0) fail("a level passed with nothing ever right");

  const { late = LATE, mistakes = MISTAKES, untaught = UNTAUGHT, waited: most = WAITED } = kind;
  if (late) {
    const [from, words] = late;
    for (const day of AT.filter((d) => d >= from)) {
      if (at(day, (l) => l.late) > words) fail(`${Math.round(at(day, (l) => l.late))} words more than a week late on day ${day}`);
      if (at(day, (l) => l.mistakesDue) > mistakes) fail(`${Math.round(at(day, (l) => l.mistakesDue))} mistakes due at once on day ${day}`);
    }
    const waited = within(waitedOf(stories), 0.9);
    if (waited > most) fail(`words due wait ${waited} days, for 9 in 10 of them`);
  }
  if (at(90, (l) => l.topic) < (kind.topic ?? 0)) fail(`${Math.round(at(90, (l) => l.topic))} words asked of the topic added, by day 90`);
  if (at(DAYS, (l) => l.taught) > (kind.unasked ?? Infinity)) fail(`${Math.round(at(DAYS, (l) => l.taught))} words of full lessons never asked, though the reviews offered were taken`);

  const tests = testsOf(stories);
  if (kind.tested && tests.length < stories.length) fail(`the test of ${levelOf(kind)} never came in ${daysOf(kind)} days`);
  const left = tests.length > 0 ? mean(tests.map((t) => t.left.length)) : 0;
  if (untaught !== null && left > untaught) fail(`${Math.round(left)} of ${levelOf(kind)}'s ${tests[0].words} words never taught when its test comes\n    learner 1, day ${tests[0].day}: ${tests[0].left.join(", ")}`);
}

function print(name: string, kind: Kind, stories: readonly Story[]) {
  console.log(`\n${name}  (${stories.length} learners, ${daysOf(kind)} days)`);
  const rows = AT.map((day) => {
    const at = (f: (l: Look) => number) => Math.round(mean(stories.map((s) => f(s.looks[day]))));
    return [
      `day ${day}`,
      {
        "known/met": `${at((l) => l.known)}/${at((l) => l.met)}`,
        due: at((l) => l.due),
        "late >7 days": at((l) => l.late),
        "never asked": at((l) => l.taught),
        "never taught": at((l) => l.added),
        "mistakes due/kept/fixed": `${at((l) => l.mistakesDue)}/${at((l) => l.mistakes)}/${at((l) => l.fixed)}`,
        lessons: at((l) => l.lessons),
        levels: at((l) => l.levels),
        ...(kind.topicOn ? { "of the topic": at((l) => l.topic) } : {}),
      },
    ];
  });
  console.table(Object.fromEntries(rows));
  const all = (f: (s: Story) => number) => sum(stories.map(f));
  console.log(
    `reviews ${percent(all((s) => s.reviews), all((s) => s.sessions))} of sessions, ${Math.max(...stories.map((s) => s.row))} in a row at most; words promised for the next day and asked ${all((s) => s.asked)}/${all((s) => s.named)}, end screens kept ${all((s) => s.kept)}/${all((s) => s.promises)}`,
  );
  const took = played(tookOf(stories));
  const waited = waitedOf(stories);
  if (took.length > 0) console.log(`a session ${minutes(within(took, 0.5))} minutes, 9 in 10 within ${minutes(within(took, 0.9))}; of 10 words due 9 asked within ${within(waited, 0.9)} days of their day (${one((100 * waited.filter((d) => d <= WAITED).length) / waited.length)}% within ${WAITED}), the last after ${within(waited, 1)}`);
  const tests = testsOf(stories);
  if (tests.length > 0) console.log(`the test of ${levelOf(kind)} on day ${range(tests.map((t) => t.day))}, after ${range(tests.map((t) => t.sessions))} sessions; of its ${tests[0].words} words ${range(tests.map((t) => t.left.length))} never taught`);
}

/** From the first session to the test of their level. */
function untilTheTest(tests: readonly AtTest[]) {
  const [sessions, reviews] = [tests.map((t) => t.sessions), tests.map((t) => t.reviews)];
  const spread = (xs: readonly number[]) => `${Math.round(mean(xs))} (${range(xs)})`;
  const took = tests.flatMap((t) => t.took);
  const seconds = tests.map((t) => sum(played(t.took)));
  return {
    sessions: spread(sessions),
    days: spread(tests.map((t) => t.day)),
    reviews: percent(sum(reviews), sum(sessions)),
    "words met": `${range(tests.map((t) => t.words - t.left.length))} of ${tests[0].words}`,
    "words by topic": range2(tests.map((t) => t.bank)),
    "a session, minutes": `${minutes(within(planned(took), 0.5))}, played ${minutes(within(played(took), 0.5))}`,
    "a day, minutes": minutes(mean(tests.map((t, i) => seconds[i] / t.days))),
    "in all, hours": one(mean(seconds) / 3600),
  };
}

const jobs: Job[] = kinds.flatMap(([kind]) => Array.from({ length: EACH }, (_, learner) => ({ kind, learner })));
const lived = new Map<string, Story[]>(kinds.map(([kind]) => [kind, []]));
const began = Date.now();

// the learners and the site's code as one file: a process has it read in no time
const folder = mkdtempSync(join(tmpdir(), "learner-sim-"));
const file = join(folder, "worker.mjs");
await build({ entryPoints: [join(here, "worker.ts")], bundle: true, platform: "node", format: "esm", outfile: file, alias: { "@": join(site, "src") }, sourcemap: "inline", logLevel: "warning" });
await stop();

/** One process: given the next learner as soon as it is done with the one before, until none is left. */
const waiting = [...jobs];
const worker = () =>
  new Promise<void>((done, failed) => {
    const child = fork(file, { execArgv: ["--enable-source-maps"] });
    let busy: Job | undefined;
    child.on("message", (m: Lived | "ready") => {
      if (m !== "ready") lived.get(m.kind)![m.learner] = m.story;
      busy = waiting.shift();
      if (busy) child.send(busy);
      else child.disconnect();
    });
    child.on("exit", (code) => (busy || code ? failed(new Error(`a process ended with ${code} on ${JSON.stringify(busy)}`)) : done()));
  });
await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, worker)).finally(() => rmSync(folder, { recursive: true, force: true }));

const broken: string[] = [];
for (const [name, kind] of kinds) {
  const stories = lived.get(name)!;
  print(name, kind, stories);
  const fail = (what: string) => broken.push(`${name}: ${what}`);
  limits(kind, stories, fail);
  const seen = stories.flatMap((s, learner) => s.broken.map((b) => ({ ...b, learner: learner + 1 })));
  for (const what of new Set(seen.map((b) => b.what))) {
    const cases = seen.filter((b) => b.what === what);
    const shown = process.env.WHY ? cases : cases.slice(0, 1);
    fail(`${what}, ${cases.length} times${shown.map((b) => `\n    learner ${b.learner}, day ${b.day}: ${b.how}`).join("")}`);
  }
}

const everyone = [...lived.values()].flat();
const SESSIONS: SessionKind[] = [...PARTS, "lesson", "chapter", "bunch", "review"];
const clock = SESSIONS.flatMap((kind) => {
  const took = tookOf(everyone, kind);
  if (took.length === 0) return [];
  const longest = within(planned(took), 0.9);
  for (const [level, usual] of Object.entries(LONGEST)) {
    const most = kind === "bunch" ? Math.max(usual, LONGEST_BUNCH) : usual;
    const its = tookOf(kinds.flatMap(([name, x]) => (levelOf(x) === level ? (lived.get(name) ?? []) : [])), kind);
    if (its.length > 0 && within(planned(its), 0.9) > most) broken.push(`${level}: a session of "${kind}" takes ${minutes(within(planned(its), 0.9))} minutes, for 9 in 10 of them within`);
  }
  return [[kind, { sessions: took.length, median: minutes(within(planned(took), 0.5)), "9 in 10 within": minutes(longest), "played: median": minutes(within(played(took), 0.5)), "played: 9 in 10 within": minutes(within(played(took), 0.9)) }] as const];
});
console.log("\nHow long a session takes, in minutes: as it is put together, and played, with the questions that come back");
console.table(Object.fromEntries(clock));

const reports = [ONE_A_DAY, TWO_A_DAY, A2_ONE_A_DAY, A2_TWO_A_DAY, B1_ONE_A_DAY, B1_TWO_A_DAY, B2_ONE_A_DAY, B2_TWO_A_DAY, C1_ONE_A_DAY, C1_TWO_A_DAY].flatMap((name) => {
  const tests = testsOf(lived.get(name) ?? []);
  return tests.length > 0 ? [[name, untilTheTest(tests)] as const] : [];
});
if (reports.length > 0) {
  console.log("\nFrom the first session to the test of the level");
  console.table(Object.fromEntries(reports));
}

console.log(`\n${jobs.length} learners in ${Math.round((Date.now() - began) / 1000)} s`);
console.log(broken.length === 0 ? "Every promise was kept." : `BROKEN (to see every case of one: WHY=1 and the name of its kind of learner)\n${broken.join("\n")}`);
process.exitCode = broken.length === 0 ? 0 : 1;
