"use client";

import { Plus } from "lucide-react";
import { AddWordButton, useInReview } from "@/components/add-word-button";
import { progress } from "@/lib/progress";

/** Words worth keeping, each one tap away from the learner's own review. */
export function KeepWords({ title, words }: { title: string; words: { en: string; vi: string; ex: string }[] }) {
  const inReview = useInReview();
  const cards = words.map((w) => ({ word: w.en, meaning: w.vi, example: w.ex.length <= 160 ? w.ex : undefined }));
  const left = cards.filter((c) => !inReview(c));
  return (
    <section aria-labelledby="keep-title" className="clay mt-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="keep-title" className="font-display text-xl font-extrabold">{title}</h2>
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
