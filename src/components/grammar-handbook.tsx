"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LessonIcon } from "@/components/ui/lesson-icon";
import { SearchField } from "@/components/ui/search-field";
import { filterGrammar, type GrammarEntry } from "@/lib/grammar";
import { handbookGroups, ownGroup } from "@/lib/handbook";
import { useProgress } from "@/lib/progress";

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex min-h-11 min-w-12 items-center justify-center rounded-full border-[2.5px] border-ink px-4 font-semibold transition-colors ${on ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
    >
      {children}
    </button>
  );
}

function Card({ entry: e }: { entry: GrammarEntry }) {
  return (
    <Link href={`/ngu-phap/${e.courseSlug}/${e.lessonSlug}`} className="flex h-full items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-card py-3 pl-3 pr-4 hover:bg-sun-soft sm:gap-4 sm:pl-4">
      <LessonIcon course={e.courseSlug} lesson={e.lessonSlug} className="size-12 shrink-0 sm:size-14" />
      <span className="min-w-0">
        <span className="block font-display text-lg font-bold leading-snug">{e.lectureTitle}</span>
        <span className="mt-0.5 block text-sm text-ink-soft">
          Bài “{e.lessonTitle}”, {e.chapterTitle}
        </span>
      </span>
    </Link>
  );
}

/**
 * Every lecture of the courses, those of the learner's level first in sight. A search goes through all of them. What is not
 * shown stays in the page, hidden: search engines read it. Which level is the learner's stands in the saved progress: until
 * it is read, one who has started sees an empty place, not another level's cards.
 */
export function GrammarHandbook({ entries }: { entries: GrammarEntry[] }) {
  const { state, ready } = useProgress();
  const groups = useMemo(() => handbookGroups(entries), [entries]);
  const own = useMemo(() => ownGroup(groups, state)?.slug, [groups, state]);
  /** a course's slug, or "all" */
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const shownGroup = searching ? "all" : (picked ?? own ?? "all");
  const found = useMemo(() => new Set(filterGrammar(entries, query)), [entries, query]);
  const isShown = (e: GrammarEntry) => found.has(e) && (shownGroup === "all" || e.courseSlug === shownGroup);
  const count = entries.filter(isShown).length;
  const pick = (group: string) => {
    if (group === shownGroup) return;
    setQuery("");
    setPicked(group);
  };

  return (
    <div className="mt-6 sm:mt-8">
      <SearchField label="Tìm điểm ngữ pháp" hint="Ví dụ: bị động, mạo từ" value={query} onChange={setQuery} />
      <div className={ready ? "" : "learner:invisible"}>
        <div role="group" aria-label="Chọn phần" className="mt-5 flex flex-wrap gap-2">
          <Pill on={shownGroup === "all"} onClick={() => pick("all")}>
            Tất cả
          </Pill>
          {groups.map((g) => (
            <Pill key={g.slug} on={shownGroup === g.slug} onClick={() => pick(g.slug)}>
              {g.name}
            </Pill>
          ))}
        </div>
        <p role="status" className="mt-4 text-ink-soft">
          {!searching ? `${count} bài giảng` : count > 0 ? `Thấy ${count} bài giảng trong tất cả các phần.` : "Không có bài giảng nào khớp. Thử một từ khóa ngắn hơn."}
        </p>
        <div className="mt-4 space-y-12 sm:mt-6">
          {groups.map((g) => (
            <section key={g.slug} aria-labelledby={`g-${g.slug}`} hidden={!g.entries.some(isShown)}>
              <h2 id={`g-${g.slug}`} className="text-balance font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                {g.title}
              </h2>
              <ol className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2">
                {g.entries.map((e) => (
                  <li key={e.lessonSlug} hidden={!isShown(e)}>
                    <Card entry={e} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
