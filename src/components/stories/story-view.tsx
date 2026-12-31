"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { AddWordButton, useInReview } from "@/components/add-word-button";
import { LectureContent } from "@/components/lesson/step-lecture";
import { StepExercise } from "@/components/lesson/step-exercise";
import { StepTask, type TaskProgress } from "@/components/lesson/step-task";
import { SpeakingTimer } from "@/components/speaking-timer";
import type { ExerciseProgress } from "@/lib/lesson-draft";
import { progress, useProgress } from "@/lib/progress";
import { STORY_PLACE } from "@/lib/progress-core";
import { stopSound } from "@/lib/sound";
import { keepStoryDraft, readStoryDraft, readText, STEPS, storiesRead, STORIES_HREF, storyAfter, storyHref, storyMarks, type StoryDraft, type StoryMark, type StoryStep } from "@/lib/stories";
import type { StoryPageData } from "@/lib/story-page";
import { useStudyTimer } from "@/lib/use-study-timer";
import { StoryReader } from "./story-reader";

const NAMES: Record<StoryStep, string> = { read: "Đọc và nghe", ask: "Câu hỏi", point: "Điểm mới", tell: "Kể lại" };
const DONE_BY: Record<StoryStep, StoryMark> = { read: "read", ask: "asked", point: "point", tell: "told" };

