"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Lock, Play } from "lucide-react";
import type { Course, Lesson } from "@/content/types";
import { LessonIcon } from "@/components/ui/lesson-icon";
import { formatHours, lessonParts } from "@/lib/course-utils";
import { hasBegun, lessonHref } from "@/lib/learn-path";
import { useProgress } from "@/lib/progress";
import type { ProgressState } from "@/lib/progress-core";
import { placeIn } from "@/lib/syllabus";
import { lessonMark } from "./lesson-mark";

/** "25 phút" under an hour, otherwise hours to the half: "2 giờ", "1,5 giờ". */
const chapterTime = (minutes: number) => (minutes < 60 ? `${minutes} phút` : `${formatHours(Math.round(minutes / 30) / 2)} giờ`);

const CORNER = "absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full";

/** A lesson with its picture; at the picture's corner whether it is the next one, or how far the learner is in it. `next`: what the next one is called. */
function LessonRow({ course, lesson, state, next }: { course: Course; lesson: Lesson; state: ProgressState; next: string | null }) {
  const mark = lessonMark(state, course, lesson);
  return (
    <Link href={lessonHref(course.slug, lesson.slug)} className={`flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-sun-soft sm:px-3 ${next ? "bg-sun-soft" : ""}`}>
      <span className="relative shrink-0" aria-hidden>
        <LessonIcon course={course.slug} lesson={lesson.slug} className="size-9" />
        {next ? (
          <span className={`${CORNER} border-2 border-ink bg-tangerine`}>
            <Play className="size-2.5 fill-ink" strokeWidth={3} />
          </span>
        ) : (
          mark && (
            <span className={`${CORNER} bg-card`}>
              <mark.Icon className={`size-[1.125rem] ${mark.tone}`} strokeWidth={2.5} />
            </span>
          )
        )}
      </span>
      <span className="min-w-0 flex-1 font-medium">
        {lesson.title}
        {next && <span className="block text-sm font-bold text-tangerine-ink">{next}</span>}
      </span>
      <span className="whitespace-nowrap text-sm text-ink-soft">{lesson.minutes} phút</span>
      {mark && <span className="sr-only">({mark.note})</span>}
    </Link>
  );
}

/** A course's chapters: the one of the learner's next lesson is open, the others are shut, until they open or shut one themselves. */
export function Syllabus({ course }: { course: Course }) {
  const { state, ready } = useProgress();
  const place = placeIn(course, state);
  const next = hasBegun(course, state) ? "Bài tiếp theo" : "Bắt đầu từ đây";
  const [byHand, setByHand] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-3">
      {course.modules.map((m, mi) => {
        const open = byHand[m.id] ?? m.id === place.chapter;
        return (
          <details
            key={m.id}
            open={open}
            onToggle={(e) => {
              const is = e.currentTarget.open;
              if (is !== open) setByHand((h) => ({ ...h, [m.id]: is }));
            }}
            className="clay-soft group"
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 rounded-[1.25rem] px-4 py-4 sm:gap-4 sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sky font-display text-lg font-extrabold">{mi + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl font-bold leading-snug">{m.title}</span>
                <span className="block text-sm font-semibold text-ink-soft">
                  {lessonParts(m.lessons).join(" · ")}
                  {" · "}
                  <span className="whitespace-nowrap">{chapterTime(m.lessons.reduce((n, l) => n + l.minutes, 0))}</span>
                </span>
              </span>
              <ChevronDown className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="border-t-2 border-ink/10 px-2 py-2 sm:px-3">
              {m.lessons.map((l) => (
                <li key={l.slug}>
                  {course.status === "open" ? (
                    <LessonRow course={course} lesson={l} state={state} next={ready && l.slug === place.lesson ? next : null} />
                  ) : (
                    <div className="flex min-h-12 items-center gap-3 px-3 text-ink-soft">
                      <Lock className="size-5 shrink-0" aria-hidden />
                      <span className="flex-1 font-medium">{l.title}</span>
                      <span className="text-sm">{l.minutes} phút</span>
                      <span className="sr-only">(sắp ra mắt)</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
