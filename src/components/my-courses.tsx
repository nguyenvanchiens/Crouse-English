"use client";

import Link from "next/link";
import { Coins, Flame, Gauge, Layers, NotebookPen } from "lucide-react";
import { rewardById } from "@/content/rewards";
import { balance } from "@/lib/points";
import { Avatar } from "@/components/points";
import type { Course } from "@/content/types";
import { suggestCourseSlug } from "@/lib/course-utils";
import { asksAnything } from "@/lib/due";
import { courseStanding, nextStep, REVIEW_HREF } from "@/lib/learn-path";
import { levelPose } from "@/lib/mascot";
import { SHORT } from "@/lib/part-text";
import { displayStreak, todayKey } from "@/lib/progress-core";
import { useProgress } from "@/lib/progress";
import { reviewText, testLine } from "@/lib/step-text";
import { GOAL_META } from "@/components/course/goal-meta";
import { EmptyState } from "@/components/ui/empty-state";
import { Mascot } from "@/components/ui/mascot";
import { PersistNotice } from "@/components/ui/persist-notice";
import { CourseNext } from "@/components/learner/course-next";
import { BadgeShelf, DailyGoal, WeekChart } from "@/components/learner/progress-widgets";
import { ProgressBar } from "@/components/ui/progress-bar";

export function MyCourses({ courses }: { courses: Course[] }) {
  const { state, ready } = useProgress();
  if (!ready) return <div className="clay mt-10 h-64 animate-pulse bg-card" aria-hidden />;

  const mine = courses.filter((c) => state.enrolled.includes(c.slug));
  const streak = displayStreak(state.streak, todayKey(), state.rewards.freezes);
  const lessonsBehind = courses.reduce((n, c) => n + courseStanding(c, state).covered, 0);
  const placement = state.placement;
  const suggested = placement ? courses.find((c) => c.slug === suggestCourseSlug(placement.startLevel)) : null;
  const today = todayKey();
  const review = nextStep(courses, state, today)?.review;

  return (
    <div className="mt-10 space-y-10">
      <PersistNotice />
      {review && asksAnything(review) && (
        <Link href={REVIEW_HREF} className="clay flex items-center gap-4 bg-sun-soft p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <Layers className="size-9 shrink-0 text-tangerine-deep" aria-hidden />
          <span>
            <span className="block font-display text-2xl font-extrabold">{reviewText(review).title}</span>
            <span className="block text-ink-soft">{reviewText(review).note ?? `Ôn ${SHORT} hôm nay để nhớ lâu những từ đã học.`}</span>
          </span>
        </Link>
      )}
      <Link href="/doi-qua" className="clay flex flex-wrap items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
        <Avatar id={state.rewards.avatar} />
        <span className="min-w-48 flex-1">
          <span className="block font-display text-xl font-bold">{state.learnerName ?? "Hồ sơ học của bạn"}</span>
          {rewardById(state.rewards.title) && <span className="block font-semibold text-grape">{rewardById(state.rewards.title)!.name}</span>}
          <span className="block text-ink-soft">{state.rewards.freezes > 0 ? `${state.rewards.freezes} thẻ đóng băng chuỗi · ` : ""}Bấm để đổi quà</span>
        </span>
        <span className="flex items-center gap-2 font-display text-3xl font-extrabold tabular-nums">
          <Coins className="size-8 text-tangerine-deep" aria-hidden />
          {balance(state.points).toLocaleString("vi-VN")}
          <span className="text-base font-semibold text-ink-soft">điểm</span>
        </span>
      </Link>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="clay flex items-center gap-4 p-5">
          <Flame className="size-9 text-tangerine-deep" aria-hidden />
          <div>
            <p className="font-display text-3xl font-extrabold">{streak} ngày</p>
            <p className="text-ink-soft">học liên tiếp</p>
          </div>
        </div>
        <div className="clay flex items-center gap-4 p-5">
          <NotebookPen className="size-9 text-grape" aria-hidden />
          <div>
            <p className="font-display text-3xl font-extrabold">{lessonsBehind} bài</p>
            <p className="text-ink-soft">đã qua</p>
          </div>
        </div>
        <div className="clay flex items-center gap-4 p-5">
          <Gauge className="size-9 text-leaf" aria-hidden />
          {state.placement ? (
            <div>
              <p className="font-display text-3xl font-extrabold">{state.placement.startLevel}</p>
              <p className="text-ink-soft">cấp nên bắt đầu, theo bài kiểm tra</p>
            </div>
          ) : (
            <Link href="/kiem-tra-trinh-do" className="font-semibold underline underline-offset-4">
              Làm bài kiểm tra trình độ
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DailyGoal state={state} today={today} />
        <WeekChart state={state} today={today} />
      </div>
      <BadgeShelf state={state} nextCount={20} />

      {mine.length === 0 ? (
        <EmptyState
          title="Bạn chưa đăng ký khóa học nào"
          body="Làm bài kiểm tra 5–20 phút để biết nên bắt đầu từ đâu, hoặc bắt đầu ngay một bài miễn phí."
        >
          {suggested ? (
            <Link href={`/khoa-hoc/${suggested.slug}`} className="btn btn-primary">Xem khóa gợi ý: {suggested.title}</Link>
          ) : (
            <Link href="/kiem-tra-trinh-do" className="btn btn-primary">Kiểm tra trình độ</Link>
          )}
          <Link href="/bat-dau" className="btn btn-ghost">Hướng dẫn cho người mới</Link>
        </EmptyState>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {mine.map((c) => {
            const standing = courseStanding(c, state);
            const pose = levelPose(c);
            return (
              <article key={c.slug} className={`clay flex flex-col p-6 ${GOAL_META[c.goal].tone}`}>
                <div className="flex items-end justify-between gap-3">
                  <h2 className="min-w-0 self-center text-balance font-display text-2xl font-extrabold">{c.title}</h2>
                  {pose && <Mascot pose={pose} className="-mt-2 h-20 shrink-0" />}
                </div>
                <ProgressBar value={standing.percent} label={`${c.title}: đã qua ${standing.covered}/${standing.total} bài`} className="mt-3" />
                <p className="mt-2 font-medium">
                  Đã qua {standing.covered}/{standing.total} bài. {standing.test && `${testLine(standing)}.`}
                </p>
                <div className="mt-6">
                  <CourseNext course={c} state={state} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
