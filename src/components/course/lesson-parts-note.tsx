"use client";

import { Mascot } from "@/components/ui/mascot";
import type { LessonPart, Level } from "@/content/types";
import { PART_POSE } from "@/lib/mascot";
import { PART_NAMES, partTime, SHORT } from "@/lib/part-text";

/**
 * Above the contents of a course whose lessons are learned part by part: what those `parts` are, and what the minutes beside a
 * lesson count. A client component, so that the pages with a link to the course do not fetch its pictures ahead.
 */
export function LessonPartsNote({ level, parts }: { level: Level; parts: readonly LessonPart[] }) {
  const longer = parts.some((p) => partTime(level, p) !== SHORT);
  return (
    <div className="clay-soft p-4 sm:p-6">
      <p className="text-pretty text-lg font-semibold">
        Mỗi bài học có {parts.length} phần ngắn, mỗi phần {longer ? "5–7 phút" : `khoảng ${SHORT}`}:
      </p>
      <ul className="mt-4 grid grid-cols-5 gap-1 sm:gap-4">
        {parts.map((part) => (
          <li key={part} className="flex flex-col items-center gap-2 text-center text-[0.8125rem] font-semibold leading-tight sm:text-base">
            <Mascot pose={PART_POSE[part]} className="h-14 sm:h-20" />
            {PART_NAMES[part]}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-pretty text-ink-soft">Số phút bên mỗi bài dưới đây là khi bạn học liền cả bài.</p>
    </div>
  );
}
