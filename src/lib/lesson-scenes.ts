import type { Course, Exercise, Lesson } from "@/content/types";
import { packParts, realAfter } from "./pack-parts";
import type { Said, Scene, SceneAsk } from "./practice";
import { stretchOf } from "./scene";

/*
 * What the full lesson plays of a lesson learned by ear: its conversation, the replies and its real people, put
 * together at build time. A page takes only the types from here, else all the texts of the short sessions go with it.
 */

/** A scene and the lines each question is about, by the question's id: the first of them, and the one after the last. */
export interface HeardScene {
  scene: Scene;
  about: Record<string, [number, number]>;
}

export interface LessonScenes {
  talk: HeardScene;
  /** "Bạn đáp lại thế nào?" */
  replies: Said[];
  /** real people, where the lesson has some */
  hear?: HeardScene & { questions: Exercise[] };
}

/** A question by ear is about the lines it says again; another one, about the piece of the scene it is asked after. */
function aboutOf(scene: Scene, asks: readonly SceneAsk[]): HeardScene["about"] {
  const lines = scene.lines.map((l) => l.en);
  return Object.fromEntries(
    asks.map(({ from, to, exercise: x }) => {
      const said = x.kind === "listen-choose" ? stretchOf(lines, x.audioText) : null;
      return [x.id, said ? [said.from, said.to + 1] : [from, to]];
    }),
  );
}

export function lessonScenes(course: Course, lesson: Lesson): LessonScenes | undefined {
  const parts = packParts(course, lesson);
  if (!parts) return undefined;
  const { talk, hear = realAfter(course, lesson) } = parts;
  return {
    talk: { scene: talk.scene, about: aboutOf(talk.scene, talk.asks) },
    replies: talk.replies,
    ...(hear ? { hear: { scene: hear.scene, about: aboutOf(hear.scene, hear.asks), questions: hear.asks.map((a) => a.exercise) } } : {}),
  };
}
