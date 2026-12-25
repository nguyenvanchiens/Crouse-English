"use client";

import { useState } from "react";
import { ByEar } from "@/components/lesson/by-ear";
import type { Exercise } from "@/content/types";
import type { HeardScene } from "@/lib/lesson-scenes";
import { progress, useProgress } from "@/lib/progress";
import { linesSeen } from "@/lib/real-list";

/**
 * A passage of real people on its own page. That it was heard to its end is kept with its lesson, as in the full lesson;
 * nothing is earned here, and the lesson's own part is not done by it.
 */
export function RealPassagePlayer({ courseSlug, lessonSlug, heard, questions }: { courseSlug: string; lessonSlug: string; heard: HeardScene; questions: Exercise[] }) {
  const { state, ready } = useProgress();
  const [shown, setShown] = useState(false);
  // the questions' options are turned round by chance, so nothing of them can be in the page as it is sent
  if (!ready) return <div className="min-h-[40rem]" />;
  return (
    <ByEar
      heard={heard}
      questions={questions}
      ask="Họ nói gì?"
      under="h1"
      known={linesSeen(state, { courseSlug, lessonSlug })}
      shown={shown}
      onShow={() => setShown(true)}
      onWhole={() => {
        setShown(true);
        progress.leaveMarks(courseSlug, lessonSlug, ["heard:hear"]);
      }}
      onComplete={() => setShown(true)}
    />
  );
}
