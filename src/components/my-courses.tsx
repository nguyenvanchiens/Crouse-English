"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, Coins, Flame, Gauge, Languages, Layers, NotebookPen, Zap, type LucideIcon } from "lucide-react";
import { rewardById } from "@/content/rewards";
import { balance } from "@/lib/points";
import { Avatar } from "@/components/points";
import type { Course } from "@/content/types";
import { asksAnything } from "@/lib/due";
import { courseStanding, REVIEW_HREF, stepHref, studyStep } from "@/lib/learn-path";
import { nextStep } from "@/lib/next-step";
import { CARRY_PATH } from "@/lib/in-app";
import { levelPose } from "@/lib/mascot";
import { factsOf, myCourses, myNumbers, wordsLine, type Fact, type MyNumbers } from "@/lib/my-page";
import { SHORT } from "@/lib/part-text";
import { todayKey, type ProgressState } from "@/lib/progress-core";
import { useProgress } from "@/lib/progress";
import { reviewText, testLine } from "@/lib/step-text";
import { CourseTitle } from "@/components/course/course-title";
import { GOAL_META, LEVEL_TONE } from "@/components/course/goal-meta";
import { Mascot } from "@/components/ui/mascot";
import { PersistNotice } from "@/components/ui/persist-notice";
import { CourseNext } from "@/components/learner/course-next";
import { BadgeShelf, DailyGoal, WeekChart } from "@/components/learner/progress-widgets";
import { ProgressBar } from "@/components/ui/progress-bar";
import { LevelTests } from "@/components/level-tests";

/** One of the learner's courses and its way on; `wide`: a card with a row to itself, its two halves side by side where there is room. */
function MyCourse({ course, state, tone, wide }: { course: Course; state: ProgressState; tone: string; wide: boolean }) {
  const standing = courseStanding(course, state);
  const pose = levelPose(course);
  return (
    <article className={`clay p-5 sm:p-6 ${tone} ${wide ? "md:col-span-2 md:grid md:grid-cols-2 md:items-center md:gap-10" : ""}`}>
      <div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 self-center">
            <h2 className="text-balance font-display text-2xl font-extrabold leading-tight">
              <CourseTitle title={course.title} />
            </h2>
            <p className="mt-1 font-medium">
              Đã qua {standing.covered}/{standing.total} bài. {standing.best !== null && `${testLine(standing)}.`}
            </p>
          </div>
          {pose && <Mascot pose={pose} className="-mt-2 h-20 shrink-0" />}
        </div>
        <ProgressBar value={standing.percent} label={`${course.title}: đã qua ${standing.covered}/${standing.total} bài`} className="mt-3" />
      </div>
      <div className={`mt-4 text-balance ${wide ? "md:mt-0" : ""}`}>
        <CourseNext course={course} state={state} />
      </div>
    </article>
  );
}

/** In place of the courses while there are none: the one thing to do first, and what the page holds after that. */
function FirstStep({ courses, state }: { courses: Course[]; state: ProgressState }) {
  const step = studyStep(courses, state);
  if (!step) return null;
  const { level, slug } = step.course;
  const placed = state.placement !== null;
  return (
    <section aria-labelledby="first-step" className="clay grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 bg-sun p-5 sm:gap-x-10 sm:p-8">
      <h2 id="first-step" className="text-balance font-display text-2xl font-extrabold leading-tight min-[22rem]:text-3xl">
        {placed ? `Bạn bắt đầu từ cấp ${level}` : `Bài đầu tiên chỉ ${SHORT}`}
      </h2>
      <Mascot pose={(placed && levelPose(step.course)) || "wave"} className="-mt-2 h-24 sm:row-span-2 sm:mt-0 sm:h-48" />
      <div className="col-span-2 sm:col-span-1">
        <p className="mt-3 max-w-xl font-medium">
          {placed && "Bài kiểm tra trình độ gợi ý cấp này. "}
          Học xong một lượt, ở đây sẽ có bài đang học, số từ đã gặp và chuỗi ngày học của bạn.
        </p>
        <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
          <Link href={stepHref(step)} className="btn btn-primary min-h-14 px-4 min-[22rem]:text-lg sm:px-6">
            <Zap className="size-5 shrink-0 fill-sun" aria-hidden />
            Học thử ngay · {SHORT}
          </Link>
          <Link href={placed ? `/khoa-hoc/${slug}` : "/kiem-tra-trinh-do"} className="btn btn-ghost min-h-14 px-4 min-[22rem]:text-lg sm:px-6">
            {placed ? `Xem khóa ${level}` : "Kiểm tra trình độ"}
          </Link>
        </div>
        <Link href="/bat-dau" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Hướng dẫn cho người mới
        </Link>
      </div>
    </section>
  );
}

const FACT_LOOK: Record<Fact["kind"], { Icon: LucideIcon; tone: string }> = {
  chain: { Icon: Flame, tone: "text-tangerine-deep" },
  days: { Icon: CalendarCheck, tone: "text-tangerine-deep" },
  lessons: { Icon: NotebookPen, tone: "text-grape" },
  level: { Icon: Gauge, tone: "text-leaf" },
};

