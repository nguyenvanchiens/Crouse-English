import type { DiscussPart, DrillPart, ExamSet, ListenPart, ReadPart, SetPart, SetPicture, SetSound, TalkPart, WritePart } from "@/content/exam-sets/types";
import { scenePicture } from "@/content/pictures";
import type { LectureStep, Level } from "@/content/types";
import type { GlossPiece } from "./practice";
import type { ClipFile } from "./sound";
import { storyGloss } from "./story-gloss";

/** Several lines in one recording: where each begins. */
export interface LinesSound extends ClipFile {
  at: number[];
  seconds: number;
}
type Heard<P> = Omit<P, "sound"> & { sound: LinesSound };
type Shown<P> = Omit<P, "pictures"> & { pictures: { src: string; alt: string }[] };
export type TalkPage = Shown<Heard<TalkPart>>;
export type WritePage = Shown<WritePart>;
export type ReadPage = Omit<ReadPart, "texts" | "gloss"> & { texts: { title?: string; paras: GlossPiece[][] }[] };
export type PartPage = Heard<ListenPart> | ReadPage | DrillPart | TalkPage | Heard<DiscussPart> | WritePage;

/** A set as its page is sent it. */
export interface SetPageData {
  slug: string;
  level: Level;
  how: LectureStep;
  parts: PartPage[];
}

/** The recording of a part, counted from 0. */
export const setSound = (slug: string, part: number, hash: string): string => `/du-lieu/luyen-thi/${slug}-${part + 1}.${hash}.mp3`;

/** What is said in a part, line by line, in the order of its recording; empty for one that has none. */
export const saidIn = (p: SetPart): string[] =>
  p.kind === "listen" ? p.lines.map((l) => l.en) : p.kind === "talk" ? [...p.model, ...p.follow.map((f) => f.q)] : p.kind === "discuss" ? p.turns.map((t) => t.partner) : [];

export function setPage(s: ExamSet): SetPageData {
  const heard = (sound: SetSound | undefined, i: number): LinesSound => {
    if (!sound) throw new Error(`${s.slug}: part ${i + 1} has no recording`);
    return { src: setSound(s.slug, i, sound.hash), bytes: sound.bytes, at: sound.at, seconds: sound.seconds };
  };
  const shown = (pictures: SetPicture[] = []) => pictures.map((x) => ({ src: scenePicture(x.lesson) ?? "", alt: x.shows }));
  const part = (p: SetPart, i: number): PartPage => {
    switch (p.kind) {
      case "listen":
      case "discuss":
        return { ...p, sound: heard(p.sound, i) };
      case "talk":
        return { ...p, sound: heard(p.sound, i), pictures: shown(p.pictures) };
      case "write":
        return { ...p, pictures: shown(p.pictures) };
      case "read": {
        const { gloss, texts, ...rest } = p;
        return { ...rest, texts: texts.map((t) => ({ title: t.title, paras: storyGloss(s.level, t.paras, gloss) })) };
      }
      case "drill":
        return p;
    }
  };
  return { slug: s.slug, level: s.level, how: { type: "lecture", title: s.how.title, blocks: s.how.blocks }, parts: s.parts.map(part) };
}

const wordsOf = (texts: readonly string[]): number => texts.reduce((n, t) => n + t.split(/\s+/).filter(Boolean).length, 0);

/** What a learner does in a set, all of it once: seconds it takes, English words heard, read, said and written, and seconds of listening. */
export function setWork(s: Pick<ExamSet, "parts">) {
  const work = { seconds: 150, heard: 0, heardSeconds: 0, read: 0, said: 0, wrote: 0 };
  for (const p of s.parts) {
    const sound = "sound" in p ? (p.sound?.seconds ?? 0) : 0;
    const heard = wordsOf(saidIn(p));
    work.heard += heard;
    work.heardSeconds += sound;
    // heard twice, then once more with its lines in sight
    if (p.kind === "listen") work.seconds += 3 * sound + 12 * p.items.length;
    if (p.kind === "read") {
      const read = wordsOf(p.texts.flatMap((t) => t.paras));
      work.read += read;
      work.seconds += (read / 110) * 60 + 35 * p.items.length;
    }
    if (p.kind === "drill") work.seconds += 10 * (p.words?.length ?? 0) + 25 * p.items.length;
    if (p.kind === "talk") {
      const said = wordsOf([...p.model, ...p.follow.map((f) => f.model)]);
      work.said += said;
      work.read += said;
      work.seconds += 60 + 60 * p.talk + 45 * p.follow.length + sound;
    }
    if (p.kind === "discuss") {
      const said = wordsOf(p.turns.map((t) => t.model));
      work.said += said;
      work.read += said;
      work.seconds += sound + 30 * p.turns.length;
    }
    if (p.kind === "write") {
      // ten words a minute, and four minutes to plan it and to compare
      work.wrote += p.minWords;
      work.read += wordsOf([p.model, ...(p.given ?? []).flatMap((g) => g.lines)]);
      work.seconds += 6 * p.minWords + 240;
    }
  }
  return work;
}
/** Minutes, in fives from ten up. */
export function setMinutes(s: Pick<ExamSet, "parts">): number {
  const minutes = setWork(s).seconds / 60;
  return minutes < 10 ? Math.round(minutes) : 5 * Math.round(minutes / 5);
}
