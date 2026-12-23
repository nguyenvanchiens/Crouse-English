"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Course } from "@/content/types";
import { practiceHref, practiceTarget } from "@/lib/learn-path";
import { useProgress } from "@/lib/progress";

/** Sends the learner on to today's lesson's practice, once their progress is read. */
export function PracticeStart({ courses }: { courses: Course[] }) {
  const { state, ready } = useProgress();
  const router = useRouter();
  const target = ready ? practiceTarget(courses, state) : null;
  const href = target ? practiceHref(target.course.slug, target.lesson.slug) : null;
  useEffect(() => {
    if (href) router.replace(href);
  }, [href, router]);
  return (
    <main className="grid min-h-dvh place-items-center bg-sky p-6 text-center">
      <div>
        <p className="font-display text-2xl font-extrabold">Đang mở bài luyện của bạn…</p>
        {href && (
          <Link href={href} className="btn btn-primary mt-6">
            Bắt đầu
          </Link>
        )}
      </div>
    </main>
  );
}