function FactCell({ fact: { kind, value, label } }: { fact: Fact }) {
  const { Icon, tone } = FACT_LOOK[kind];
  return (
    <li className="flex flex-col items-center px-1 py-3 text-center sm:flex-row sm:gap-4 sm:p-5 sm:text-left">
      <Icon className={`size-7 shrink-0 sm:size-9 ${tone}`} aria-hidden />
      <span className="min-w-0">
        <span className="block font-display text-3xl font-extrabold leading-tight tabular-nums">{value}</span>
        <span className="block text-sm font-medium text-ink-soft sm:text-base">{label}</span>
      </span>
    </li>
  );
}

function Numbers({ numbers }: { numbers: MyNumbers }) {
  const { met, tested } = numbers;
  return (
    <section aria-label="Tiến độ của bạn">
      <div className="clay">
        <ul className="grid auto-cols-fr grid-flow-col divide-x-2 divide-ink/10">
          {factsOf(numbers).map((fact) => (
            <FactCell key={fact.kind} fact={fact} />
          ))}
        </ul>
        {met > 0 && (
          <Link href="/on-tap-tu-vung" className="group flex items-center gap-3 rounded-b-[1.3rem] border-t-2 border-ink/10 px-4 py-3 hover:bg-sun-soft sm:gap-4 sm:px-5">
            <Languages className="size-7 shrink-0 text-tangerine-deep sm:size-9" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-balance font-display font-extrabold leading-snug sm:text-xl">{wordsLine(numbers)}</span>
              <span className="block text-sm text-ink-soft">Trả lời đúng hai lần liền, ở hai ngày khác nhau, là đã nhớ.</span>
            </span>
            <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        )}
      </div>
      {!tested && (
        <p className="mt-4">
          Bài đang học quá dễ hoặc quá khó?{" "}
          <Link href="/kiem-tra-trinh-do" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Kiểm tra trình độ</Link>
        </p>
      )}
    </section>
  );
}

function Profile({ state }: { state: ProgressState }) {
  const title = rewardById(state.rewards.title);
  return (
    <Link href="/doi-qua" className="clay flex flex-wrap items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
      <Avatar id={state.rewards.avatar} />
      <span className="min-w-40 flex-1">
        <span className="block font-display text-xl font-bold">{state.learnerName ?? "Hồ sơ học của bạn"}</span>
        {title && <span className="block font-semibold text-grape">{title.name}</span>}
        <span className="block text-ink-soft">{state.rewards.freezes > 0 ? `${state.rewards.freezes} thẻ đóng băng chuỗi · ` : ""}Bấm để đổi quà</span>
      </span>
      <span className="flex items-center gap-2 font-display text-3xl font-extrabold tabular-nums">
        <Coins className="size-8 text-tangerine-deep" aria-hidden />
        {balance(state.points).toLocaleString("vi-VN")}
        <span className="text-base font-semibold text-ink-soft">điểm</span>
      </span>
    </Link>
  );
}

/** The learner's own page: the way on first, then what they have gathered. */
export function MyCourses({ courses }: { courses: Course[] }) {
  const { state, ready } = useProgress();
  if (!ready)
    return (
      <div className="mt-6 min-h-dvh sm:mt-10" aria-hidden>
        <div className="clay h-96 animate-pulse bg-card sm:h-64" />
      </div>
    );

  const today = todayKey();
  const mine = myCourses(courses, state);
  const numbers = myNumbers(courses, state, today);
  const review = nextStep(courses, state, today)?.review;

  return (
    <div className="mt-6 space-y-6 sm:mt-10 sm:space-y-10">
      <PersistNotice />
      {mine.length === 0 ? (
        <FirstStep courses={courses} state={state} />
      ) : (
        <div className="grid items-start gap-6 md:grid-cols-2">
          {mine.map((c, i) => {
            const level = c.goal === "lo-trinh" ? LEVEL_TONE[c.level].soft : null;
            return <MyCourse key={c.slug} course={c} state={state} tone={(i > 0 && level) || GOAL_META[c.goal].tone} wide={i === 0 && mine.length % 2 === 1} />;
          })}
        </div>
      )}
      {review && asksAnything(review) && (
        <Link href={REVIEW_HREF} className="clay flex items-center gap-4 bg-sun-soft p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <Layers className="size-9 shrink-0 text-tangerine-deep" aria-hidden />
          <span>
            <span className="block font-display text-2xl font-extrabold">{reviewText(review).title}</span>
            <span className="block text-ink-soft">{reviewText(review).note ?? `Một lượt ${SHORT}, gồm cả từ của các bài cũ`}</span>
          </span>
        </Link>
      )}
      {numbers && <Numbers numbers={numbers} />}
      <LevelTests state={state} today={today} />
      {state.points.earned > 0 && <Profile state={state} />}
      {numbers && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <DailyGoal state={state} today={today} />
            <WeekChart state={state} today={today} />
          </div>
          <BadgeShelf state={state} nextCount={20} />
        </>
      )}
      <p className="flex flex-wrap items-center gap-x-2">
        {mine.length > 0 ? "Đổi điện thoại, hay muốn học cả trên máy tính?" : "Đã học ở máy khác, hay trong Zalo, Facebook?"}
        <Link href={CARRY_PATH} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          {mine.length > 0 ? "Mang tiến độ sang máy khác" : "Mang tiến độ sang đây"}
        </Link>
      </p>
    </div>
  );
}
