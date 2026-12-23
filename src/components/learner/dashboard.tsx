"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BookOpen, Flame, Gamepad2, Layers, Star, Zap } from "lucide-react";
import type { Course } from "@/content/types";
import { QuestRow } from "@/components/practice/quest-row";
import { Reminder } from "@/components/practice/reminder";
import { lessonHref, lessonsOf, practiceCount, practiceHref, practiceTarget, PRACTICE_COVERS, type Target } from "@/lib/learn-path";
import { progress } from "@/lib/progress";
import { draftStep } from "@/lib/lesson-draft";
import { balance } from "@/lib/points";
import { displayStreak, dueWordCount, studySeconds, todayKey, type ProgressState } from "@/lib/progress-core";
import { questsFor } from "@/lib/quests";
import { LearnPathView } from "./learn-path-view";
import { BadgeShelf, DailyGoal, WeekChart } from "./progress-widgets";

/** Whether the learner has done anything yet: a returning learner gets the dashboard instead of the pitch. */
export const isReturning = (s: ProgressState) =>
  Object.keys(s.lessons).length > 0 ||
  Object.keys(s.practiced).length > 0 ||
  s.enrolled.length > 0 ||
  Object.keys(s.study).length > 0 ||
  s.placement !== null ||
  s.points.earned > 0;

/** The streak line at the top: kept today, at risk, or lost. */
function streakNote(state: ProgressState, today: string): { tone: string; text: string } {
  const streak = displayStreak(state.streak, today, state.rewards.freezes);
  const studiedToday = state.streak.lastDay === today;
  if (studiedToday) return { tone: "bg-leaf-soft", text: `Đã giữ chuỗi ${streak} ngày. Mai học tiếp để lên ${streak + 1}!` };
  if (streak > 0) return { tone: "bg-tangerine-soft", text: `Hôm nay bạn chưa học. Một lượt luyện 3 phút là giữ được chuỗi ${streak} ngày.` };
  if (state.bestStreak > 1) return { tone: "bg-sun-soft", text: `Chuỗi cũ của bạn là ${state.bestStreak} ngày. Bắt đầu chuỗi mới hôm nay nhé.` };
  return { tone: "bg-sun-soft", text: "Mỗi ngày một lượt luyện 3 phút, chuỗi ngày học sẽ dài dần." };
}

function StatPills({ state, today }: { state: ProgressState; today: string }) {
  const streak = displayStreak(state.streak, today, state.rewards.freezes);
  const lit = state.streak.lastDay === today;
  return (
    <div className="flex items-center gap-2">
      <p
        className={`flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink px-3 font-display text-xl font-extrabold tabular-nums ${lit ? "bg-tangerine-soft" : "bg-card"}`}
        title={lit ? "Hôm nay đã học" : "Hôm nay chưa học"}
      >
        <Flame className={`size-6 ${lit ? "fill-tangerine text-tangerine-deep" : "text-ink-soft"}`} aria-hidden />
        {streak}
        <span className="sr-only"> ngày học liên tiếp{lit ? ", hôm nay đã học" : ", hôm nay chưa học"}</span>
      </p>
      <Link href="/doi-qua" className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-card px-3 font-display text-xl font-extrabold tabular-nums hover:bg-sun-soft">
        <Star className="size-6 fill-sun text-ink" aria-hidden />
        {balance(state.points)}
        <span className="sr-only"> điểm học, mở trang đổi quà</span>
      </Link>
    </div>
  );
}

/** Today's lesson: the quick practice first (three minutes), the full lesson beside it. */
export function TodayCard({ target, state }: { target: Target; state: ProgressState }) {
  const { course, lesson } = target;
  const lessons = lessonsOf(course);
  const at = lessons.findIndex((l) => l.slug === lesson.slug);
  const chapter = course.modules.findIndex((m) => m.lessons.some((l) => l.slug === lesson.slug));
  const times = practiceCount(state, course, lesson);
  const draft = draftStep(course.slug, lesson.slug);
  return (
    <section aria-labelledby="today-title" className="clay relative overflow-hidden bg-sun p-6 sm:p-7">
      <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-sun-soft/60" />
      <p className="relative text-sm font-extrabold uppercase tracking-wide">
        {target.nextLevel ? `Lên cấp ${course.level}!` : "Bài hôm nay"} · {course.level} · Chương {chapter + 1}
      </p>
      <h2 id="today-title" className="relative mt-1 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{lesson.title}</h2>
      <div className="relative mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
        <span>
          Bài {at + 1}/{lessons.length}
        </span>
        <span className="flex items-center gap-1.5">
          {Array.from({ length: PRACTICE_COVERS }, (_, i) => (
            <span key={i} aria-hidden className={`size-3 rounded-full border-2 border-ink ${i < times ? "bg-leaf" : "bg-card"}`} />
          ))}
          Luyện {Math.min(times, PRACTICE_COVERS)}/{PRACTICE_COVERS} lượt
        </span>
      </div>
      <div className="relative mt-5 grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Link href={practiceHref(course.slug, lesson.slug)} className="btn btn-primary min-h-16 w-full text-xl">
          <Zap className="size-6 fill-sun" aria-hidden />
          Luyện nhanh · 3 phút
        </Link>
        {!lesson.final && (
          <Link href={lessonHref(course.slug, lesson.slug)} className="btn btn-ghost min-h-16 w-full flex-col gap-0 text-lg leading-tight">
            <span className="flex items-center gap-2">
              <BookOpen className="size-5" aria-hidden />
              {draft ? "Học tiếp bài đầy đủ" : "Học bài đầy đủ"}
            </span>
            <span className="text-sm font-semibold text-ink-soft">{draft ? `Đang ở bước ${draft.step}/${draft.total}` : `${lesson.minutes} phút, chia nhiều bước`}</span>
          </Link>
        )}
      </div>
    </section>
  );
}

