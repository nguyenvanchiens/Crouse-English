"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { FINAL_PASS } from "@/content/review";
import type { Course, Lesson, Level } from "@/content/types";
import { Confetti } from "@/components/practice/confetti";
import { PointsEarned } from "@/components/points";
import { Mascot } from "@/components/ui/mascot";
import { finalChapters } from "@/lib/final-test";
import { courseStanding, isCovered, practiceHref, stepHref } from "@/lib/learn-path";
import type { PointEntry } from "@/lib/points";
import { certificateStatus, type ProgressState } from "@/lib/progress-core";
import { afterTest, certificateLine, levelName, stepButton, testName } from "@/lib/step-text";

/**
 * Every chapter's right answers of five; a weak one opens the practice that goes over it, or, for who took the test
 * before learning it, the first of its lessons.
 */
function Chapters({ course, state, answers }: { course: Course; state: ProgressState; answers: Record<string, boolean> }) {
  const chapters = finalChapters(course, answers);
  if (chapters.length === 0) return null;
  const unlearned = (lessons: Lesson[]) => lessons.find((l) => !l.review && !isCovered(state, course, l));
  return (
    <ul className="mx-auto mt-6 max-w-lg space-y-2 text-left" aria-label="Kết quả từng chương">
      {chapters.map((c, i) => (
        <li key={c.module.id} className="flex items-center gap-3 rounded-2xl border-2 border-ink/20 bg-card px-4 py-2">
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block text-sm font-semibold text-ink-soft">Chương {i + 1}</span>
            <span className="block font-semibold">{c.module.title}</span>
          </span>
          <span className="shrink-0 font-display text-lg font-extrabold tabular-nums">
            {c.right}/{c.asked}
          </span>
          {c.weak ? (
            <Link
              href={practiceHref(course.slug, (unlearned(c.module.lessons) ?? c.review).slug)}
              className="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4"
            >
              {unlearned(c.module.lessons) ? "Học" : "Ôn"}
              <span className="sr-only"> chương {i + 1}</span>
            </Link>
          ) : (
            <Check className="size-5 shrink-0 text-leaf" strokeWidth={3} aria-hidden />
          )}
        </li>
      ))}
    </ul>
  );
}

const LINK = "min-h-11 py-2.5 font-semibold underline underline-offset-4";

/**
 * How a level test went, once it is recorded. Passed: the next level, open. Not yet: each chapter's share, and the
 * first weak one to go over. `courses`: the open courses' outlines, for what comes next. `opens`: the level its page
 * said a pass brings, if any.
 */
export function FinalResult({
  course,
  courses,
  state,
  score,
  opens,
  answers,
  points,
  onRetry,
}: {
  course: Course;
  courses: Course[];
  state: ProgressState;
  score: number;
  opens: Level | null;
  answers: Record<string, boolean>;
  points: PointEntry[];
  onRetry: () => void;
}) {
  const { title, step } = afterTest(courses, course, state, score, opens);
  const standing = courseStanding(course, state);
  const { best } = standing;
  const missing = certificateLine(standing);
  const passed = score >= FINAL_PASS;
  const earned = certificateStatus(course, state).status === "earned";
  const higher = best !== null && best > score;

  const go = step && (
    <Link href={stepHref(step)} className="btn btn-primary">
      {stepButton(step, course)}
    </Link>
  );

  if (!passed) {
    return (
      <>
        <Mascot pose="fist" className="mx-auto h-28" />
        <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight">{title}</h2>
        <p className="mx-auto mt-3 max-w-md text-lg">
          {higher && best >= FINAL_PASS
            ? `Bạn đã qua bài này với ${best}%, lần này không làm mất gì.`
            : "Lần làm tốt nhất được tính. Ôn lại chương còn yếu rồi làm lại, đề sẽ khác."}
        </p>
        <Chapters course={course} state={state} answers={answers} />
        <PointsEarned entries={points} />
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {go}
          <button type="button" className={go ? "btn btn-ghost" : "btn btn-primary"} onClick={onRetry}>
            Làm lại ngay (đề khác)
          </button>
          <Link href="/" className={LINK}>
            Về trang học
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Mascot pose="cheer" className="mx-auto h-32" />
      <h2 className="practice-pop mt-3 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{title}</h2>
      <p className="mt-3 text-lg">
        {testName(course)}: <strong>{score}%</strong>
        {higher && ` (cao nhất ${best}%)`}
      </p>
      <Chapters course={course} state={state} answers={answers} />
      <PointsEarned entries={points} />
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
        {go}
        {earned && (
          <Link href={`/hoc/${course.slug}/hoan-thanh`} className={go ? "btn btn-ghost" : "btn btn-primary"}>
            Nhận chứng chỉ {levelName(course)}
          </Link>
        )}
        <Link href="/" className={LINK}>
          Về trang học
        </Link>
      </div>
      {missing && (
        <p className="mx-auto mt-6 max-w-md text-ink-soft">
          {missing}{" "}
          <Link href={`/khoa-hoc/${course.slug}`} className="font-semibold underline underline-offset-4">
            Xem giáo trình
          </Link>
        </p>
      )}
      <Confetti />
    </>
  );
}
