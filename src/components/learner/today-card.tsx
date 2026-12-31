"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, BookOpenText, Check, RotateCcw, Trophy, Zap } from "lucide-react";
import { scenePicture } from "@/content/pictures";
import type { Course, Lesson } from "@/content/types";
import { Mascot } from "@/components/ui/mascot";
import { BUNCH, type Bunch } from "@/lib/bunch";
import { bunchText } from "@/lib/bunch-text";
import { keptText, placeOf, resumeText, sessionOf, wasAway } from "@/lib/home-text";
import { lessonHref, lessonsOf, pastTest, practiceHref, REVIEW_HREF, stepHref, type StudyStep } from "@/lib/learn-path";
import { BUNCH_HREF, type NextStep } from "@/lib/next-step";
import { draftStep } from "@/lib/lesson-draft";
import { readStoryDraft, storyHref, storyText } from "@/lib/stories";
import { comingOf, comingText, partMarks, partName, textOf } from "@/lib/part-text";
import { progress } from "@/lib/progress";
import { certificateStatus, type ProgressState } from "@/lib/progress-core";
import { BUNCH_SESSION, sessionKey } from "@/lib/session-store";
import { lessonProgress, levelName, restartText, REVIEW_ACTION, REVIEW_NOW, reviewText, stepText } from "@/lib/step-text";
import { useToday } from "@/lib/use-today";
import { PartStrip } from "./part-strip";

type LessonStep = Extract<StudyStep, { kind: "lesson" }>;

/** How far the quick practice of today's lesson is; nothing before the first session, nor for a lesson learned part by part. */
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

const SECOND = "btn btn-ghost min-h-16 w-full text-balance text-center text-lg leading-tight";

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
          {REVIEW_ACTION}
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

const QUIET = "inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4";

/** The lesson in full, quieter than its short sessions, and where the learner is in it. */
function FullLesson({ course, lesson }: { course: Course; lesson: Lesson }) {
  const draft = draftStep(course.slug, lesson.slug);
  return (
    <span className="inline-flex flex-col items-start">
      <Link href={lessonHref(course.slug, lesson.slug)} className={QUIET}>
        <BookOpen className="size-4 shrink-0" aria-hidden />
        Học bài đầy đủ
      </Link>
      {draft && (
        <span className="-mt-1.5 mb-1 pl-[1.375rem] text-sm font-medium">
          Đang ở bước {draft.step}/{draft.total}
        </span>
      )}
    </span>
  );
}

/** Under a review or new words put first: what they come before, by name, for who would rather go straight there; `words`: new ones come in between. */
function ThenStudy({ study, words, state, today }: { study: StudyStep; words: boolean; state: ProgressState; today: string }) {
  if (study.kind === "done") return null;
  const { course, lesson } = study;
  const step = stepText(study);
  const part = study.kind === "lesson" ? (study.part ?? null) : null;
  const { lead, title } = study.kind === "lesson" ? comingText(comingOf(lesson, part, false), true) : { lead: "Rồi tới", title: step.title };
  return (
    <div className="relative mt-5 border-t-2 border-ink/15 pt-3">
      <p className="text-pretty font-medium leading-snug">
        {words ? `Rồi học từ mới. ${lead.replace("Rồi tới", "Sau đó tới")}` : lead}: <strong className="font-extrabold">{title}</strong>
      </p>
      <div className="mt-0.5 flex flex-wrap gap-x-5">
        <Link href={stepHref(study)} className={QUIET}>
          <Zap className="size-4 shrink-0" aria-hidden />
          {resumeText(sessionOf(study, state), today) ?? step.action}
        </Link>
        {study.kind === "lesson" && <FullLesson course={course} lesson={lesson} />}
      </div>
    </div>
  );
}

/**
 * The one thing to do now, in five minutes: old words first when enough of them wait, new ones when it is their turn, else the next lesson or a part of
 * it, a weak chapter, the level's test. Beside or under it, the other way in.
 */
