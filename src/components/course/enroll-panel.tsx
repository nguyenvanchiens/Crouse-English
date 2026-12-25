"use client";

import Link from "next/link";
import { useState } from "react";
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
  const [notified, setNotified] = useState(false);
  const lessons = flattenLessons(course);
  const standing = courseStanding(course, state);
  // a quick practice counts as a start too, and so does its test
  const started = hasBegun(course, state) || standing.best !== null;

  const summary = (
    <>
      <p className="font-display text-3xl font-extrabold">Miễn phí</p>
      <p className="mt-1 text-ink-soft">
        {lessonParts(lessons.map((x) => x.lesson)).join(", ")}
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
        <p className="font-display text-xl font-bold">{standing.passed ? "Bạn đã qua khóa này" : "Bạn đang học khóa này"}</p>
        <ProgressBar value={standing.percent} label={`Đã qua ${standing.covered}/${standing.total} bài`} className="mt-4" />
        <p className="mt-2 text-ink-soft">
          Đã qua {standing.covered}/{standing.total} bài{standing.full > 0 && standing.full < standing.covered ? `, trong đó ${standing.full} bài học đầy đủ` : ""}.
        </p>
        {standing.test && <p className="text-ink-soft">{testLine(standing)}.</p>}
        <div className="mt-5">
          <CourseNext course={course} state={state} />
        </div>
      </div>
    );
  }

  const first = lessons[0].lesson;
  return (
    <div className="clay p-6">
      {summary}
      {standing.next ? (
        <>
          <Link href={practiceHref(course.slug, standing.next.slug)} className="btn btn-primary mt-6 w-full">
            <Zap className="size-5 shrink-0" aria-hidden />
            Học thử ngay · {SHORT}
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
