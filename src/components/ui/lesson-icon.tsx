import { lessonIcon } from "@/content/pictures";
import { SpriteView } from "./sprite";

/** A lesson's own little picture, square, a decoration: its size comes from the class. `fallback` stands in for a lesson that has none. */
export function LessonIcon({ course, lesson, className, fallback = null }: { course: string; lesson: string; className?: string; fallback?: React.ReactNode }) {
  const icon = lessonIcon(course, lesson);
  return icon ? <SpriteView of={icon} className={className} /> : fallback;
}
