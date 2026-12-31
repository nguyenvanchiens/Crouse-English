import { setOf } from "@/content/exam-sets";
import { storyOf } from "@/content/stories";
import type { Lesson } from "@/content/types";
import { getCourses } from "@/lib/content";
import { spellingOf } from "@/lib/due";
import { lessonsOf } from "@/lib/learn-path";
import type { Item, Scene } from "@/lib/practice";
import { heardFor, sessionSeconds } from "@/lib/practice-time";
import { setWork } from "@/lib/exam-set-page";
import { storyPage } from "@/lib/story-page";
import type { Learner } from "./learner";
import { live } from "./sim";

/** One of the processes of whole.ts: somebody who knows no English and goes the whole way, from the first session of A1 to the test of C1. */

/** Somebody who begins with nothing; the hours are of the site alone. */
export const WAYS: Record<string, Learner> = {
  "1 session a day": { sessions: 1 },
  "2 sessions a day": { sessions: 2 },
  "3 sessions a day": { sessions: 3 },
  "4 sessions a day": { sessions: 4 },
  "4 a day, every lesson in full too": { sessions: 4, full: (d) => d % 2 === 0 },
};

/** What was heard, read, said and written, in English words, and for how long it was heard. */
export interface Did {
  heard: number;
  heardSeconds: number;
  read: number;
  said: number;
  wrote: number;
}
export interface Stage {
  course: string;
  day: number;
  sessions: number;
  hours: number;
  did: Did;
  /** words met so far, and those they would recall that day, as they are spelled */
  met: number;
  known: string[];
  /** stories read and sets of exam practice done so far */
  stories: number;
  sets: number;
  /** tests taken until this one was passed */
  tries: number;
}
export interface Life {
  way: string;
  stages: Stage[];
  /** the last day: the end of the path, or of the days they were given */
  end: Omit<Stage, "course" | "tries"> & { done: boolean; all: string[] };
}

const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const courses = (await getCourses()).filter((c) => c.status === "open");

export async function wholeLife(way: string, seed: number, days: number): Promise<Life> {
  const learner = WAYS[way];
  const did: Did = { heard: 0, heardSeconds: 0, read: 0, said: 0, wrote: 0 };
  let seconds = 0;
  let sessions = 0;
  let stories = 0;
  let sets = 0;
  const tries = new Map<string, number>();
  const life: Life = { way, stages: [], end: null! };

  const hear = (scene: Scene, from = 0, to = scene.lines.length) => {
    did.heard += scene.lines.slice(from, to).reduce((n, l) => n + count(l.en), 0);
    did.heardSeconds += heardFor(scene, from, to);
  };
  const play = (x: Item) => {
    switch (x.kind) {
      case "scene":
        return void (x.again || x.read || hear(x.scene, x.from, x.to));
      case "lines":
        return hear(x.scene);
      case "exercise":
        if (x.exercise.kind !== "listen-choose" || x.read) return;
        did.heard += count(x.exercise.audioText);
        did.heardSeconds += x.sound ? x.sound.to - x.sound.from : 0.45 * count(x.exercise.audioText);
        return;
      case "text":
        return void (did.read += count(x.text.paragraphs.join(" ")));
      case "speak":
        return void (did.said += count(x.sentence.en));
      case "ask":
        did.said += count(x.card.en[0]);
        did.heard += count(x.card.reply);
        did.heardSeconds += 0.45 * count(x.card.reply);
        return;
      case "tell":
        return void (did.said += "model" in x.own.write ? count(x.own.write.model) : x.own.write.frames.reduce((n, f) => n + count(`${f.before} ${f.sample} ${f.after}`), 0));
      case "frame":
        return void (did.wrote += count(x.frame.sample));
      case "compose":
        return void (did.wrote += "model" in x.own.write ? Math.round((x.own.write.minWords + count(x.own.write.model)) / 2) : 0);
    }
  };
  /** A lesson done in full, as long as the site says it is. */
  const whole = (lesson: Lesson) => {
    seconds += 60 * lesson.minutes;
    for (const s of lesson.steps) {
      if (s.type === "dialogue") {
        const n = s.lines.reduce((a, l) => a + count(l.en), 0);
        did.heard += n;
        did.heardSeconds += 0.45 * n;
        did.said += Math.round(n / 2);
      } else if (s.type === "reading") did.read += count(s.paragraphs.join(" "));
      else if (s.type === "speaking") did.said += s.sentences.reduce((a, x) => a + count(x.text), 0) + (s.free ? count(s.free.model) : 0);
      else if (s.type === "task") did.wrote += Math.round((s.minWords + count(s.model)) / 2);
    }
  };
  const spelled = (keys: string[]) => [...new Set(keys.map(spellingOf))];
  const now = (day: number, srs: Record<string, unknown>, recall: (k: string) => number) => ({
    day: day + 1,
    sessions,
    stories,
    sets,
    hours: Math.round(seconds / 360) / 10,
    did: { ...did },
    met: spelled(Object.keys(srs)).length,
    known: spelled(Object.keys(srs).filter((k) => recall(k) >= 0.5)),
  });

  await live(learner, seed, days, [], {
    session: (_kind, _course, _lesson, screens) => {
      sessions++;
      seconds += sessionSeconds(screens);
      screens.forEach(play);
    },
    full: (_course, lesson) => whole(lesson),
    read: (card) => {
      const { slug } = card;
      if ("minutes" in card) {
        const work = setWork(setOf(slug));
        sessions++;
        sets++;
        seconds += work.seconds;
        did.heard += work.heard;
        did.heardSeconds += work.heardSeconds;
        did.read += work.read;
        did.said += work.said;
        did.wrote += work.wrote;
        return;
      }
      const { words } = card;
      const { sound, asks, drill, retell, talk } = storyPage(storyOf(slug));
      const written = Math.round((retell.minWords + count(retell.model)) / 2);
      sessions++;
      stories++;
      // read while it is heard, once; three minutes for the point, and ten words a minute to write
      seconds += sound.seconds + 25 * asks.length + 180 + 15 * drill.length + 60 * (1 + talk) + 6 * written;
      did.heard += words;
      did.heardSeconds += sound.seconds;
      did.read += words;
      did.said += count(retell.model);
      did.wrote += written;
    },
    test: (course, score, day, state, recall) => {
      tries.set(course, (tries.get(course) ?? 0) + 1);
      // the test itself: twenty questions
      seconds += 20 * 14;
      if (score >= 70 && !life.stages.some((s) => s.course === course)) life.stages.push({ course, tries: tries.get(course)!, ...now(day, state.srs, recall) });
    },
    evening: (day, study, state, recall) => {
      const written = new Set(Object.keys(state.srs).map(spellingOf));
      const left = courses.flatMap((c) => (c.wordBank ?? []).flatMap((t) => t.words)).filter((w) => !written.has(w.word.toLowerCase())).length;
      const over = study === "done" && left === 0;
      if (over || day === days - 1) life.end = { ...now(day, state.srs, recall), done: over, all: spelled(Object.keys(state.srs)) };
      return over;
    },
  });
  return life;
}

/** The lessons on the way, in the order they come. */
export const onTheWay = () => courses.filter((c) => c.goal === "lo-trinh").flatMap((c) => lessonsOf(c).map((l) => ({ course: c.slug, lesson: l })));

if (process.send) {
  process.on("message", ({ way, seed, days }: { way: string; seed: number; days: number }) => void wholeLife(way, seed, days).then((life) => process.send!(life)));
  process.on("disconnect", () => process.exit());
  process.send("ready");
}
