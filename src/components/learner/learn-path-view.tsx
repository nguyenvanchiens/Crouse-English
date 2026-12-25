"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, Check, ChevronDown, ChevronRight, Crown, Dumbbell, Trophy, Zap, type LucideIcon } from "lucide-react";
import { LessonIcon } from "@/components/ui/lesson-icon";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { resumeText } from "@/lib/home-text";
import { coursePath, lessonHref, practiceHref, type NodeKind, type PathNode, type StudyStep } from "@/lib/learn-path";
import { partMarks, type PartMark } from "@/lib/part-text";
import { afterLeaving, chapterCount, leaveQuestion, mayLeave, nodeLook, nodePart, nodeStatus, startText, type NodeLook } from "@/lib/path-text";
import { progress } from "@/lib/progress";
import { todayKey, type ProgressState } from "@/lib/progress-core";
import { sessionKey } from "@/lib/session-store";
import { practiceAction } from "@/lib/step-text";
import { PART_ICONS, PartRing } from "./part-strip";

/** How far each node sits from the middle, in turn, as a share of the farthest: the path winds down the page. */
const WIND = [0, 0.63, 1, 0.63, 0, -0.63, -1, -0.63];
/** The farthest: on a narrow phone, no more than leaves a title of 10rem inside the card. */
const FAR = "min(76px, 50% - 5rem + 14px)";
const CHAPTER_TONE = ["bg-sun", "bg-leaf-soft", "bg-grape-soft", "bg-sky-deep", "bg-tangerine-soft", "bg-sun-soft"];

const TONE: Record<NodeLook["tone"], string> = {
  now: "bg-tangerine",
  full: "bg-sun",
  covered: "bg-leaf-soft",
  begun: "bg-sun-soft",
  test: "bg-grape-soft",
  ahead: "bg-card",
};
/** For a lesson without a picture of its own. */
const KIND: Record<NodeKind, LucideIcon> = { lesson: BookOpen, review: Dumbbell, final: Trophy };

const nodeId = (lesson: string) => `path-${lesson}`;

/** At the corner of a lesson's button: behind the learner, or done in full. */
function Sign({ sign }: { sign: NonNullable<NodeLook["sign"]> }) {
  const Icon = sign === "crown" ? Crown : Check;
  return (
    <span aria-hidden className={`absolute -right-1 -top-1 grid size-7 place-items-center rounded-full border-[2.5px] border-ink ${sign === "crown" ? "bg-sun" : "bg-leaf text-card"}`}>
      <Icon className="size-4" strokeWidth={sign === "crown" ? 2.6 : 4} />
    </span>
  );
}

const PART_TONE: Record<PartMark["state"], string> = { done: "border-ink bg-leaf text-card", now: "border-ink bg-tangerine", ahead: "border-ink/30 text-ink-soft" };

