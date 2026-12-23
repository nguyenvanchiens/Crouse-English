"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Zap } from "lucide-react";
import type { Course } from "@/content/types";
import { GUIDED_HOURS, contentHours, flattenLessons, formatHours, lessonCounts } from "@/lib/course-utils";
import { isCovered, lastActivity, lessonHref, nextUncovered, practiceHref } from "@/lib/learn-path";
import { certificateStatus, courseProgress } from "@/lib/progress-core";
import { useProgress } from "@/lib/progress";
import { ProgressBar } from "@/components/ui/progress-bar";

export function EnrollPanel({ course }: { course: Course }) {
  const { state, ready } = useProgress();
  const [notified, setNotified] = useState(false);
  const lessons = flattenLessons(course);
  const counts = lessonCounts(course);
  const p = courseProgress(course, state);
  // a quick practice counts as a start too
  const started = p.done > 0 || lastActivity(course, state) > 0;
  const covered = lessons.filter((x) => !x.lesson.final && isCovered(state, course, x.lesson)).length;
  const toPractise = nextUncovered(course, state);

  const summary = (
    <>
      <p className="font-display text-3xl font-extrabold">Miễn phí</p>
      <p className="mt-1 text-ink-soft">
        {counts.lessons} bài học{counts.reviews > 0 ? `, ${counts.reviews} bài ôn tập` : ""}
        {course.status === "open" ? `, khoảng ${formatHours(contentHours(course))} giờ bài học` : ""}. Không cần đăng ký tài khoản.
      </p>
      {course.status === "open" && course.goal === "lo-trinh" && (
        <p className="mt-3 rounded-2xl bg-sky px-4 py-3 text-sm">
          Theo Cambridge English, cần khoảng <strong>{GUIDED_HOURS[course.level][0]}–{GUIDED_HOURS[course.level][1]} giờ</strong> học
          và luyện tập (tính từ đầu) để đạt trình độ {course.level}. Khóa này là phần lõi; hãy học thêm theo{" "}
          <a href="#tu-hoc" className="font-semibold underline underline-offset-4">kế hoạch tự học</a> bên dưới.
        </p>
      )}
    </>
  );

  if (!ready) return <div className="clay h-56 animate-pulse bg-card" aria-hidden />;

  if (course.status === "soon") {
    return (
      <div className="clay p-6">
        {summary}
        <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => setNotified(true)} disabled={notified}>
          Báo tôi khi mở khóa
        </button>
        {notified && <p role="status" className="mt-3 font-medium">Đã ghi nhận yêu cầu của bạn.</p>}
      </div>
    );
  }

  if (started) {
    return (
      <div className="clay p-6">
        <p className="font-display text-xl font-bold">Bạn đang học khóa này</p>
        <ProgressBar value={p.percent} label={`Tiến độ ${p.percent}%`} className="mt-4" />
        <p className="mt-2 text-ink-soft">
          Đã học đầy đủ {p.done}/{p.total} bài{covered > p.done ? `, đã qua ${covered} bài kể cả luyện nhanh` : ""}
        </p>
        {toPractise ? (
          // one lesson, two ways in: the next one not behind the learner yet
          <>
            <p className="mt-5 font-display text-lg font-bold leading-snug">Bài tiếp: {toPractise.title}</p>
            <Link href={practiceHref(course.slug, toPractise.slug)} className="btn btn-primary mt-3 w-full">
              <Zap className="size-5 shrink-0" aria-hidden />
              Luyện nhanh · 3 phút
            </Link>
            <Link href={lessonHref(course.slug, toPractise.slug)} className="btn btn-ghost mt-3 w-full">
              <BookOpen className="size-5 shrink-0" aria-hidden />
              Học bài đầy đủ
            </Link>
          </>
        ) : p.nextLesson ? (
          <Link href={lessonHref(course.slug, p.nextLesson.slug)} className="btn btn-primary mt-6 w-full">
            <BookOpen className="size-5 shrink-0" aria-hidden />
            Học bài đầy đủ: {p.nextLesson.title}
          </Link>
        ) : (
          <Link href={`/hoc/${course.slug}/hoan-thanh`} className="btn btn-primary mt-6 w-full">
            {certificateStatus(course, state).status === "final-failed" ? "Làm lại bài kiểm tra" : "Xem chứng chỉ"}
          </Link>
        )}
      </div>
    );
  }

  const first = lessons[0].lesson;
  return (
    <div className="clay p-6">
      {summary}
      {toPractise ? (
        <>
          <Link href={practiceHref(course.slug, toPractise.slug)} className="btn btn-primary mt-6 w-full">
            <Zap className="size-5 shrink-0" aria-hidden />
            Học thử ngay · 3 phút
          </Link>
          <Link href={lessonHref(course.slug, first.slug)} className="btn btn-ghost mt-3 w-full">
            Bắt đầu bài đầy đủ
          </Link>
        </>
      ) : (
        <Link href={lessonHref(course.slug, first.slug)} className="btn btn-primary mt-6 w-full">
          Bắt đầu học
        </Link>
      )}
    </div>
  );
}
