"use client";

import Link from "next/link";
import { Check, Zap } from "lucide-react";
import type { Course } from "@/content/types";
import type { BankTopic } from "@/lib/bank";
import { bankMet, BUNCH } from "@/lib/bunch";
import { REVIEW_HREF } from "@/lib/learn-path";
import { bunchHref } from "@/lib/next-step";
import { progress, useProgress } from "@/lib/progress";
import { topicKey } from "@/lib/progress-core";
import { REVIEW_ACTION } from "@/lib/step-text";

/** What the learner can do with a topic: learn its next eight words, and leave it out of what is learned and reviewed. */
export function TopicActions({ course, topic }: { course: Course; topic: BankTopic }) {
  const { state, ready } = useProgress();
  const key = topicKey(course.slug, topic.id);
  const on = state.topics.includes(key);
  const off = state.bunch.off.includes(key);
  // counted without the learner's choice: taken out, its words were met all the same
  const { met, total } = bankMet(course, [topic], { ...state, bunch: { ...state.bunch, off: [] } });
  const left = total - met;
  return (
    <div className={`mt-5 ${ready ? "" : "invisible"}`}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {left > 0 ? (
          <Link href={bunchHref(course.slug, topic.id)} className="btn btn-primary max-sm:w-full">
            <Zap className="size-5 fill-sun" aria-hidden />
            Học {Math.min(BUNCH, left)} từ của chủ đề này
          </Link>
        ) : (
          <Link href={REVIEW_HREF} className="btn btn-primary max-sm:w-full">
            {REVIEW_ACTION}
          </Link>
        )}
        <p role="status" className="flex items-center gap-1.5 font-semibold">
          {left === 0 && <Check className="size-5 text-leaf" strokeWidth={3} aria-hidden />}
          {off ? "Đã bỏ chủ đề này khỏi lịch học và lịch ôn" : `Đã gặp ${met}/${total} từ`}
        </p>
      </div>
      {(on || off) && (
        <button type="button" onClick={() => progress.toggleTopic(key)} className="mt-1 min-h-11 font-semibold underline underline-offset-4">
          {off ? "Đưa trở lại lịch ôn" : "Bỏ khỏi lịch ôn"}
        </button>
      )}
    </div>
  );
}