/** A lesson's five short sessions, one a line: any of them can be opened. */
function Parts({ course, lesson, marks }: { course: Course; lesson: Lesson; marks: PartMark[] }) {
  return (
    <ul className="mt-3 divide-y-2 divide-ink/10 border-y-2 border-ink/10">
      {marks.map(({ part, n, name, title, state }) => {
        const Icon = PART_ICONS[part];
        return (
          <li key={part}>
            <Link href={practiceHref(course.slug, lesson.slug, part)} className="-mx-2 flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-sun-soft">
              <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-lg border-2 ${PART_TONE[state]}`}>
                <Icon className="size-[1.125rem]" strokeWidth={2.4} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="sr-only">Phần {n}: </span>
                <span className="block font-bold">{name}</span>
                {title && <span className="block text-sm text-ink-soft">{title}</span>}
              </span>
              {state === "done" ? (
                <>
                  <Check className="size-5 shrink-0 text-leaf" strokeWidth={3.5} aria-hidden />
                  <span className="sr-only">, đã xong</span>
                </>
              ) : (
                <ChevronRight className="size-5 shrink-0 text-ink/40" aria-hidden />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The way past the rest of a lesson: it says what is left before it goes. */
function Leave({ question, onLeave }: { question: string; onLeave: () => void }) {
  const [asking, setAsking] = useState(false);
  const stay = useRef<HTMLButtonElement>(null);
  const ask = useRef<HTMLButtonElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (asking) stay.current?.focus({ preventScroll: true });
    else if (asked.current) ask.current?.focus({ preventScroll: true });
    asked.current = asking;
  }, [asking]);
  if (!asking) {
    return (
      <button ref={ask} type="button" onClick={() => setAsking(true)} className="inline-flex min-h-11 items-center self-center text-center font-semibold underline underline-offset-4">
        Bỏ qua phần còn lại, học bài sau
      </button>
    );
  }
  return (
    <div role="group" aria-labelledby="leave-question" className="rounded-xl border-2 border-ink bg-tangerine-soft p-3">
      <p id="leave-question" className="text-pretty font-medium leading-snug">
        {question}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button ref={stay} type="button" onClick={() => setAsking(false)} className="btn btn-ghost min-h-11 flex-1 whitespace-nowrap px-4 py-2 text-base">
          Ở lại bài này
        </button>
        <button type="button" onClick={onLeave} className="btn btn-ghost min-h-11 flex-1 whitespace-nowrap px-4 py-2 text-base">
          Sang bài sau
        </button>
      </div>
    </div>
  );
}

/** What a lesson's button opens: how far it is, its short sessions, and the ways in. */
function Panel({ id, course, state, n, part, onLeave }: { id: string; course: Course; state: ProgressState; n: PathNode; part: LessonPart | null; onLeave: () => void }) {
  const { lesson, kind, best } = n;
  const marks = partMarks(state, course, lesson, part);
  return (
    <div id={id} className="practice-pop mx-auto mt-3 w-full max-w-sm rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-[0_4px_0_0_var(--color-ink)]">
      <p className="font-display text-lg font-extrabold leading-tight">{lesson.title}</p>
      <p className="mt-0.5 text-sm text-ink-soft">
        {nodeStatus(state, course, n)} · {kind === "final" ? "khoảng" : "bài đầy đủ"} {lesson.minutes} phút
      </p>
      {marks.length > 0 && <Parts course={course} lesson={lesson} marks={marks} />}
      <div className="mt-3 grid gap-2">
        {kind === "final" ? (
          <Link href={lessonHref(course.slug, lesson.slug)} className="btn btn-primary w-full">
            {best === null ? "Làm bài kiểm tra" : "Làm lại bài kiểm tra"}
          </Link>
        ) : (
          <>
            <Link href={practiceHref(course.slug, lesson.slug, part ?? undefined)} className="btn btn-primary w-full">
              <Zap className="size-5" aria-hidden />
              {resumeText(sessionKey({ course: course.slug, lesson: lesson.slug }, part), todayKey()) ?? practiceAction(course, lesson, part)}
            </Link>
            <Link href={lessonHref(course.slug, lesson.slug)} className="btn btn-ghost w-full">
              <BookOpen className="size-5" aria-hidden />
              {kind === "review" ? "Làm bài ôn tập" : "Học bài đầy đủ"}
            </Link>
          </>
        )}
        {mayLeave(state, course, n) && <Leave question={leaveQuestion(state, course, lesson)} onLeave={onLeave} />}
      </div>
    </div>
  );
}

function NodeItem({ course, state, n, step, aside, open, onToggle, onLeave }: { course: Course; state: ProgressState; n: PathNode; step: StudyStep | null; aside: number; open: boolean; onToggle: () => void; onLeave: () => void }) {
  const { tone, sign } = nodeLook(n);
  const { lesson } = n;
  const part = n.kind === "lesson" ? nodePart(state, course, lesson, step) : null;
  // only the lesson that is next has a part that is
  const marks = partMarks(state, course, lesson, n.current ? part : null);
  const Icon = KIND[n.kind];
  const panel = `node-${lesson.slug}`;
  return (
    <li className={`w-full ${n.current ? "mt-8" : ""}`}>
      <div className="relative mx-auto flex w-40 flex-col items-center" style={{ left: `calc(${aside} * ${FAR})` }}>
        <div className={`relative grid place-items-center ${marks.length > 0 ? "size-[5.75rem]" : "size-20"}`}>
          {n.current && !open && (
            <span aria-hidden className="bubble-bob absolute -top-10 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-ink bg-card px-3 py-1 font-display text-sm font-extrabold uppercase tracking-wide text-ink shadow-[0_3px_0_0_var(--color-ink)]">
              {startText(state, course, n)}
            </span>
          )}
          {marks.length > 0 && <PartRing marks={marks} className="absolute inset-0" />}
          <button
            id={nodeId(lesson.slug)}
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={panel}
            className={`relative grid size-[4.25rem] scroll-m-28 place-items-center rounded-full border-[3px] border-ink transition-transform hover:-translate-y-0.5 active:translate-y-0.5 ${marks.length > 0 ? "" : "shadow-[0_5px_0_0_var(--color-ink)]"} ${TONE[tone]} ${n.current ? "node-ring" : ""}`}
          >
            <LessonIcon course={course.slug} lesson={lesson.slug} className="size-11" fallback={<Icon className="size-8" strokeWidth={2.4} aria-hidden />} />
            <span className="sr-only">
              {lesson.title}: {nodeStatus(state, course, n)}
            </span>
          </button>
          {sign && <Sign sign={sign} />}
        </div>
        <span aria-hidden className="mt-1.5 text-center text-sm font-semibold leading-tight">
          {lesson.title}
          {n.extra && !n.covered && <span className="mx-auto mt-1 block w-fit rounded-full border-2 border-ink/30 bg-card px-2 text-xs font-bold leading-5 text-ink-soft">Bài mới thêm</span>}
        </span>
      </div>
      {open && <Panel id={panel} course={course} state={state} n={n} part={part} onLeave={onLeave} />}
    </li>
  );
}

/**
 * The course as a winding path of lessons, chapter by chapter, each with its own picture: a crown once done in full, a
 * tick once behind the learner, a ring of five around those learned part by part, and the one that is next pulsing under
 * its "Bắt đầu". A lesson opens its short sessions and its ways in. Nothing is locked. Only today's chapter is unfolded;
 * the others open from their banner. `step`: what the learner studies next. `children`: over the chapters, the levels.
 */
export function LearnPathView({ course, state, step, children }: { course: Course; state: ProgressState; step: StudyStep; children?: ReactNode }) {
  const chapters = coursePath(course, state, step.kind === "done" ? null : step.lesson);
  const [open, setOpen] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(() => {
    const today = chapters.find((c) => c.nodes.some((n) => n.current)) ?? chapters.find((c) => !chapterCount(c).passed) ?? chapters[0];
    return new Set(today ? [today.module.id] : []);
  });
  const fold = (id: string) =>
    setUnfolded((u) => {
      const next = new Set(u);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  /** the lesson gone on to once the rest of another was left: its button is looked for when it is on the page */
  const [goTo, setGoTo] = useState<string | null>(null);
  useEffect(() => {
    if (!goTo) return;
    const button = document.getElementById(nodeId(goTo));
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [goTo]);
  const leave = (n: PathNode) => {
    const next = afterLeaving(state, course, n);
    progress.skipRest(course.slug, n.lesson.slug);
    const chapter = next && course.modules.find((m) => m.lessons.some((l) => l.slug === next.slug));
    if (chapter) setUnfolded((u) => new Set([...u, chapter.id]));
    setOpen(next?.slug ?? null);
    setGoTo(next?.slug ?? n.lesson.slug);
  };
  const starts = chapters.map((_, i) => chapters.slice(0, i).reduce((n, c) => n + c.nodes.length, 0));
  return (
    <section aria-labelledby="path-title" className="clay overflow-hidden p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="path-title" className="font-display text-2xl font-extrabold">Lộ trình {course.title}</h2>
        <Link href={`/khoa-hoc/${course.slug}`} className="-my-3 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
          Xem giáo trình
        </Link>
      </div>
      {children && <div className="mt-5">{children}</div>}
      <div className="mt-6 space-y-4">
        {chapters.map((ch, ci) => {
          const shown = unfolded.has(ch.module.id);
          const { covered, total, passed: done } = chapterCount(ch);
          const list = `chapter-${ch.module.id}`;
          return (
            <div key={ch.module.id}>
              <h3>
                <button
                  type="button"
                  onClick={() => fold(ch.module.id)}
                  aria-expanded={shown}
                  aria-controls={list}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border-[2.5px] border-ink px-4 py-3 text-left transition-[filter] hover:brightness-[0.97] ${CHAPTER_TONE[ci % CHAPTER_TONE.length]}`}
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold uppercase tracking-wide">
                      Chương {ci + 1}
                      {done && " · Đã qua"}
                    </span>
                    <span className="block font-display text-lg font-extrabold leading-tight">{ch.module.title}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="flex items-center gap-1 rounded-full border-2 border-ink/20 bg-card px-2.5 py-0.5 text-sm font-bold tabular-nums">
                      {done && <Check className="size-4 text-leaf" strokeWidth={3} aria-hidden />}
                      {covered}/{total}
                      <span className="sr-only"> bài đã qua</span>
                    </span>
                    <ChevronDown className={`size-5 transition-transform duration-200 ${shown ? "rotate-180" : ""}`} aria-hidden />
                  </span>
                </button>
              </h3>
              {shown && (
                <ol id={list} className="mt-5 flex flex-col items-center gap-5 pb-2">
                  {ch.nodes.map((n, i) => (
                    <NodeItem
                      key={n.lesson.slug}
                      course={course}
                      state={state}
                      n={n}
                      step={step}
                      aside={WIND[(starts[ci] + i) % WIND.length]}
                      open={open === n.lesson.slug}
                      onToggle={() => setOpen((o) => (o === n.lesson.slug ? null : n.lesson.slug))}
                      onLeave={() => leave(n)}
                    />
                  ))}
                </ol>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
