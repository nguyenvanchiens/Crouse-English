"use client";

import Link from "next/link";
import { BookOpen, RotateCcw, Trophy, Zap } from "lucide-react";
import type { Course, Lesson } from "@/content/types";
import { lessonHref, lessonsOf, pastTest, practiceHref, REVIEW_HREF, stepHref, type NextStep, type StudyStep } from "@/lib/learn-path";
import { draftStep } from "@/lib/lesson-draft";
import { certificateStatus, type ProgressState } from "@/lib/progress-core";
import { chapterNumber, lessonProgress, levelName, reviewText, stepText } from "@/lib/step-text";

/** Where a lesson is: "A1 · Chương 2 · Bài 7/22", or without the level where it is named already. */
function placeOf(course: Course, lesson: Lesson, named = true): string {
  const lessons = lessonsOf(course).filter((l) => !l.final);
  return `${named ? `${levelName(course)} · ` : ""}Chương ${chapterNumber(course, lesson)} · Bài ${lessons.findIndex((l) => l.slug === lesson.slug) + 1}/${lessons.length}`;
}

/** How far the quick practice of today's lesson is; nothing before the first session. */
function LessonProgress({ course, lesson, state }: { course: Course; lesson: Lesson; state: ProgressState }) {
  const p = lessonProgress(state, course, lesson);
  if (!p) return null;
  return (
    <div className="relative mt-3 flex items-center gap-3 text-sm font-semibold">
      {p.total > 0 && (
        <span aria-hidden className="h-3.5 w-28 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-card sm:w-40">
          <span className="block h-full bg-leaf" style={{ width: `${(100 * p.met) / p.total}%` }} />
        </span>
      )}
      {p.text}
    </div>
  );
}

const SECOND = "btn btn-ghost min-h-16 w-full text-lg leading-tight";

/** Beside the main button: the step's other way in. */
function SecondWay({ study, state }: { study: StudyStep; state: ProgressState }) {
  const { course } = study;
  switch (study.kind) {
    case "lesson": {
      const draft = draftStep(course.slug, study.lesson.slug);
      return (
        <Link href={lessonHref(course.slug, study.lesson.slug)} className={`${SECOND} flex-col gap-0`}>
          <span className="flex items-center gap-2">
            <BookOpen className="size-5" aria-hidden />
            {draft ? "Học tiếp bài đầy đủ" : "Học bài đầy đủ"}
          </span>
          <span className="text-sm font-semibold text-ink-soft">{draft ? `Đang ở bước ${draft.step}/${draft.total}` : `${study.lesson.minutes} phút, chia nhiều bước`}</span>
        </Link>
      );
    }
    case "chapter": {
      const test = lessonsOf(course).find((l) => l.final);
      return test ? (
        <Link href={lessonHref(course.slug, test.slug)} className={SECOND}>
          Làm lại bài kiểm tra luôn
        </Link>
      ) : null;
    }
    case "test":
      return (
        <Link href={REVIEW_HREF} className={SECOND}>
          <RotateCcw className="size-5" aria-hidden />
          Ôn từ đã học · 3 phút
        </Link>
      );
    case "done":
      return certificateStatus(course, state).status === "earned" ? (
        <Link href={`/hoc/${course.slug}/hoan-thanh`} className={SECOND}>
          Xem chứng chỉ {levelName(course)}
        </Link>
      ) : (
        <Link href={`/khoa-hoc/${course.slug}`} className={SECOND}>
          Học đủ bài để nhận chứng chỉ
        </Link>
      );
  }
}

const AFTER = "inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4";

/** Under a review put first: what it comes before, by name, for who would rather go straight there. */
function AfterReview({ study }: { study: StudyStep }) {
  if (study.kind === "done") return null;
  const { course, lesson } = study;
  if (study.kind !== "lesson") {
    const { title, action } = stepText(study);
    return (
      <div className="relative mt-5 border-t-2 border-ink/15 pt-3">
        <p className="font-semibold">Rồi tới: {title}</p>
        <Link href={stepHref(study)} className={AFTER}>
          {action}
        </Link>
      </div>
    );
  }
  const draft = draftStep(course.slug, lesson.slug);
  return (
    <div className="relative mt-5 border-t-2 border-ink/15 pt-3">
      <p className="font-semibold">
        Rồi tới bài: <strong className="font-extrabold">{lesson.title}</strong>
      </p>
      <p className="text-sm font-medium">{placeOf(course, lesson)}</p>
      <p className="mt-0.5 flex flex-wrap gap-x-5">
        <Link href={practiceHref(course.slug, lesson.slug)} className={AFTER}>
          <Zap className="size-4" aria-hidden />
          Luyện nhanh bài này
        </Link>
        <Link href={lessonHref(course.slug, lesson.slug)} className={AFTER}>
          <BookOpen className="size-4" aria-hidden />
          {draft ? `Học tiếp, đang ở bước ${draft.step}/${draft.total}` : "Học bài đầy đủ"}
        </Link>
      </p>
    </div>
  );
}

/**
 * The one thing to do now, in three minutes: old words first when enough of them wait, else the next lesson, a weak
 * chapter, the level's test. Beside or under it, the other way in.
 */
export function TodayCard({ courses, next, state }: { courses: Course[]; next: NextStep; state: ProgressState }) {
  const { reviewFirst, study } = next;
  const later = reviewFirst ? null : pastTest(courses, state, study);
  const step = stepText(study);
  const text = reviewFirst ? { kicker: "Ôn trước, học sau", ...reviewText(next.review), action: "Ôn ngay · 3 phút" } : step;
  const Icon = reviewFirst || study.kind === "done" ? RotateCcw : study.kind === "test" ? Trophy : Zap;
  return (
    <section aria-labelledby="today-title" className="clay relative overflow-hidden bg-sun p-6 sm:p-7">
      <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-sun-soft/60" />
      <p className="relative text-sm font-extrabold uppercase tracking-wide">
        {text.kicker}
        {!reviewFirst && study.kind === "lesson" && ` · ${placeOf(study.course, study.lesson, !study.levelUp)}`}
      </p>
      <h2 id="today-title" className="relative mt-1 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{text.title}</h2>
      {text.note && <p className="relative mt-2 font-medium">{text.note}</p>}
      {!reviewFirst && study.kind === "lesson" && <LessonProgress course={study.course} lesson={study.lesson} state={state} />}
      <div className={`relative mt-5 grid gap-3 ${reviewFirst ? "" : "sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"}`}>
        <Link href={reviewFirst ? REVIEW_HREF : stepHref(study)} className="btn btn-primary min-h-16 w-full px-4 text-xl">
          <Icon className={`size-6 ${Icon === Zap ? "fill-sun" : ""}`} aria-hidden />
          {text.action}
        </Link>
        {!reviewFirst && <SecondWay study={study} state={state} />}
      </div>
      {reviewFirst && <AfterReview study={study} />}
      {later && (
        <p className="relative mt-3">
          <Link href={practiceHref(later.course.slug, later.lesson.slug)} className={AFTER}>
            Học {levelName(later.course)} luôn, kiểm tra sau
          </Link>
        </p>
      )}
    </section>
  );
}
