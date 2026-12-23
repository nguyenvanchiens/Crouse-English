import Link from "next/link";
import { Circle, ClipboardCheck, PlayCircle, Video } from "lucide-react";
import type { Course } from "@/content/types";
import { lessonMark } from "@/components/course/lesson-mark";
import type { ProgressState } from "@/lib/progress-core";

export function LessonSidebar({
  course,
  currentSlug,
  state,
  onNavigate,
}: {
  course: Course;
  currentSlug: string;
  state: ProgressState;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Mục lục khóa học" className="space-y-6">
      {course.modules.map((m, mi) => (
        <div key={m.id}>
          <p className="text-sm font-semibold text-ink-soft">Chương {mi + 1}</p>
          <p className="font-display text-lg font-bold leading-tight">{m.title}</p>
          <ul className="mt-2 space-y-1">
            {m.lessons.map((l) => {
              const current = l.slug === currentSlug;
              const mark = lessonMark(state, course, l);
              const Icon = current ? PlayCircle : (mark?.Icon ?? (l.review ? ClipboardCheck : Circle));
              return (
                <li key={l.slug}>
                  <Link
                    href={`/hoc/${course.slug}/${l.slug}`}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 text-[0.95rem] ${
                      current ? "border-2 border-ink bg-sun font-semibold" : "hover:bg-sun-soft"
                    }`}
                  >
                    <Icon className={`size-5 shrink-0 ${current ? "" : (mark?.tone ?? "")}`} aria-hidden />
                    <span className="flex-1">{l.title}</span>
                    {l.media?.kind === "youtube" && (
                      <>
                        <Video className="size-4 shrink-0 text-ink-soft" aria-hidden />
                        <span className="sr-only">(có video)</span>
                      </>
                    )}
                    {mark && <span className="sr-only">({mark.note})</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
