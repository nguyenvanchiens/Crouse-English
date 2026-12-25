import { lessonIcon } from "@/content/pictures";

/** A lesson's own little picture, square, a decoration: its size comes from the class. `fallback` stands in for a lesson that has none. */
export function LessonIcon({ course, lesson, className = "", fallback = null }: { course: string; lesson: string; className?: string; fallback?: React.ReactNode }) {
  const icon = lessonIcon(course, lesson);
  if (!icon) return fallback;
  const { src, cols, rows, at } = icon;
  const along = (n: number, of: number) => (of > 1 ? `${(100 * n) / (of - 1)}%` : "0%");
  return (
    <span
      aria-hidden
      className={`block aspect-square bg-no-repeat ${className}`}
      style={{ backgroundImage: `url(${src})`, backgroundSize: `${100 * cols}% ${100 * rows}%`, backgroundPosition: `${along(at % cols, cols)} ${along(Math.floor(at / cols), rows)}` }}
    />
  );
}
