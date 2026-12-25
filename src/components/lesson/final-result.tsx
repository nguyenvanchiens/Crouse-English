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
import { LevelGaps, MockExam } from "./level-gaps";

/**
 * Every chapter's right answers of five; a weak one opens the practice that goes over it, or, for who took the test
 * before learning it, the first of its lessons. `headed`: with a heading to see, where other lists stand beside it.
 */
function Chapters({ course, state, answers, headed = false }: { course: Course; state: ProgressState; answers: Record<string, boolean>; headed?: boolean }) {
  const chapters = finalChapters(course, answers);
  if (chapters.length === 0) return null;
  const unlearned = (lessons: Lesson[]) => lessons.find((l) => !l.review && !isCovered(state, course, l));
  return (
    <div className="text-left">
      <h3 id="test-chapters" className={headed ? "mb-3 font-display text-2xl font-extrabold leading-tight" : "sr-only"}>
        Kết quả từng chương
      </h3>
      <ul className="space-y-2" aria-labelledby="test-chapters">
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
    </div>
  );
}

const LINK = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
/** The ways on: across the whole card on a phone. */
const WAY = "btn min-h-14 w-full text-lg sm:w-auto sm:min-w-56";

/** What a course's test asks, and what a pass does not say. */
const measured = (course: Course): string =>
  course.goal === "phat-am" ? "Bài này hỏi cách đọc và nghe các âm, chưa kiểm tra giọng nói của bạn." : "Bài này hỏi từ vựng, ngữ pháp và nghe câu ngắn, chưa kiểm tra nói và viết.";

/**
 * How a level test went, once it is recorded. Passed: the next level, open, then what the pass does not tell of this
 * one. Not yet: each chapter's share, and the first weak one to go over. `courses`: the open courses' outlines, for
 * what comes next. `opens`: the level its page said a pass brings, if any.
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

  const main = step && { href: stepHref(step), text: step.kind === "lesson" && step.levelUp ? `Bắt đầu ${levelName(step.course)}` : stepButton(step, course) };

  if (!passed) {
    return (
      <>
        <Mascot pose="fist" className="mx-auto h-28" />
        <h2 className="mt-3 text-balance font-display text-4xl font-extrabold leading-tight">{title}</h2>
        <p className="mx-auto mt-3 max-w-md text-lg">
          {higher && best >= FINAL_PASS
            ? `Bạn đã qua bài này với ${best}%, lần này không làm mất gì.`
            : "Lần làm tốt nhất được tính. Ôn lại chương còn yếu rồi làm lại, đề sẽ khác."}
        </p>
        <div className="mx-auto mt-6 max-w-md">
          <Chapters course={course} state={state} answers={answers} />
        </div>
        <PointsEarned entries={points} />
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {main && (
            <Link href={main.href} className={`${WAY} btn-primary`}>
              {main.text}
            </Link>
          )}
          <button type="button" className={`${WAY} ${main ? "btn-ghost" : "btn-primary"}`} onClick={onRetry}>
            Làm lại ngay (đề khác)
          </button>
          <Link href="/" className={LINK}>
            Về trang học
          </Link>
        </div>
      </>
    );
  }

  const home = { href: "/", text: "Về trang học" };
  const ways = [...(main ? [main] : []), ...(earned ? [{ href: `/hoc/${course.slug}/hoan-thanh`, text: "Nhận chứng chỉ" }] : [])];

  return (
    <>
      <Mascot pose="flag" className="mx-auto h-24" />
      <h2 className="practice-pop mt-2 text-balance font-display text-4xl font-extrabold leading-tight sm:text-5xl">{title}</h2>
      <p className="mt-2 text-balance text-lg">
        {testName(course)}: <strong>{score}%</strong>
        {higher && ` (cao nhất ${best}%)`}
      </p>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        {(ways.length > 0 ? ways : [home]).map(({ href, text }, i) => (
          <Link key={href} href={href} className={`${WAY} ${i === 0 ? "btn-primary" : "btn-ghost"}`}>
            {text}
          </Link>
        ))}
      </div>
      <p className="mx-auto mt-6 max-w-md text-balance text-ink-soft">{measured(course)}</p>

      <div className="mx-auto mt-10 max-w-md space-y-10">
        <LevelGaps course={course} state={state} heading="h3" />
        <Chapters course={course} state={state} answers={answers} headed />
      </div>
      <PointsEarned entries={points} />
      <div className="mx-auto mt-5 max-w-md">
        <MockExam course={course} />
      </div>
      {missing && <p className="mx-auto mt-8 max-w-md text-balance text-ink-soft">{missing}</p>}
      <div className={`flex flex-wrap justify-center gap-x-6 ${missing ? "mt-1" : "mt-6"}`}>
        {missing && (
          <Link href={`/khoa-hoc/${course.slug}`} className={LINK}>
            Xem giáo trình
          </Link>
        )}
        {ways.length > 0 && (
          <Link href={home.href} className={LINK}>
            {home.text}
          </Link>
        )}
      </div>
      <Confetti />
    </>
  );
}