export function TodayCard({ courses, next, state }: { courses: Course[]; next: NextStep; state: ProgressState }) {
  const { reviewFirst, study } = next;
  /** new words that come before the study step, at once or after the review */
  const words: Bunch | null = next.bunch?.now ? next.bunch : null;
  const bunch = reviewFirst ? null : words;
  const { story } = next;
  /** something comes before the study step */
  const first = reviewFirst || bunch !== null || story !== null;
  const today = useToday();
  const titleRef = useRef<HTMLHeadingElement>(null);
  /** a picture that did not come: the card does without */
  const [lost, setLost] = useState<string | null>(null);
  /** said once a part was put aside: the card is about another step then */
  const [kept, setKept] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (kept) titleRef.current?.focus({ preventScroll: true });
  }, [kept]);
  const putAside = ({ course, lesson, owed }: LessonStep) => {
    progress.putAside(course.slug, lesson.slug, "own");
    setKept({ text: keptText("own", owed === true) });
  };

  const leaveStory = (slug: string) => {
    progress.storyLater(slug);
    setKept({ text: "Đã để truyện này sang một bên. Lúc nào muốn đọc, bạn mở mục Truyện." });
  };

  const later = first ? null : pastTest(courses, state, study);
  const restart = reviewFirst && wasAway(state, today) ? restartText(next.review) : null;
  const text = restart ?? (reviewFirst ? { kicker: "Ôn trước, học sau", ...reviewText(next.review), action: REVIEW_NOW } : bunch ? bunchText(bunch) : story ? storyText(story) : stepText(study));
  const Icon = bunch ? Zap : story ? BookOpenText : reviewFirst || study.kind === "done" ? RotateCcw : study.kind === "test" ? Trophy : Zap;
  const main = (
    <Link href={reviewFirst ? REVIEW_HREF : bunch ? BUNCH_HREF : story ? storyHref(story.slug) : stepHref(study)} className="btn btn-primary min-h-16 w-full px-4 text-lg min-[22rem]:text-xl">
      <Icon className={`size-6 ${Icon === Zap ? "fill-sun" : ""}`} aria-hidden />
      {(story ? readStoryDraft(story.slug) && "Đọc tiếp" : resumeText(reviewFirst ? sessionKey(null, null) : bunch ? BUNCH_SESSION : sessionOf(study, state), today)) || text.action}
    </Link>
  );
  const kicker = (
    <p className="relative text-balance text-[0.8125rem] font-bold tracking-tight min-[22rem]:text-sm min-[22rem]:tracking-normal">
      {text.kicker}
      {!first && study.kind === "lesson" && ` · ${placeOf(state, study.course, study.lesson, !study.levelUp)}`}
    </p>
  );
  const title = (size: string) => (
    <h2 id="today-title" ref={titleRef} tabIndex={-1} className={`focus-quiet relative mt-0.5 text-balance font-display font-extrabold leading-[1.15] ${size}`}>
      {text.title}
    </h2>
  );
  /** always there, so that a screen reader hears what is put in it */
  const said = (
    <div role="status" className="relative sm:order-last sm:basis-full">
      {kept && (
        <p className="mt-4 flex items-start gap-2 text-pretty font-medium leading-snug">
          <Check className="mt-0.5 size-4 shrink-0" strokeWidth={3.5} aria-hidden />
          {kept.text}
        </p>
      )}
    </div>
  );

  if (!first && study.kind === "lesson" && study.lesson.parts) {
    const { course, lesson, part = null } = study;
    const marks = partMarks(state, course, lesson, part);
    const scene = scenePicture(lesson.slug);
    const picture = scene === lost ? null : scene;
    return (
      <section aria-labelledby="today-title" className="clay overflow-hidden bg-sun">
        <div className={`grid grid-rows-[minmax(0,1fr)_auto_auto] sm:min-h-0 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:grid-rows-none ${picture ? "min-h-[min(calc(100svh-10rem-var(--above,1.5rem)),29rem)]" : ""}`}>
          {picture && (
            <div className="relative [container-type:size] sm:col-start-2 sm:row-start-1 sm:aspect-video sm:self-start short:hidden">
              <div className="absolute inset-0 overflow-hidden border-b-[2.5px] border-ink bg-sky-deep sm:rounded-bl-clay sm:border-l-[2.5px] [@container(max-height:3.5rem)]:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={picture} alt="" width={800} height={450} decoding="async" onError={() => setLost(picture)} className="size-full object-cover object-[50%_30%]" />
              </div>
            </div>
          )}
          <div className="row-start-2 px-4 pt-3 sm:col-start-1 sm:row-start-1 sm:pl-7 sm:pr-5 sm:pt-6 short:sm:pb-5 short:sm:pt-4">
            {kicker}
            {title("text-[1.75rem] sm:text-4xl")}
            {text.note && <p className="mt-1 text-pretty font-medium">{text.note}</p>}
            <PartStrip marks={marks} className="mt-3 max-w-sm" />
            {part && (
              <p className="mt-2 leading-snug">
                <span className="block font-bold">{partName(lesson, part)}</span>
                {textOf(lesson, part)}
              </p>
            )}
          </div>
          {/* on a phone held sideways, where the picture would be */}
          <div className="row-start-3 px-4 pb-2 pt-4 sm:col-span-2 sm:row-start-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:px-7 sm:pb-6 sm:pt-5 short:sm:col-span-1 short:sm:col-start-2 short:sm:row-start-1 short:sm:self-start short:sm:pb-4 short:sm:pl-0 short:sm:pt-7">
            <div className="sm:w-80 short:sm:w-full">{main}</div>
            {said}
            <div className="mt-2 flex flex-wrap items-start justify-between gap-x-6 sm:mt-0">
              <FullLesson course={course} lesson={lesson} />
              {part === "own" && (
                <button type="button" onClick={() => putAside(study)} className={QUIET}>
                  Để sau<span className="sr-only"> phần Nói và viết</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="today-title" className="clay relative overflow-hidden bg-sun p-5 sm:p-7 short:sm:pt-5">
      <span aria-hidden className="absolute -right-10 -top-10 hidden size-40 rounded-full bg-sun-soft/60 sm:block" />
      {/* on a phone held sideways the buttons are beside the text: under it they would be off its first screen */}
      <div className="short:sm:grid short:sm:grid-cols-[minmax(0,1fr)_17rem] short:sm:gap-x-6">
        <div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto]">
            <div>
              {kicker}
              {title("text-3xl sm:text-4xl")}
            </div>
            {restart && <Mascot pose="wave" className="relative -my-1 ml-2 hidden h-24 self-center min-[22rem]:block sm:row-span-2 short:hidden" />}
            {text.note && <p className="relative col-span-2 row-start-2 mt-2 text-pretty font-medium sm:col-span-1">{text.note}</p>}
          </div>
          {bunch && (
            <ul className="relative mt-3 flex flex-wrap gap-2" aria-label="Các từ sắp học">
              {bunch.words.slice(0, BUNCH).map((x) => (
                <li key={x.key} lang="en" className="rounded-full border-2 border-ink bg-card px-3 py-0.5 font-semibold">
                  {x.w}
                </li>
              ))}
            </ul>
          )}
          {!first && study.kind === "lesson" && <LessonProgress course={study.course} lesson={study.lesson} state={state} />}
        </div>
        <div className={`relative mt-5 grid content-start gap-3 short:sm:mt-1 short:sm:grid-cols-1 ${first ? "" : "sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"}`}>
          {main}
          {!first && <SecondWay study={study} state={state} />}
        </div>
      </div>
      {story && (
        <p className="relative mt-2">
          <button type="button" onClick={() => leaveStory(story.slug)} className={QUIET}>
            Để sau<span className="sr-only"> truyện này</span>
          </button>
        </p>
      )}
      {first && <ThenStudy study={study} words={reviewFirst && words !== null} state={state} today={today} />}
      {later && (
        <p className="relative mt-3">
          <Link href={practiceHref(later.course.slug, later.lesson.slug)} className={QUIET}>
            Học {levelName(later.course)} luôn, kiểm tra sau
          </Link>
        </p>
      )}
      {said}
    </section>
  );
}
