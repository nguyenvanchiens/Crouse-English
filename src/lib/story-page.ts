import type { LectureStep, MultipleChoiceExercise, TaskStep } from "@/content/types";
import type { Story, StorySource } from "@/content/stories/types";
import type { ClipFile } from "./sound";
import type { GlossPiece } from "./practice";
import { storyGloss } from "./story-gloss";

/** A story as its page is sent it. */
export interface StoryPageData {
  slug: string;
  title: string;
  lead: string;
  paras: { pieces: GlossPiece[]; vi: string }[];
  sound: ClipFile & { at: number[]; seconds: number };
  /** whose voice it is */
  voice: string;
  asks: MultipleChoiceExercise[];
  words: Story["words"];
  point: LectureStep;
  drill: Story["drill"];
  retell: TaskStep;
  /** minutes to talk */
  talk: number;
}

export const storySound = (s: Pick<Story, "slug" | "sound">): string => `/du-lieu/truyen/${s.slug}.${s.sound}.mp3`;

const VOICE: Record<StorySource["kind"], string> = { voa: "Giọng đọc của người Mỹ thật", original: "Giọng đọc của người thật", own: "Giọng máy" };

export function storyPage(s: Story): StoryPageData {
  const pieces = storyGloss(s.level, s.paras.map((p) => p.en), s.gloss);
  return {
    slug: s.slug,
    title: s.title,
    lead: s.lead,
    paras: s.paras.map((p, i) => ({ pieces: pieces[i], vi: p.vi })),
    sound: { src: storySound(s), bytes: s.bytes, at: s.at, seconds: s.seconds },
    voice: VOICE[s.source.kind],
    asks: s.asks.map((a, i) => ({ kind: "multiple-choice", id: `t-${s.slug}-q${i + 1}`, prompt: a.q, options: a.options, answer: a.answer, explain: a.explain })),
    words: s.words,
    point: { type: "lecture", title: s.point.title, blocks: s.point.blocks },
    drill: s.drill,
    retell: { type: "task", ...s.retell },
    talk: s.level === "A1" || s.level === "A2" ? 1 : 2,
  };
}
