"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Flame, Gamepad2, Layers, Star } from "lucide-react";
import type { Course } from "@/content/types";
import { QuestRow } from "@/components/practice/quest-row";
import { Reminder } from "@/components/practice/reminder";
import { asksAnything } from "@/lib/due";
import { nextStep, REVIEW_HREF, topicsHref, type NextStep } from "@/lib/learn-path";
import { progress } from "@/lib/progress";
import { balance } from "@/lib/points";
import { displayStreak, studySeconds, todayKey, type ProgressState } from "@/lib/progress-core";
import { questsFor } from "@/lib/quests";
import { warmReview } from "@/lib/review-data";
import type { ReviewIndex } from "@/lib/review-source";
import { reviewText } from "@/lib/step-text";
import { LearnPathView } from "./learn-path-view";
import { LevelStrip } from "./level-strip";
import { BadgeShelf, DailyGoal, WeekChart } from "./progress-widgets";
import { TodayCard } from "./today-card";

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

/** The review and a game, a tap away: the words due, unless the card above already offers them. */
function ShortTiles({ next }: { next: NextStep }) {
  const { course } = next.study;
  const due = asksAnything(next.review);
  const { title, note } = reviewText(next.review);
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      {!next.reviewFirst && (
        <Link href={due ? REVIEW_HREF : topicsHref(course)} className="clay flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <Layers className="size-9 shrink-0 text-tangerine-deep" aria-hidden />
          <span>
            <span className="block font-display text-xl font-extrabold">{due ? title : "Thêm chủ đề từ vựng"}</span>
            <span className="block text-ink-soft">{due ? (note ?? "Một lượt 3 phút, gồm cả từ của các bài cũ") : "Hôm nay chưa có từ nào đến lượt ôn"}</span>
          </span>
        </Link>
      )}
      <Link href={`/tro-choi/lo-trinh/${course.level.toLowerCase()}`} className="clay flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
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
 * The home page of a learner who has started, built like a learning app: the one thing to do now up front (old words
 * first when enough wait, else today's lesson), the day's quests, the levels and the course as a winding path, and
 * around them the streak, points, goal, the review and a daily reminder. Phones get one column in that order; wide
 * screens put the path in the middle and the rest beside it.
 */
export function Dashboard({ courses, files, state }: { courses: Course[]; files: ReviewIndex; state: ProgressState }) {
  const today = todayKey();
  // the old words the next session asks, fetched before it is opened
  const start = useRef(state);
  useEffect(() => void warmReview(files, start.current, todayKey()), [files]);
  // a quest done but not paid (met another way than a session, a review or study time) pays when it shows
  useEffect(() => progress.payQuests(), []);
  const next = nextStep(courses, state, today);
  const note = streakNote(state, today);
  if (!next) return null;
  const { course } = next.study;
  const tiles = <ShortTiles next={next} />;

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
          <TodayCard courses={courses} next={next} state={state} />
          <div className="space-y-6 lg:hidden">
            <QuestCard state={state} today={today} />
            {tiles}
          </div>
          <LearnPathView key={course.slug} course={course} state={state} current={next.study.kind === "done" ? null : next.study.lesson}>
            <LevelStrip courses={courses} state={state} />
          </LearnPathView>
          <div className="grid gap-6 xl:grid-cols-2">
            <WeekChart state={state} today={today} />
            <BadgeShelf state={state} />
          </div>
        </div>
        <aside className="space-y-6" aria-label="Tiến độ của bạn">
          <div className="hidden space-y-6 lg:block">
            <StatPills state={state} today={today} />
            <QuestCard state={state} today={today} />
            {tiles}
          </div>
          <DailyGoal state={state} today={today} />
          <Reminder />
        </aside>
      </div>
    </section>
  );
}
