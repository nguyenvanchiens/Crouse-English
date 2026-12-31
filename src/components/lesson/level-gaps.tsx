import Link from "next/link";
import { ChevronRight, ClipboardCheck, ListChecks, type LucideIcon } from "lucide-react";
import { PART_ICONS } from "@/components/learner/part-strip";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import type { Course } from "@/content/types";
import { levelGaps } from "@/lib/level-gaps";
import { mockHref } from "@/lib/mock-exam";
import type { ProgressState } from "@/lib/progress-core";
import { levelName } from "@/lib/step-text";
import { SETS_HREF } from "@/lib/stories";

/** Something more to do for a level already passed: its sign, its name and a few words. */
function MoreRow({ href, icon: Icon, name, note }: { href: string; icon: LucideIcon; name: string; note: string }) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-ink/20 bg-card px-3 py-2 text-left transition-colors hover:bg-sun-soft">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-ink/30 text-ink-soft">
        <Icon className="size-5" strokeWidth={2.4} />
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold">{name}</span> <span className="block text-balance text-sm text-ink-soft">{note}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
    </Link>
  );
}

/** "A1 của bạn": what of a passed level is not all done, each row a way to the first lesson that lacks it. Nothing when none is missing. */
export function LevelGaps({ course, state, heading: Heading, className = "" }: { course: Course; state: ProgressState; heading: "h2" | "h3"; className?: string }) {
  const gaps = levelGaps(state, course);
  if (gaps.length === 0) return null;
  const level = levelName(course);
  const spoken = course.goal === "phat-am" ? "phát âm" : level;
  return (
    <section aria-labelledby="level-gaps" className={`text-left ${className}`}>
      <Heading id="level-gaps" className="font-display text-2xl font-extrabold leading-tight">
        {level} của bạn
      </Heading>
      <p className="mt-1 text-ink-soft">Muốn vững {spoken} hơn, bạn làm thêm những phần này, lúc nào cũng được.</p>
      <ul className="mt-3 space-y-2">
        {gaps.map((g) => (
          <li key={g.name}>
            {/* lessons in full open at their conversation */}
            <MoreRow href={g.href} icon={PART_ICONS[g.part ?? "talk"]} name={g.name} note={g.text} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The ways to the tasks of the exams and to an exam board's free mock exam: under the contents of a level, and for who has finished it; nothing for the pronunciation course. */
export function MockExam({ course }: { course: Course }) {
  const href = mockHref(course);
  const sets = EXAM_SETS.filter((s) => s.level === course.level).length;
  return (
    href && (
      <div className="space-y-2">
        {sets > 0 && <MoreRow href={SETS_HREF} icon={ListChecks} name={`Luyện dạng bài thi ${course.level}`} note={`${sets} bộ, có cách làm và chấm ngay`} />}
        <MoreRow href={href} icon={ClipboardCheck} name={`Thi thử ${course.level} ở nhà`} note="Đề mẫu miễn phí, có cả nói và viết" />
      </div>
    )
  );
}
