import type { Course } from "@/content/types";
import { flattenLessons } from "./course-utils";
import { lessonScenes } from "./lesson-scenes";
import type { RealEntry } from "./real-list";

/** Every passage of real people, level by level, in the order of the lessons. Read at build time only: it goes through all the texts. */
export const realIndex = (courses: readonly Course[]): RealEntry[] =>
  courses
    .filter((c) => c.goal === "lo-trinh" && c.status === "open")
    .flatMap((c) =>
      flattenLessons(c).flatMap(({ lesson }) => {
        const scene = lessonScenes(c, lesson)?.hear?.scene;
        if (!scene) return [];
        return {
          courseSlug: c.slug,
          courseTitle: c.title,
          level: c.level,
          lessonSlug: lesson.slug,
          lessonTitle: lesson.title,
          title: scene.title,
          ...(scene.by && { by: scene.by }),
          who: [...new Set(scene.lines.map((l) => l.who))],
          seconds: Math.round(scene.sound?.times.at(-1)?.[1] ?? 0),
        };
      }),
    );
