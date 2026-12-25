"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BookOpen, Check, Flame, Star, Target, Trophy, Zap } from "lucide-react";
import type { Quest } from "@/lib/quests";

const QUEST_ICON: Record<string, ReactNode> = {
  goal: <Target className="size-6 text-tangerine-deep" aria-hidden />,
  session: <Zap className="size-6 text-tangerine-deep" aria-hidden />,
  correct: <Check className="size-6 text-leaf" strokeWidth={3} aria-hidden />,
  perfect: <Trophy className="size-6 text-sun drop-shadow-[0_1px_0_var(--color-ink)]" aria-hidden />,
  combo: <Flame className="size-6 text-tangerine-deep" aria-hidden />,
  words: <BookOpen className="size-6 text-grape" aria-hidden />,
};

/** One quest, its bar filling from where it was before the session. */
export function QuestRow({ q, from }: { q: Quest; from?: number }) {
  const start = Math.min(from ?? q.progress, q.progress);
  const [p, setP] = useState(start);
  useEffect(() => {
    const id = requestAnimationFrame(() => setP(q.progress));
    return () => cancelAnimationFrame(id);
  }, [q.progress]);
  const done = q.progress >= q.target;
  const fresh = done && start < q.target;
  return (
    <li className="flex items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-card p-3 text-left">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ink/15 bg-sky">{QUEST_ICON[q.id] ?? <Star className="size-6" aria-hidden />}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-balance font-semibold leading-snug">{q.title}</span>
        <span className="mt-1.5 flex items-center gap-2">
          <span
            className="relative h-3.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-sky"
            role="progressbar"
            aria-label={q.title}
            aria-valuemin={0}
            aria-valuemax={q.target}
            aria-valuenow={q.progress}
          >
            <span className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-out ${done ? "bg-leaf" : "bg-sun"}`} style={{ width: `${(p / q.target) * 100}%` }} />
          </span>
          <span className="w-12 shrink-0 text-right text-sm font-bold tabular-nums">
            {Math.min(q.progress, q.target)}/{q.target}
          </span>
        </span>
      </span>
      {done ? (
        <span className={`shrink-0 rounded-full border-2 border-ink bg-leaf px-2 py-0.5 text-sm font-extrabold ${fresh ? "practice-pop [animation-delay:900ms]" : ""}`}>+{q.reward}</span>
      ) : (
        <span className="shrink-0 rounded-full border-2 border-ink/20 px-2 py-0.5 text-sm font-bold text-ink-soft">+{q.reward}</span>
      )}
    </li>
  );
}
