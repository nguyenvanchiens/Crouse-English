"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BookOpen, Check, ChevronDown, Crown, Dumbbell, Star, Trophy, Zap, type LucideIcon } from "lucide-react";
import { FINAL_PASS } from "@/content/review";
import type { Course, Lesson } from "@/content/types";
import { coursePath, lessonHref, practiceHref, type PathNode } from "@/lib/learn-path";
import type { ProgressState } from "@/lib/progress-core";
import { lessonStatus } from "@/lib/step-text";

/** How far each node sits from the middle, in turn, as a share of the farthest: the path winds down the page. */
const WIND = [0, 0.63, 1, 0.63, 0, -0.63, -1, -0.63];
/** The farthest: on a narrow phone, no more than leaves a title of 10rem inside the card. */
const FAR = "min(76px, 50% - 5rem + 14px)";
const CHAPTER_TONE = ["bg-sun", "bg-leaf-soft", "bg-grape-soft", "bg-sky-deep", "bg-tangerine-soft", "bg-sun-soft"];

function look(course: Course, state: ProgressState, n: PathNode): { tone: string; Icon: LucideIcon; status: string } {
  if (n.kind === "final") {
    return {
      tone: n.covered ? "bg-sun" : n.current ? "bg-tangerine" : "bg-grape-soft",
      Icon: Trophy,
      status: n.best === null ? "Chưa làm" : n.covered ? `Đạt ${n.best}%` : `${n.best}%, cần ${FINAL_PASS}%`,
    };
  }
  const Kind = n.kind === "review" ? Dumbbell : null;
  const status = lessonStatus(state, course, n.lesson);
  // a weak chapter, already behind the learner, to go over before the test is taken again
  if (n.current && n.covered) return { tone: "bg-tangerine", Icon: Kind ?? Star, status: "Ôn rồi làm lại bài kiểm tra" };
  if (n.done) return { tone: "bg-sun", Icon: Kind ?? Crown, status };
  if (n.covered) return { tone: "bg-leaf text-card", Icon: Kind ?? Check, status };
  if (n.current) return { tone: "bg-tangerine", Icon: Kind ?? Star, status: n.practice > 0 ? status : "Bài hôm nay" };
  if (n.practice > 0) return { tone: "bg-leaf-soft", Icon: Kind ?? Zap, status };
  return { tone: "bg-card text-ink-soft", Icon: Kind ?? BookOpen, status };
}

function NodeItem({ course, state, n, aside, open, onToggle }: { course: Course; state: ProgressState; n: PathNode; aside: number; open: boolean; onToggle: () => void }) {
  const { tone, Icon, status } = look(course, state, n);
  const panel = `node-${n.lesson.slug}`;
  return (
    <li className={`w-full ${n.current ? "mt-8" : ""}`}>
      <div className="relative mx-auto flex w-40 flex-col items-center" style={{ left: `calc(${aside} * ${FAR})` }}>
        <div className="relative">
          {n.current && !open && (
            <span aria-hidden className="bubble-bob absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-ink bg-card px-3 py-1 font-display text-sm font-extrabold uppercase tracking-wide text-ink shadow-[0_3px_0_0_var(--color-ink)]">
              Bắt đầu
            </span>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={panel}
            className={`grid size-[4.5rem] place-items-center rounded-full border-[3px] border-ink shadow-[0_6px_0_0_var(--color-ink)] transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_0_var(--color-ink)] ${tone} ${n.current ? "node-ring" : ""}`}
          >
            <Icon className="size-8" strokeWidth={2.4} aria-hidden />
            <span className="sr-only">
              {n.lesson.title}: {status}
            </span>
          </button>
        </div>
        <span aria-hidden className="mt-2 text-center text-sm font-semibold leading-tight">{n.lesson.title}</span>
      </div>
      {open && (
        <div id={panel} className="practice-pop mx-auto mt-3 w-full max-w-sm rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-[0_4px_0_0_var(--color-ink)]">
          <p className="font-display text-lg font-extrabold leading-tight">{n.lesson.title}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {status} · {n.kind === "final" ? "khoảng" : "bài đầy đủ"} {n.lesson.minutes} phút
          </p>
          <div className="mt-3 grid gap-2">
            {n.kind === "final" ? (
              <Link href={lessonHref(course.slug, n.lesson.slug)} className="btn btn-primary w-full">
                {n.best === null ? "Làm bài kiểm tra" : "Làm lại bài kiểm tra"}
              </Link>
            ) : (
              <>
                <Link href={practiceHref(course.slug, n.lesson.slug)} className="btn btn-primary w-full">
                  <Zap className="size-5" aria-hidden />
                  Luyện nhanh · 3 phút
                </Link>
                <Link href={lessonHref(course.slug, n.lesson.slug)} className="btn btn-ghost w-full">
                  <BookOpen className="size-5" aria-hidden />
                  {n.kind === "review" ? "Làm bài ôn tập" : "Học bài đầy đủ"}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/**
 * The course as a winding path of lessons, chapter by chapter: crowned once finished in full, green once
 * practised enough, today's lesson pulsing with its "Bắt đầu". A node opens its two ways in: the quick
 * practice and the full lesson. Nothing is locked. Only today's chapter is unfolded; the others open from
 * their banner. `children`: over the chapters, the levels.
 */
export function LearnPathView({ course, state, current, children }: { course: Course; state: ProgressState; current: Lesson | null; children?: ReactNode }) {
  const chapters = coursePath(course, state, current);
  const [open, setOpen] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(() => {
    const today = chapters.find((c) => c.nodes.some((n) => n.current)) ?? chapters.find((c) => c.covered < c.nodes.length) ?? chapters[0];
    return new Set(today ? [today.module.id] : []);
  });
  const fold = (id: string) =>
    setUnfolded((u) => {
      const next = new Set(u);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const starts = chapters.map((_, i) => chapters.slice(0, i).reduce((n, c) => n + c.nodes.length, 0));
  return (
    <section aria-labelledby="path-title" className="clay overflow-hidden p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="path-title" className="font-display text-2xl font-extrabold">Lộ trình {course.title}</h2>
        <Link href={`/khoa-hoc/${course.slug}`} className="text-sm font-semibold underline underline-offset-4">
          Xem giáo trình
        </Link>
      </div>
      {children && <div className="mt-5">{children}</div>}
      <div className="mt-6 space-y-4">
        {chapters.map((ch, ci) => {
          const shown = unfolded.has(ch.module.id);
          const done = ch.covered === ch.nodes.length;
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
                      {ch.covered}/{ch.nodes.length}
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
                      aside={WIND[(starts[ci] + i) % WIND.length]}
                      open={open === n.lesson.slug}
                      onToggle={() => setOpen((o) => (o === n.lesson.slug ? null : n.lesson.slug))}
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
