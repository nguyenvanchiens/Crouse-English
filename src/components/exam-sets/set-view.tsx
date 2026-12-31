"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { LectureContent } from "@/components/lesson/step-lecture";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import type { SetPageData } from "@/lib/exam-set-page";
import { progress, useProgress } from "@/lib/progress";
import { STORY_PLACE } from "@/lib/progress-core";
import { stopSound } from "@/lib/sound";
import { isRead, keepSetDraft, readSetDraft, SETS_HREF, storyHref, storyMarks, type SetDraft } from "@/lib/stories";
import { useStudyTimer } from "@/lib/use-study-timer";
import { SetPartView } from "./set-parts";

/** A part done, counted from 0, among the marks of its set. */
const markOf = (part: number) => `p${part + 1}`;

function Body({ set, draft, ready }: { set: SetPageData; draft: SetDraft | null; ready: boolean }) {
  const { state } = useProgress();
  const marks = storyMarks(state, set.slug);
  const [first] = useState<SetDraft>(draft ?? { at: 0, parts: {} });
  const [kept, setKept] = useState(first);
  const at = Math.min(kept.at, set.parts.length);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useStudyTimer();
  useEffect(() => {
    if (ready && kept !== first) keepSetDraft(set.slug, kept);
  }, [ready, kept, first, set.slug]);
  const go = (to: number) => {
    stopSound();
    moved.current = true;
    setKept((k) => ({ ...k, at: to }));
  };
  useEffect(() => {
    if (!moved.current) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [at]);
  const isDone = (part: number) => marks.includes(markOf(part));
  const allDone = set.parts.every((_, i) => isDone(i));
  const finish = (part: number) => {
    // a part done is a day of study, whether the rest is done today or later
    if (!isDone(part)) progress.practice();
    progress.leaveMarks(STORY_PLACE, set.slug, [markOf(part)]);
    if (set.parts.every((_, i) => i === part || isDone(i))) progress.storyRead(set.slug);
  };
  const part = at > 0 ? set.parts[at - 1] : null;
  /** at the last part: the first one that was passed over */
  const left = ready && at === set.parts.length ? set.parts.findIndex((_, i) => i !== at - 1 && !isDone(i)) : -1;
  const next = EXAM_SETS.find((s) => s.level === set.level && s.slug !== set.slug && !isRead(state, s.slug));
  const names = ["Cách làm", ...(set.parts.length === 1 ? ["Làm bài"] : set.parts.map((_, i) => `Bài ${i + 1}`))];

  return (
    <div ref={top} tabIndex={-1} className="focus-quiet mt-5 scroll-mt-4">
      <ol className="flex flex-wrap gap-2" aria-label="Các phần">
        {names.map((name, i) => {
          const done = ready && i > 0 && isDone(i - 1);
          return (
            <li key={name}>
              <button
                type="button"
                aria-current={i === at ? "step" : undefined}
                onClick={() => go(i)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-[2.5px] border-ink px-3.5 font-semibold transition-colors ${i === at ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
              >
                {done && <Check className="size-4" strokeWidth={3.5} aria-hidden />}
                {name}
                {done && <span className="sr-only">, đã xong</span>}
              </button>
            </li>
          );
        })}
      </ol>

      {part === null ? (
        <article className="mt-5 sm:rounded-[var(--radius-clay)] sm:border-[2.5px] sm:border-ink sm:bg-card sm:p-8 sm:shadow-[var(--shadow-clay)]">
          <LectureContent step={set.how} />
        </article>
      ) : (
        <div className="mt-5">
          <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{part.title}</h2>
          <p lang="en" className="mb-5 mt-2 text-lg font-medium">{part.task}</p>
          <SetPartView key={at} part={part} level={set.level} done={ready && isDone(at - 1)} saved={kept.parts[at]} onSave={(saved) => setKept((k) => ({ ...k, parts: { ...k.parts, [at]: saved } }))} onDone={() => finish(at - 1)} />
        </div>
      )}

      {at < set.parts.length ? (
        <button type="button" onClick={() => go(at + 1)} className={`btn mt-6 min-h-14 w-full text-lg sm:w-auto ${at === 0 || (ready && isDone(at - 1)) ? "btn-primary" : "btn-ghost"}`}>
          {at === 0 ? "Làm bài" : `Sang ${names[at + 1].toLowerCase()}`}
        </button>
      ) : left >= 0 ? (
        <button type="button" onClick={() => go(left + 1)} className={`btn mt-6 min-h-14 w-full text-lg sm:w-auto ${isDone(at - 1) ? "btn-primary" : "btn-ghost"}`}>
          {`Làm nốt ${names[left + 1].toLowerCase()}, chưa xong`}
        </button>
      ) : (
        ready &&
        allDone && (
          <section aria-label="Làm gì tiếp" className="clay-soft mt-8 p-5">
            <p className="text-lg font-semibold">Bạn đã làm xong bộ này.</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link href="/" className="btn btn-primary">Về trang học hôm nay</Link>
              <Link href={next ? storyHref(next.slug) : SETS_HREF} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                {next ? `Bộ tiếp: ${next.vi}` : "Xem tất cả các bộ"}
              </Link>
            </div>
          </section>
        )
      )}
    </div>
  );
}

/** How a task of the exam goes, and a go at each part of it; none is locked. As it is sent it tells how: search engines read it. */
export function SetView({ set }: { set: SetPageData }) {
  const { ready } = useProgress();
  return <Body key={ready ? "mine" : "sent"} set={set} draft={ready ? readSetDraft(set.slug) : null} ready={ready} />;
}
