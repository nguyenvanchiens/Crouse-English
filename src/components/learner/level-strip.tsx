"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import type { Course } from "@/content/types";
import { courseStanding, lessonHref, levelBand, type LevelMark } from "@/lib/learn-path";
import type { ProgressState } from "@/lib/progress-core";
import { testLine, whereLine } from "@/lib/step-text";

const LOOK: Record<LevelMark["state"], { tone: string; said: string }> = {
  passed: { tone: "border-ink bg-leaf", said: "đã qua bài kiểm tra cuối khóa" },
  placed: { tone: "border-ink bg-leaf-soft", said: "đã vững, theo bài kiểm tra ở cấp cao hơn hoặc bài xếp trình độ" },
  current: { tone: "border-ink bg-tangerine shadow-[0_4px_0_0_var(--color-ink)]", said: "đang học" },
  open: { tone: "border-dashed border-ink bg-card", said: "chưa qua bài kiểm tra cuối khóa" },
  ahead: { tone: "border-ink/30 bg-card text-ink-soft", said: "phía trước" },
};

/** The levels from A1 to C1 in one line, how the learner passed each, and what takes them to the next; `children` stand between the two. */
export function LevelStrip({ courses, state, children }: { courses: Course[]; state: ProgressState; children?: ReactNode }) {
  const band = levelBand(courses, state);
  const where = whereLine(courses, state);
  // of those left behind, the highest: a pass there settles the ones below it as well
  const below = band.filter((b) => b.state === "open").at(-1)?.course;
  const left = below && courseStanding(below, state);
  return (
    <div>
      <ol className="flex items-center" aria-label="Các cấp từ A1 tới C1">
        {band.map((b, i) => (
          <li key={b.course.slug} className="flex flex-1 items-center last:flex-none">
            <Link
              href={`/khoa-hoc/${b.course.slug}`}
              aria-current={b.state === "current" ? "step" : undefined}
              className={`relative grid size-11 shrink-0 place-items-center sm:size-12 rounded-full border-[2.5px] font-display text-lg font-extrabold transition-transform hover:-translate-y-0.5 ${LOOK[b.state].tone}`}
            >
              {b.course.level}
              {(b.state === "passed" || b.state === "placed") && (
                <Check className="absolute -bottom-1 -right-1 size-5 rounded-full border-2 border-ink bg-card p-0.5 text-ink" strokeWidth={4} aria-hidden />
              )}
              <span className="sr-only">: {LOOK[b.state].said}</span>
            </Link>
            {i < band.length - 1 && <span aria-hidden className={`mx-0.5 h-1 flex-1 rounded-full sm:mx-1 ${b.state === "passed" || b.state === "placed" ? "bg-leaf" : "bg-ink/20"}`} />}
          </li>
        ))}
      </ol>
      {children}
      {where && (
        <p className="mt-3">
          <strong className="font-bold">{where.now}</strong> {where.then}
        </p>
      )}
      {below && left?.test && (
        <p className="mt-1 text-sm">
          Cấp {below.level} chưa qua. {testLine(left)}.{" "}
          <Link href={lessonHref(below.slug, left.test.slug)} className="-my-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            {left.best === null ? "Làm thử" : "Làm lại"} bài kiểm tra {below.level}
          </Link>
        </p>
      )}
    </div>
  );
}