function QuestCard({ state, today }: { state: ProgressState; today: string }) {
  const quests = questsFor(today, state.daily, studySeconds(state, today) / 60, state.dailyGoal);
  const left = quests.filter((q) => q.progress < q.target).length;
  return (
    <section aria-labelledby="quests-title" className="clay p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="quests-title" className="font-display text-xl font-extrabold">Nhiệm vụ hôm nay</h2>
        <p className="text-sm font-semibold text-ink-soft">{left === 0 ? "Xong hết!" : `Còn ${left}`}</p>
      </div>
      <ul className="mt-4 space-y-3">
        {quests.map((q) => (
          <QuestRow key={q.id} q={q} />
        ))}
      </ul>
    </section>
  );
}

function ShortTiles({ dueWords, level }: { dueWords: number; level: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      <Link href="/on-tap-tu-vung" className="clay flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
        <Layers className="size-9 shrink-0 text-tangerine-deep" aria-hidden />
        <span>
          <span className="block font-display text-xl font-extrabold">{dueWords > 0 ? `Ôn ${dueWords} từ` : "Ôn từ vựng"}</span>
          <span className="block text-ink-soft">{dueWords > 0 ? `Khoảng ${Math.max(1, Math.ceil(dueWords / 6))} phút` : "Không có từ đến hạn hôm nay"}</span>
        </span>
      </Link>
      <Link href={`/tro-choi/lo-trinh/${level}`} className="clay flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
        <Gamepad2 className="size-9 shrink-0 text-grape" aria-hidden />
        <span>
          <span className="block font-display text-xl font-extrabold">Chơi một lượt</span>
          <span className="block text-ink-soft">Khoảng 3 phút, vẫn tính vào mục tiêu</span>
        </span>
      </Link>
    </div>
  );
}

/**
 * The home page of a learner who has started, built like a learning app: today's lesson with its three-minute
 * practice up front, the day's quests, the course as a winding path, and around them the streak, points, goal,
 * reviews due and a daily reminder. Phones get one column in that order; wide screens put the path in the
 * middle and the rest beside it.
 */
export function Dashboard({ courses, state }: { courses: Course[]; state: ProgressState }) {
  const today = todayKey();
  // a quest done but not paid (met another way than a session, a review or study time) pays when it shows
  useEffect(() => progress.payQuests(), []);
  const target = practiceTarget(courses, state);
  const dueWords = dueWordCount(courses, state, today);
  const note = streakNote(state, today);
  const level = (target?.course.level ?? state.placement?.startLevel ?? "A1").toLowerCase();

  return (
    <section aria-labelledby="dash-title" className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:pt-10">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 id="dash-title" className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              Chào {state.learnerName ?? "bạn"}! 👋
            </h1>
            <div className="lg:hidden">
              <StatPills state={state} today={today} />
            </div>
          </div>
          <p role="status" className={`-mt-2 rounded-2xl border-2 border-ink px-4 py-3 font-semibold ${note.tone}`}>{note.text}</p>
          {target && <TodayCard target={target} state={state} />}
          <div className="space-y-6 lg:hidden">
            <QuestCard state={state} today={today} />
            <ShortTiles dueWords={dueWords} level={level} />
          </div>
          {target && <LearnPathView course={target.course} state={state} current={target.lesson} />}
          <div className="grid gap-6 xl:grid-cols-2">
            <WeekChart state={state} today={today} />
            <BadgeShelf state={state} />
          </div>
        </div>
        <aside className="space-y-6" aria-label="Tiến độ của bạn">
          <div className="hidden space-y-6 lg:block">
            <StatPills state={state} today={today} />
            <QuestCard state={state} today={today} />
            <ShortTiles dueWords={dueWords} level={level} />
          </div>
          <DailyGoal state={state} today={today} />
          <Reminder />
        </aside>
      </div>
    </section>
  );
}