/** The words of the story worth keeping, one tap away from the learner's own review. */
function Keep({ words }: { words: StoryPageData["words"] }) {
  const inReview = useInReview();
  const cards = words.map((w) => ({ word: w.en, meaning: w.vi, example: w.ex.length <= 160 ? w.ex : undefined }));
  const left = cards.filter((c) => !inReview(c));
  return (
    <section aria-labelledby="keep-title" className="clay mt-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="keep-title" className="font-display text-xl font-extrabold">Từ đáng giữ lại</h2>
        {left.length > 1 && (
          <button type="button" onClick={() => left.forEach((c) => progress.addCustomWord(c))} className="btn btn-ghost min-h-11 px-4 text-base">
            <Plus className="size-4" aria-hidden />
            Ôn cả {left.length} từ
          </button>
        )}
      </div>
      <ul className="mt-3 divide-y-2 divide-ink/10">
        {words.map((w, i) => (
          <li key={w.en} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
            <div className="min-w-0 flex-1 basis-56">
              <p>
                <span lang="en" className="font-display text-lg font-bold">{w.en}</span>: {w.vi}
              </p>
              <p lang="en" className="text-ink-soft">{w.ex}</p>
            </div>
            <AddWordButton small word={cards[i]} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Body({ story, draft, ready }: { story: StoryPageData; draft: StoryDraft | null; ready: boolean }) {
  const { state } = useProgress();
  const marks = storyMarks(state, story.slug);
  const [kept, setKept] = useState<StoryDraft>(draft ?? { step: "read", para: 0 });
  const { step } = kept;
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useStudyTimer();
  const keep = (part: Partial<StoryDraft>) => setKept((was) => ({ ...was, ...part }));
  const [first] = useState(kept);
  useEffect(() => {
    if (ready && kept !== first) keepStoryDraft(story.slug, kept);
  }, [ready, kept, first, story.slug]);
  const go = (to: StoryStep) => {
    stopSound();
    moved.current = true;
    keep({ step: to });
  };
  useEffect(() => {
    if (!moved.current) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [step]);
  const leave = (mark: StoryMark) => (mark === "read" ? progress.storyRead(story.slug) : progress.leaveMarks(STORY_PLACE, story.slug, [mark]));
  const next = storyAfter(state, story.slug);
  /** the way on stands out once what is on the screen is done */
  const on = (done: boolean) => `btn mt-6 min-h-14 w-full text-lg sm:w-auto ${done ? "btn-primary" : "btn-ghost"}`;

  return (
    <div ref={top} tabIndex={-1} className="focus-quiet mt-5 scroll-mt-4">
      <ol className="flex flex-wrap gap-2" aria-label="Các phần của truyện">
        {STEPS.map((s) => {
          const done = ready && marks.includes(DONE_BY[s]);
          return (
            <li key={s}>
              <button
                type="button"
                aria-current={s === step ? "step" : undefined}
                onClick={() => go(s)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-[2.5px] border-ink px-3.5 font-semibold transition-colors ${s === step ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
              >
                {done && <Check className="size-4" strokeWidth={3.5} aria-hidden />}
                {NAMES[s]}
                {done && <span className="sr-only">, đã xong</span>}
              </button>
            </li>
          );
        })}
      </ol>

      {step === "read" && (
        <>
          <p className="mt-4 text-lg">{story.lead}</p>
          <div className="clay mt-4 p-4 sm:p-7">
            <p className="mb-3 text-ink-soft">{story.voice}. Vừa nghe vừa nhìn chữ, hiểu đại ý là được.</p>
            <StoryReader story={story} start={Math.min(kept.para, story.paras.length - 1)} onPara={(para) => keep({ para })} />
          </div>
          <button
            type="button"
            className={on(true)}
            onClick={() => {
              leave("read");
              go("ask");
            }}
          >
            Đọc xong, sang câu hỏi
          </button>
          <Keep words={story.words} />
        </>
      )}

      {step === "ask" && (
        <div className="mt-4">
          <StepExercise items={story.asks} saved={kept.asks as ExerciseProgress | undefined} onProgress={(p) => keep({ asks: p })} onComplete={() => leave("asked")} />
          <button type="button" className={on(marks.includes("asked"))} onClick={() => go("point")}>
            Sang phần Điểm mới
          </button>
          <button type="button" onClick={() => go("read")} className="ml-0 mt-3 block min-h-11 font-semibold underline underline-offset-4">
            Đọc lại truyện
          </button>
        </div>
      )}

      {step === "point" && (
        <div className="mt-4 space-y-6">
          <article className="sm:rounded-[var(--radius-clay)] sm:border-[2.5px] sm:border-ink sm:bg-card sm:p-8 sm:shadow-[var(--shadow-clay)]">
            <LectureContent step={story.point} />
          </article>
          <h2 className="font-display text-2xl font-extrabold">Làm thử</h2>
          <StepExercise items={story.drill} saved={kept.drill as ExerciseProgress | undefined} onProgress={(p) => keep({ drill: p })} onComplete={() => leave("point")} />
          <button type="button" className={on(marks.includes("point"))} onClick={() => go("tell")}>
            Sang phần Kể lại
          </button>
        </div>
      )}

      {step === "tell" && (
        <div className="mt-4 space-y-6">
          <section aria-labelledby="say-title" className="clay p-5 sm:p-8">
            <h2 id="say-title" className="font-display text-2xl font-extrabold">Nói trước, viết sau</h2>
            <p className="mt-2 text-lg">Đọc đề ở dưới, rồi nói to bằng tiếng Anh, không nhìn truyện. Quên từ thì nói vòng bằng từ khác, đừng dừng lại.</p>
            <SpeakingTimer ready={1} talk={story.talk} />
          </section>
          <StepTask step={story.retell} done={ready && marks.includes("told")} saved={kept.text as TaskProgress | undefined} onProgress={(p) => keep({ text: p })} onComplete={() => leave("told")} />
        </div>
      )}

      {ready && marks.includes("read") && step === "tell" && (
        <section aria-label="Truyện tiếp theo" className="clay-soft mt-8 p-5">
          <p className="text-lg font-semibold">{readText(storiesRead(state))}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link href="/" className="btn btn-ghost">Về trang học hôm nay</Link>
            <Link href={next ? storyHref(next.slug) : STORIES_HREF} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {next ? `Truyện tiếp: ${next.vi}` : "Xem tất cả truyện"}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

/** A story and what is done with it, in four parts, none of them locked. As it is sent it shows the text itself: search engines read it, and so does a slow phone. */
export function StoryView({ story }: { story: StoryPageData }) {
  const { ready } = useProgress();
  return <Body key={ready ? "mine" : "sent"} story={story} draft={ready ? readStoryDraft(story.slug) : null} ready={ready} />;
}
