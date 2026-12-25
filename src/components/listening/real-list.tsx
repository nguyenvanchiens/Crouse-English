"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Play } from "lucide-react";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { Pill } from "@/components/ui/pill";
import { handbookGroups, ownGroup } from "@/lib/handbook";
import { useProgress } from "@/lib/progress";
import { heardHere, howLong, realHref, type RealEntry } from "@/lib/real-list";
import { takenFrom } from "@/lib/scene-credit";

/** The first few who speak; "và 2 người nữa" for the others. */
const names = (who: string[]): string => (who.length > 3 ? `${who.slice(0, 2).join(", ")} và ${who.length - 2} người nữa` : who.join(", "));

function Row({ entry: e, heard }: { entry: RealEntry; heard: boolean }) {
  return (
    <Link href={realHref(e)} className="group flex min-h-16 items-center gap-3 px-3 py-2.5 hover:bg-sun-soft sm:gap-4 sm:px-5">
      <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink ${heard ? "bg-card" : LEVEL_TONE[e.level].strong}`}>
        {heard ? <Check className="size-6" strokeWidth={3} /> : <Play className="ml-0.5 size-5 fill-ink" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{e.title}</span>
        <span className="block text-sm text-ink-soft">
          {names(e.who)}
          {heard && <span className="sr-only">. Đã nghe</span>}
        </span>
      </span>
      <span className="shrink-0 whitespace-nowrap text-sm font-semibold text-ink-soft">{howLong(e.seconds)}</span>
    </Link>
  );
}

/**
 * Every passage of real people, a level at a time, the learner's first. What is not shown stays in the page, hidden:
 * search engines read it. Until the saved progress is read, one who has started sees an empty place (see the handbook).
 */
export function RealList({ entries }: { entries: RealEntry[] }) {
  const { state, ready } = useProgress();
  const groups = useMemo(() => handbookGroups(entries), [entries]);
  const own = useMemo(() => ownGroup(groups, state)?.slug, [groups, state]);
  const [picked, setPicked] = useState<string | null>(null);
  const shown = picked ?? own ?? groups[0].slug;
  return (
    <div className={`mt-6 sm:mt-8 ${ready ? "" : "learner:invisible"}`}>
      <div role="group" aria-label="Chọn cấp" className="flex flex-wrap gap-2">
        {groups.map((g) => (
          <Pill key={g.slug} on={g.slug === shown} onClick={() => setPicked(g.slug)}>
            {g.name}
          </Pill>
        ))}
      </div>
      {groups.map((g) => {
        const heard = g.entries.filter((e) => ready && heardHere(state, e)).length;
        return (
          <section key={g.slug} aria-labelledby={`g-${g.slug}`} hidden={g.slug !== shown} className="mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id={`g-${g.slug}`} className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                {g.entries.length} đoạn cấp {g.name}
              </h2>
              {heard > 0 && <p className="font-semibold">Đã nghe {heard} đoạn</p>}
            </div>
            <p className="mt-1 text-ink-soft">{takenFrom(g.entries[0])}</p>
            <ol className="clay mt-4 divide-y-2 divide-ink/15 overflow-hidden">
              {g.entries.map((e) => (
                <li key={e.lessonSlug}>
                  <Row entry={e} heard={ready && heardHere(state, e)} />
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
