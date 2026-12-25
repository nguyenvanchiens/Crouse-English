"use client";

import Link from "next/link";
import type { Course } from "@/content/types";
import { Mascot } from "@/components/ui/mascot";
import { stepHref, studyStep } from "@/lib/learn-path";
import type { ProgressState } from "@/lib/progress-core";
import { partLink } from "@/lib/step-text";

/**
 * A review with nothing to ask: the words could not be loaded (`missing`; the progress itself is on the device), or
 * none has been met yet.
 */
export function NothingToReview({ missing, courses, state, onRetry }: { missing: boolean; courses: Course[]; state: ProgressState; onRetry: () => void }) {
  const study = studyStep(courses, state);
  const lesson = study && study.kind !== "done" && study.kind !== "test" ? study : null;
  const part = lesson?.kind === "lesson" ? lesson.part : undefined;
  return (
    <main className="grid min-h-dvh place-items-center bg-sky p-6 text-center">
      <div className="w-full max-w-md">
        <Mascot pose={missing ? "puzzled" : "book"} className="mx-auto h-40 short:h-24" />
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">{missing ? "Chưa tải được từ cần ôn" : "Chưa có từ nào để ôn"}</h1>
        <p className="mt-2 text-lg text-ink-soft">
          {missing
            ? "Mạng đang yếu hoặc bị ngắt. Tiến độ của bạn vẫn còn nguyên trên máy này."
            : "Luyện một bài trước đã. Từ của bài sẽ được hỏi lại ở đây từ ngày mai."}
        </p>
        <div className="mt-6 grid gap-3">
          {missing && (
            <button type="button" onClick={onRetry} className="btn btn-primary min-h-14 w-full text-lg">
              Thử lại
            </button>
          )}
          {lesson && (
            <Link href={stepHref(lesson)} className={`btn min-h-14 w-full text-lg ${missing ? "btn-ghost" : "btn-primary"}`}>
              {part ? partLink(lesson.lesson, part) : missing ? "Học bài mới luôn" : `Luyện bài: ${lesson.lesson.title}`}
            </Link>
          )}
          <Link href="/" className="mx-auto min-h-11 py-2.5 font-semibold underline underline-offset-4">
            Về trang học
          </Link>
        </div>
      </div>
    </main>
  );
}
