import type { Course, Lesson } from "@/content/types";
import { weakReviews } from "./final-test";
import { exerciseKey, type LessonOutcome } from "./progress-core";

/**
 * What a lesson done in full leaves for the review, from how its questions went the first time (by their ids): its
 * exercises, in the lesson's order. The questions about a text or a dialogue are left out, they make no sense without
 * it; and those by ear on a device that cannot read aloud (`tts`), which showed them in writing and could never ask
 * them again. A level test leaves only the chapters to go over: its questions are kept for the next attempt.
 */
export function lessonOutcome(course: Course, lesson: Lesson, answers: Record<string, boolean>, tts = true): LessonOutcome {
  if (lesson.final) return { weak: weakReviews(course, answers) };
  const asked = lesson.steps.flatMap((s) => (s.type === "exercise" ? s.items : [])).filter((x) => x.id in answers && (tts || x.kind !== "listen-choose"));
  return { exercises: asked.map((x) => ({ key: exerciseKey(course.slug, x.id), ok: answers[x.id] })) };
}
