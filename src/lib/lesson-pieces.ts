import type { Course } from "@/content/types";
import { flattenLessons } from "./course-utils";
import type { Piece } from "./listen-again";
import { packParts, realAfter } from "./pack-parts";
import type { Scene, SceneAsk } from "./practice";

/*
 * The conversations and the real people of a course cut into the pieces their questions are about, for the end of a
 * review (see listen-again.ts). Read at build time only: it brings every text of the short sessions with it.
 */

/** Some lines of a scene as a scene of their own, in the same recording. */
function cutScene(scene: Scene, { from, to }: SceneAsk): Scene {
  const { joins, sound, ...rest } = scene;
  const inside = (joins ?? []).filter((at) => at > from && at < to).map((at) => at - from);
  return {
    ...rest,
    lines: scene.lines.slice(from, to),
    ...(sound ? { sound: { ...sound, times: sound.times.slice(from, to) } } : {}),
    ...(inside.length > 0 ? { joins: inside } : {}),
  };
}

/** Every piece of a course, in the order of its lessons; none for a course whose lessons have no parts. */
export function coursePieces(course: Course): Piece[] {
  return flattenLessons(course).flatMap(({ lesson }) => {
    const parts = packParts(course, lesson);
    if (!parts) return [];
    const heard = { talk: parts.talk, hear: parts.hear ?? realAfter(course, lesson) };
    return (["talk", "hear"] as const).flatMap((of) => {
      const { scene, asks = [] } = heard[of] ?? {};
      return scene ? asks.map((ask): Piece => ({ lesson: lesson.slug, title: lesson.title, of, ...(of === "hear" && parts.hear ? { apart: true as const } : {}), scene: cutScene(scene, ask), exercise: ask.exercise })) : [];
    });
  });
}
