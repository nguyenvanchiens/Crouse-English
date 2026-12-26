"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import type { Course } from "@/content/types";
import { GUIDED_HOURS, contentHours, flattenLessons, formatHours, lessonParts } from "@/lib/course-utils";
import { courseStanding, hasBegun, lessonHref, practiceHref } from "@/lib/learn-path";
import { SHORT } from "@/lib/part-text";
import { useProgress } from "@/lib/progress";
import { testLine } from "@/lib/step-text";
import { CourseNext } from "@/components/learner/course-next";
import { ProgressBar } from "@/components/ui/progress-bar";

export function EnrollPanel({ course }: { course: Course }) {
  const { state, ready } = useProgress();
  const lessons = flattenLessons(course);
  const standing = courseStanding(course, state);
  // a quick practice counts as a start too, and so does its test
  const started = hasBegun(course, state) || standing.best !== null;

  if (course.status === "soon") {
    return (
      <div className="clay p-6">
        <p className="font-display text-xl font-bold">Khóa này chưa mở.</p>
        <p className="mt-1">Trong lúc chờ, bạn học lộ trình A1 đến C1 nhé.</p>
        <Link href="/khoa-hoc" className="btn btn-primary mt-5 w-full">Xem lộ trình</Link>
      </div>
    );
  }

  if (ready && started) {
    return (
      <div className="clay p-5 sm:p-6">
        <p className="font-display text-xl font-bold">{standing.passed ? "Bạn đã qua khóa này" : "Bạn đang học khóa này"}</p>
        <ProgressBar value={standing.percent} label={`Đã qua ${standing.covered}/${standing.total} bài`} className="mt-3" />
        <p className="mt-2 text-ink-soft">
          Đã qua {standing.covered}/{standing.total} bài{standing.full > 0 && standing.full < standing.covered ? `, trong đó ${standing.full} bài học đầy đủ` : ""}.
        </p>
        {standing.best !== null && <p className="text-ink-soft">{testLine(standing)}.</p>}
        <div className="mt-4">
          <CourseNext course={course} state={state} />
        </div>
      </div>
    );
  }

  // what a newcomer is offered is in the page as it is sent; a learner sees an outline until their progress is read
  const first = lessons[0].lesson;
  return (
    <>
    {!ready && <div className="clay hidden h-56 animate-pulse bg-card learner:block" aria-hidden />}
    <div className={`clay p-5 sm:p-6 ${ready ? "" : "learner:hidden"}`}>
      <p className="font-display text-3xl font-extrabold">Miễn phí</p>
      <p className="mt-1 text-ink-soft">
        {lessonParts(lessons.map((x) => x.lesson)).join(", ")}, khoảng {formatHours(contentHours(course))} giờ bài học. Không cần đăng ký tài khoản.
      </p>
      {standing.next ? (
        <>
          <Link href={practiceHref(course.slug, standing.next.slug)} className="btn btn-primary mt-5 w-full">
            <Zap className="size-5 shrink-0" aria-hidden />
            Học thử ngay · {SHORT}
          </Link>
          <Link href={lessonHref(course.slug, first.slug)} className="btn btn-ghost mt-3 w-full">
            Bắt đầu bài đầy đủ
          </Link>
        </>
      ) : (
        <Link href={lessonHref(course.slug, first.slug)} className="btn btn-primary mt-5 w-full">
          Bắt đầu học
        </Link>
      )}
      {course.goal === "lo-trinh" && (
        <p className="mt-6 rounded-2xl bg-sky px-4 py-3 text-sm">
          Theo Cambridge English, cần khoảng <strong>{GUIDED_HOURS[course.level][0]}–{GUIDED_HOURS[course.level][1]} giờ</strong> học
          và luyện tập (tính từ đầu) để đạt trình độ {course.level}. Khóa này là phần lõi; hãy học thêm theo{" "}
          <a href="#tu-hoc" className="font-semibold underline underline-offset-4">kế hoạch tự học</a> bên dưới.
        </p>
      )}
    </div>
    </>
  );
}
