"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, BookOpenText, Check, Headphones, MessagesSquare, PenLine, SquarePen, type LucideIcon } from "lucide-react";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { Pill } from "@/components/ui/pill";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { SHELF } from "@/content/stories/shelf";
import type { Level } from "@/content/types";
import { useProgress } from "@/lib/progress";
import type { ProgressState } from "@/lib/progress-core";
import { isRead, readText, sizeText, storiesRead, storyHref, type SetCard, type ShelfCard, type StoryCard } from "@/lib/stories";

const VOICES: Record<StoryCard["voice"], string> = { voa: "người Mỹ đọc", original: "nguyên tác, người thật đọc", own: "giọng máy" };
const SKILLS: Record<SetCard["skill"], { name: string; icon: LucideIcon }> = {
  listen: { name: "Nghe", icon: Headphones },
  read: { name: "Đọc", icon: BookOpenText },
  language: { name: "Từ và ngữ pháp", icon: PenLine },
  speak: { name: "Nói", icon: MessagesSquare },
  write: { name: "Viết", icon: SquarePen },
};

function Row({ card: s, done }: { card: ShelfCard; done: boolean }) {
  const Icon = "skill" in s ? SKILLS[s.skill].icon : BookOpen;
  return (
    <Link href={storyHref(s.slug)} className="group flex items-start gap-3 px-3 py-3.5 hover:bg-sun-soft sm:gap-4 sm:px-5">
      <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink ${done ? "bg-card" : LEVEL_TONE[s.level].strong}`}>
        {done ? <Check className="size-6" strokeWidth={3} /> : <Icon className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{s.vi}</span>
        {"title" in s && (
          <span className="block text-ink-soft">
            <span lang="en">{s.title}</span>
            {s.by && `, ${s.by}`}
          </span>
        )}
        {done && <span className="sr-only">Đã xong</span>}
        <span className="mt-0.5 block">{s.lead}</span>
        <span className="mt-0.5 block text-sm font-semibold text-ink-soft">{"title" in s ? `${sizeText(s)}, ${VOICES[s.voice]}` : `${SKILLS[s.skill].name}, khoảng ${s.minutes} phút`}</span>
      </span>
    </Link>
  );
}

const doneText = (state: ProgressState, sets: boolean): string => {
  if (!sets) return readText(storiesRead(state));
  const n = EXAM_SETS.filter((s) => isRead(state, s.slug)).length;
  return n > 0 ? `Bạn đã làm ${n}/${EXAM_SETS.length} bộ.` : "";
};

/** Every story, or every set of exam practice, a level at a time. What is not shown stays in the page, hidden: search engines read it. */
export function ShelfList({ of }: { of: "stories" | "sets" }) {
  const { state, ready } = useProgress();
  const [picked, setPicked] = useState<Level | null>(null);
  const shelf: readonly ShelfCard[] = of === "sets" ? EXAM_SETS : SHELF;
  const levels = [...new Set(shelf.map((s) => s.level))];
  /** the level the learner is at: of the first one not done, once one is done; else the one they started from */
  const theirs = shelf.some((s) => isRead(state, s.slug)) ? (shelf.find((s) => !isRead(state, s.slug)) ?? shelf.at(-1))?.level : state.placement?.startLevel;
  const shown = picked ?? (ready && theirs && levels.includes(theirs) ? theirs : levels[0]);
  const text = ready ? doneText(state, of === "sets") : "";
  return (
    <div className="mt-6 sm:mt-8">
      {text && <p className="mb-4 text-lg font-semibold">{text}</p>}
      <div role="group" aria-label="Chọn cấp" className="flex flex-wrap gap-2">
        {levels.map((l) => (
          <Pill key={l} on={l === shown} onClick={() => setPicked(l)}>
            {l}
          </Pill>
        ))}
      </div>
      {levels.map((l) => (
        <section key={l} aria-label={`Cấp ${l}`} hidden={l !== shown} className="mt-5">
          <ol className="clay divide-y-2 divide-ink/15 overflow-hidden">
            {shelf.filter((s) => s.level === l).map((s) => (
              <li key={s.slug}>
                <Row card={s} done={ready && isRead(state, s.slug)} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
