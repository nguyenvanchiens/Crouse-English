"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import type { Course } from "@/content/types";
import { dailyOf, type ProgressState } from "@/lib/progress-core";
import { PACES, percentOf, roadOf, todayText, USUAL, whenText, type Pace } from "@/lib/road";
import { LevelStrip } from "./level-strip";

const KEY = "ce:pace:v1";

/** The pace picked before; this card is only ever built in the browser. */
function savedPace(): Pace {
  try {
    const kept = Number(window.localStorage.getItem(KEY));
    return PACES.find((p) => p.sessions === kept)?.sessions ?? USUAL;
  } catch {
    return USUAL;
  }
}

/** Where the learner is between A1 and C1, whether today's share is done, and when they would arrive at the pace they pick. */
export function RoadCard({ courses, state, today }: { courses: Course[]; state: ProgressState; today: string }) {
  const [pace, setPace] = useState(savedPace);
  const road = roadOf(courses, state, pace);
  const done = dailyOf(state, today).sessions;
  const percent = road ? percentOf(road.share) : 100;
  const pick = (p: Pace) => {
    setPace(p);
    try {
      window.localStorage.setItem(KEY, String(p));
    } catch {
      // no storage: it is asked again next time
    }
  };
  return (
    <section aria-labelledby="road-title" className="clay p-5 sm:p-7">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="road-title" className="scroll-mt-24 font-display text-2xl font-extrabold">Đường tới C1</h2>
        {road && <p className="shrink-0 font-semibold text-ink-soft">Cấp {road.place}/{road.levels}</p>}
      </div>
      <div className="mt-4">
        <LevelStrip courses={courses} state={state}>
          {road && (
            <div className="mt-4 flex items-center gap-3">
              <span role="progressbar" aria-label={`Đã học được bao nhiêu của ${road.at.level}`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-card">
                <span className="block h-full bg-leaf" style={{ width: `${percent}%` }} />
              </span>
              <strong className="shrink-0 font-display text-lg font-extrabold tabular-nums">{road.at.level}: {percent}%</strong>
            </div>
          )}
        </LevelStrip>
      </div>

      {road && (
        <>
          <div className="mt-5 border-t-2 border-ink/15 pt-4">
            <div className="flex items-center gap-2" aria-hidden>
              <span className="mr-1 font-display text-lg font-extrabold">Hôm nay</span>
              {Array.from({ length: pace }, (_, i) => (
                <span key={i} className={`grid size-7 place-items-center rounded-full border-2 border-ink ${i < done ? "bg-leaf" : "bg-card"}`}>
                  {i < done && <Check className="size-4" strokeWidth={4} />}
                </span>
              ))}
            </div>
            <p className="mt-2">{todayText(done, pace)}</p>
          </div>

          <div className="mt-5 border-t-2 border-ink/15 pt-4">
            <p id="pace-title" className="font-display text-lg font-extrabold leading-tight">Mỗi ngày bạn học bao lâu?</p>
            <div role="group" aria-labelledby="pace-title" className="mt-3 grid grid-cols-3 gap-2">
              {PACES.map((p) => (
                <button
                  key={p.sessions}
                  type="button"
                  aria-pressed={p.sessions === pace}
                  onClick={() => pick(p.sessions)}
                  className={`min-h-14 rounded-2xl border-2 border-ink px-1 py-1.5 leading-tight ${p.sessions === pace ? "bg-sun font-bold" : "bg-card hover:bg-sky"}`}
                >
                  <span className="block text-[0.9375rem]">{p.minutes}</span>
                  <span className="block text-sm">{p.sessions} lượt</span>
                </button>
              ))}
            </div>
            <dl aria-live="polite" className="mt-4 grid gap-1.5">
              {road.next && (
                <div className="flex flex-wrap justify-between gap-x-3">
                  <dt>Xong {road.at.level}, lên {road.next}</dt>
                  <dd className="font-bold">{whenText(today, road.levelDays)}</dd>
                </div>
              )}
              <div className="flex flex-wrap justify-between gap-x-3">
                <dt>Tới bài thi C1 trên trang</dt>
                <dd className="font-bold">{whenText(today, road.allDays)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-pretty text-sm text-ink-soft">
              Đây là ước tính. Muốn vững C1 thật, bạn cần nghe, đọc và nói thêm ngoài trang.{" "}
              <Link href="/bat-dau#beside" className="font-semibold text-ink underline underline-offset-4">Xem nên học thêm gì</Link>. Trang chưa dạy C2.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
