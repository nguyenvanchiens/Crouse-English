"use client";

import Link from "next/link";
import { Award, BookOpen, Trophy, Zap } from "lucide-react";
import type { Course } from "@/content/types";
import { resumeText, sessionOf } from "@/lib/home-text";
import { askedLessons } from "@/lib/course-utils";
import { courseStanding, isDone, lessonHref, stepHref, studyStep } from "@/lib/learn-path";
import { draftStep } from "@/lib/lesson-draft";
import { partName } from "@/lib/part-text";
import { certificateStatus, todayKey, type ProgressState } from "@/lib/progress-core";
import { certificateLine, stepText } from "@/lib/step-text";

/** The way on in one course, on its card and on its page: its next lesson or part of it (two ways in), chapter or test, then its certificate. */
export function CourseNext({ course, state }: { course: Course; state: ProgressState }) {
  const step = studyStep([course], state);
  if (!step) return null;
  const standing = courseStanding(course, state);
  const { test } = standing;
  const earned = certificateStatus(course, state).status === "earned";
  const text = stepText(step);
  const action = resumeText(sessionOf(step, state), todayKey()) ?? text.action;
  const draft = step.kind === "lesson" ? draftStep(course.slug, step.lesson.slug) : null;
  // of the lessons the certificate asks for: one added once the learner was past its place is not among them
  const unfinished = askedLessons(course, state.before).find((l) => !l.final && !isDone(state, course, l));
  return (
    <div>
      {step.kind === "lesson" ? (
        <>
          <p className="font-display text-lg font-bold leading-snug">
            {step.owed ? text.kicker : "Bài tiếp"}: {step.lesson.title}
          </p>
          {step.part && <p className="mt-1">{[partName(step.lesson, step.part), text.note].filter(Boolean).join(". ")}</p>}
          <Link href={stepHref(step)} className="btn btn-primary mt-3 w-full">
            <Zap className="size-5 shrink-0" aria-hidden />
            {action}
          </Link>
          <Link href={lessonHref(course.slug, step.lesson.slug)} className="btn btn-ghost mt-3 w-full">
            <BookOpen className="size-5 shrink-0" aria-hidden />
            {draft ? `Học tiếp bài đầy đủ (bước ${draft.step}/${draft.total})` : "Học bài đầy đủ"}
          </Link>
        </>
      ) : (
        step.kind !== "done" && (
          <>
            <p className="font-display text-lg font-bold leading-snug">{text.title}</p>
            <p className="mt-1 text-sm">{text.note}</p>
            <Link href={stepHref(step)} className="btn btn-primary mt-3 w-full">
              {step.kind === "test" ? <Trophy className="size-5 shrink-0" aria-hidden /> : <Zap className="size-5 shrink-0" aria-hidden />}
              {action}
            </Link>
            {step.kind === "chapter" && test && (
              <Link href={lessonHref(course.slug, test.slug)} className="btn btn-ghost mt-3 w-full">
                Làm lại bài kiểm tra luôn
              </Link>
            )}
          </>
        )
      )}
      {earned ? (
        <Link href={`/hoc/${course.slug}/hoan-thanh`} className={`btn mt-3 w-full ${step.kind === "done" ? "btn-primary" : "btn-ghost"}`}>
          <Award className="size-5 shrink-0" aria-hidden />
          Xem chứng chỉ
        </Link>
      ) : (
        standing.passed &&
        unfinished && (
          <p className="mt-4 text-sm">
            {certificateLine(standing)}{" "}
            <Link href={lessonHref(course.slug, unfinished.slug)} className="font-semibold underline underline-offset-4">
              Học đầy đủ: {unfinished.title}
            </Link>
          </p>
        )
      )}
    </div>
  );
}
