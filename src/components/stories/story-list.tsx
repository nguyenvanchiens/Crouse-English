"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Check } from "lucide-react";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { Pill } from "@/components/ui/pill";
import { SHELF } from "@/content/stories/shelf";
import type { Level } from "@/content/types";
import { useProgress } from "@/lib/progress";
import type { ProgressState } from "@/lib/progress-core";
import { isRead, readText, sizeText, storiesRead, storyHref, type StoryCard } from "@/lib/stories";

const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];
const VOICES: Record<StoryCard["voice"], string> = { voa: "người Mỹ đọc", original: "nguyên tác, người thật đọc", own: "giọng máy" };

/** The level the learner reads at: of the first story they have not read, once they have read one; else A1. */
const levelOf = (state: ProgressState): Level => (storiesRead(state).stories ? (SHELF.find((s) => !isRead(state, s.slug))?.level ?? "C1") : (state.placement?.startLevel ?? "A1"));

function Row({ story: s, read }: { story: StoryCard; read: boolean }) {
  return (
    <Link href={storyHref(s.slug)} className="group flex items-start gap-3 px-3 py-3.5 hover:bg-sun-soft sm:gap-4 sm:px-5">
      <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink ${read ? "bg-card" : LEVEL_TONE[s.level].strong}`}>
        {read ? <Check className="size-6" strokeWidth={3} /> : <BookOpen className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{s.vi}</span>
        <span className="block text-ink-soft">
          <span lang="en">{s.title}</span>
          {s.by && `, ${s.by}`}
          {read && <span className="sr-only">. Đã đọc</span>}
        </span>
        <span className="mt-0.5 block">{s.lead}</span>
        <span className="mt-0.5 block text-sm font-semibold text-ink-soft">
          {sizeText(s)}, {VOICES[s.voice]}
        </span>
      </span>
    </Link>
  );
}

/** Every story, a level at a time. What is not shown stays in the page, hidden: search engines read it. */
export function StoryList() {
  const { state, ready } = useProgress();
  const [picked, setPicked] = useState<Level | null>(null);
  const shown = picked ?? (ready ? levelOf(state) : "A1");
  return (
    <div className="mt-6 sm:mt-8">
      {ready && storiesRead(state).stories > 0 && <p className="mb-4 text-lg font-semibold">{readText(storiesRead(state))}</p>}
      <div role="group" aria-label="Chọn cấp" className="flex flex-wrap gap-2">
        {LEVELS.map((l) => (
          <Pill key={l} on={l === shown} onClick={() => setPicked(l)}>
            {l}
          </Pill>
        ))}
      </div>
      {LEVELS.map((l) => (
        <section key={l} aria-label={`Truyện cấp ${l}`} hidden={l !== shown} className="mt-5">
          <ol className="clay divide-y-2 divide-ink/15 overflow-hidden">
            {SHELF.filter((s) => s.level === l).map((s) => (
              <li key={s.slug}>
                <Row story={s} read={ready && isRead(state, s.slug)} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
