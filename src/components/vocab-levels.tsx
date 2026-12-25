"use client";

import Link from "next/link";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { Mascot } from "@/components/ui/mascot";
import type { Course } from "@/content/types";
import { levelPose } from "@/lib/mascot";
import { useProgress } from "@/lib/progress";
import { ownLevelFirst } from "@/lib/vocab-levels";

/** A level's words; of its `course` the outline is enough. */
export interface LevelWords {
  course: Course;
  words: number;
  topics: number;
}

/**
 * The levels to look words up in, the learner's own first. Which one that is stands in the saved progress: until it is
 * read, a learner who has started sees the cards without what is in them, so that none moves under a thumb.
 */
export function VocabLevels({ levels }: { levels: LevelWords[] }) {
  const { state, ready } = useProgress();
  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5">
      {ownLevelFirst(levels, state).map(({ course, words, topics, own }) => (
        <li
          key={course.slug}
          className={`clay transition-transform duration-200 first:sm:col-span-2 hover:-translate-y-1 ${LEVEL_TONE[course.level].soft} ${ready ? "" : "learner:animate-pulse learner:bg-card"}`}
        >
          <Link href={`/tu-vung/${course.slug}`} className={`flex h-full items-center justify-between gap-3 rounded-[inherit] p-5 sm:p-6 ${ready ? "" : "learner:invisible"}`}>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-display text-3xl font-extrabold leading-none">{course.level}</span>
                {own && <span className="rounded-full border-2 border-ink bg-sun px-3 py-0.5 text-sm font-bold">Cấp của bạn</span>}
              </span>
              <span className="mt-2 block text-balance font-display text-xl font-bold leading-tight">{course.title.split(": ").at(-1)}</span>
              <span className="mt-1 block text-ink-soft">
                {words} từ, {topics} chủ đề
              </span>
            </span>
            <Mascot pose={levelPose(course) ?? "read"} className="-my-1 h-24 shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
