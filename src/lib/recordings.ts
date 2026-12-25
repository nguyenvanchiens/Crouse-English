import clips from "@/content/audio/clips.json";
import dialogues from "@/content/audio/dialogues.json";
import said from "@/content/audio/said.json";
import type { Cut, Scene } from "./practice";

/*
 * The recordings of the lessons (tools/listening writes these files): their conversations, the passages of real
 * people, and the short things said one by one. Read at build time only.
 */

/** A recording, and when each line of it starts and ends. */
interface Recording {
  src: string;
  bytes: number;
  lines: number[][];
  /** lines that follow a cut */
  joins?: number[];
}
/** What is said one by one in a lesson's sessions, all in one recording: where each is in it, by exercise id or card. */
interface SaidRecording {
  src: string;
  bytes: number;
  cuts: Record<string, number[]>;
}
const CLIPS = clips as Record<string, Recording>;
const DIALOGUES = dialogues as Record<string, Recording>;
const SAID = said as Record<string, SaidRecording>;

const soundOf = (r: Recording | undefined): Pick<Scene, "sound" | "joins"> =>
  r ? { sound: { src: r.src, bytes: r.bytes, times: r.lines.map(([from, to]): [number, number] => [from, to]) }, ...(r.joins?.length ? { joins: r.joins } : {}) } : {};

/** A lesson's conversation. */
export const dialogueSound = (lesson: string) => soundOf(DIALOGUES[lesson]);
/** Its passage of real people. */
export const clipSound = (lesson: string) => soundOf(CLIPS[lesson]);

/** One of the short things said in a lesson; undefined when it was not recorded. */
export function saidCut(lesson: string, id: string): Cut | undefined {
  const r = SAID[lesson];
  const at = r?.cuts[id];
  return at && { src: r.src, bytes: r.bytes, from: at[0], to: at[1] };
}
