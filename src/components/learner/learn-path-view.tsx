"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Check, ChevronDown, Crown, Dumbbell, Star, Trophy, Zap, type LucideIcon } from "lucide-react";
import type { Course, Lesson } from "@/content/types";
import { coursePath, lessonHref, practiceHref, PRACTICE_COVERS, type PathNode } from "@/lib/learn-path";
import type { ProgressState } from "@/lib/progress-core";

/** How far each node sits from the middle, in turn: the path winds down the page. */
const OFFSETS = [0, 48, 76, 48, 0, -48, -76, -48];
const CHAPTER_TONE = ["bg-sun", "bg-leaf-soft", "bg-grape-soft", "bg-sky-deep", "bg-tangerine-soft", "bg-sun-soft"];

function look(n: PathNode): { tone: string; Icon: LucideIcon; status: string } {
  if (n.kind === "final") return { tone: n.done ? "bg-sun" : "bg-grape-soft", Icon: Trophy, status: n.done ? "Đã làm bài kiểm tra" : "Bài kiểm tra cuối khóa" };
  const Kind = n.kind === "review" ? Dumbbell : null;
  if (n.done) return { tone: "bg-sun", Icon: Kind ?? Crown, status: "Đã học xong cả bài" };
  if (n.covered) return { tone: "bg-leaf text-card", Icon: Kind ?? Check, status: `Đã luyện ${n.practice} lượt` };
  if (n.current) return { tone: "bg-tangerine", Icon: Kind ?? Star, status: n.practice > 0 ? `Đang luyện: ${n.practice}/${PRACTICE_COVERS} lượt` : "Bài hôm nay" };
  if (n.practice > 0) return { tone: "bg-leaf-soft", Icon: Kind ?? Zap, status: `Đã luyện ${n.practice} lượt` };
  return { tone: "bg-card text-ink-soft", Icon: Kind ?? BookOpen, status: "Chưa học" };
}

function NodeItem({ course, n, offset, open, onToggle }: { course: Course; n: PathNode; offset: number; open: boolean; onToggle: () => void }) {
  const { tone, Icon, status } = look(n);
  const panel = `node-${n.lesson.slug}`;
  return (
    <li className={`w-full ${n.current ? "mt-8" : ""}`}>
      <div className="flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}>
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
        <span aria-hidden className="mt-2 max-w-[10rem] text-center text-sm font-semibold leading-tight">{n.lesson.title}</span>
      </div>
      {open && (
        <div id={panel} className="practice-pop mx-auto mt-3 w-full max-w-sm rounded-2xl border-[2.5px] border-ink bg-card p-4 shadow-[0_4px_0_0_var(--color-ink)]">
          <p className="font-display text-lg font-extrabold leading-tight">{n.lesson.title}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {status} · bài đầy đủ {n.lesson.minutes} phút
          </p>
          <div className="mt-3 grid gap-2">
            {n.kind === "final" ? (
              <Link href={lessonHref(course.slug, n.lesson.slug)} className="btn btn-primary w-full">
                Làm bài kiểm tra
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
 * their banner.
 */
export function LearnPathView({ course, state, current }: { course: Course; state: ProgressState; current: Lesson | null }) {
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
                      {done && " · Đã xong"}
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
                      n={n}
                      offset={OFFSETS[(starts[ci] + i) % OFFSETS.length]}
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
