"use client";

import { Check } from "lucide-react";
import type { FarmState } from "@/lib/farm";
import { SKILLS, dayStats, milestones, rightsOn } from "@/lib/farm-log";
import { DAILY_GOALS, displayStreak, lastDays, studySeconds, type ProgressState } from "@/lib/progress-core";
import { progress } from "@/lib/progress";

const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const weekday = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return WEEKDAY[new Date(y, m - 1, d).getDay()];
};
export const goalLabel = (g: number) => (g >= 60 ? `${g / 60} giờ` : `${g} phút`);

/**
 * The learner's day in numbers, quietly: the streak of days studied, today's answers and words, the minutes
 * against the daily goal, the four skills, the week, and the milestones to claim. Nothing here nags: a day
 * missed just starts the count again.
 */
export function StatsPanel({ farm, state, today, onClaim }: { farm: FarmState; state: ProgressState; today: string; onClaim: (id: string) => void }) {
  const s = dayStats(farm, today);
  const streak = displayStreak(state.streak, today, state.rewards.freezes);
  const minutes = Math.floor(studySeconds(state, today) / 60);
  const goal = state.dailyGoal;
  const week = lastDays(today, 7);
  const rights = rightsOn(farm, week);
  const top = Math.max(10, ...rights);
  const list = milestones(farm);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-2 text-center">
        {(
          [
            [`🔥 ${streak}`, "Streak", streak === 1 ? "ngày học" : "ngày liên tiếp"],
            [s.pct === null ? "–" : `${s.pct}%`, "Accuracy", `đúng ${s.right}/${s.tries}`],
            [`${s.words}`, "Words", "từ hôm nay"],
          ] as const
        ).map(([n, en, vi]) => (
          <div key={en} className="rounded-2xl border-2 border-ink bg-card px-1 py-2">
            <dd className="font-display text-2xl font-extrabold tabular-nums">{n}</dd>
            <dt className="text-xs font-semibold leading-tight text-ink-soft">
              <span lang="en" className="block font-bold text-ink">{en}</span>
              {vi}
            </dt>
          </div>
        ))}
      </dl>
      <p className="text-xs text-ink-soft">
        Mỗi ngày có 1 câu tiếng Anh đúng (ở đâu cũng được) là giữ chuỗi.
        {state.rewards.freezes > 0 && ` Có ${state.rewards.freezes} 🧊 thẻ giữ chuỗi cho ngày bận.`}
        {streak === 0 && state.bestStreak > 1 && ` Kỷ lục của bạn: ${state.bestStreak} ngày.`}
      </p>

      <section aria-labelledby="stats-time" className="rounded-2xl border-2 border-ink bg-sun-soft p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="stats-time" className="font-bold">
            <span lang="en">Study time</span> <span className="text-sm font-semibold text-ink-soft">· Học hôm nay</span>
          </h3>
          <label className="flex items-center gap-1.5 text-sm font-semibold">
            Mục tiêu
            <select
              value={goal}
              onChange={(e) => progress.setDailyGoal(Number(e.target.value))}
              className="min-h-9 rounded-full border-2 border-ink bg-card px-2 font-bold"
            >
              {DAILY_GOALS.map((g) => (
                <option key={g} value={g}>
                  {goalLabel(g)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
          {minutes}
          <span className="text-base text-ink-soft"> / {goal} phút</span>
        </p>
        <span className="mt-1 block h-3 overflow-hidden rounded-full border-2 border-ink bg-card" role="progressbar" aria-label="Phút học hôm nay" aria-valuenow={minutes} aria-valuemin={0} aria-valuemax={goal}>
          <span className={`block h-full transition-[width] duration-500 ${minutes >= goal ? "bg-leaf" : "bg-tangerine"}`} style={{ width: `${Math.min(100, (minutes / goal) * 100)}%` }} />
        </span>
        <p className="mt-1.5 text-xs text-ink-soft">Tính bài học, ôn từ và lúc làm phần tiếng Anh trong game (trồng trọt thì không tính).</p>
      </section>

      <section aria-labelledby="stats-skills">
        <h3 id="stats-skills" className="font-bold">
          <span lang="en">Today&apos;s skills</span> <span className="text-sm font-semibold text-ink-soft">· Kỹ năng hôm nay</span>
        </h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {SKILLS.map((k) => {
            const [r, t] = s.tally[k.id];
            return (
              <li key={k.id} className="flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-2.5 py-2">
                <span className="text-xl" aria-hidden>{k.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-tight">
                    <span lang="en">{k.en}</span> <span className="font-semibold text-ink-soft">· {k.vi}</span>
                  </span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full border border-ink bg-card" aria-hidden>
                    <span className="block h-full bg-leaf" style={{ width: `${t ? (r / t) * 100 : 0}%` }} />
                  </span>
                </span>
                <span className="text-sm font-bold tabular-nums">
                  {r}/{t}
                  <span className="sr-only"> câu đúng</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="stats-weeds" className="rounded-2xl border-2 border-ink bg-card p-3">
        <h3 id="stats-weeds" className="font-bold">
          🌿 <span lang="en">Word weeds</span> <span className="text-sm font-semibold text-ink-soft">· Cỏ từ vựng</span>
        </h3>
        <p className="mt-1 text-sm">
          <strong className="tabular-nums">{Object.keys(farm.weeds.cards).length}</strong> từ đang chờ ôn ·{" "}
          <strong className="tabular-nums">{farm.weeds.pulled}</strong> lần nhổ · <strong className="tabular-nums">{farm.weeds.known}</strong> từ đã thuộc hẳn
        </p>
        <p className="mt-0.5 text-xs text-ink-soft">Từ trả lời sai sẽ mọc lại thành cỏ sau vài giờ, rồi thưa dần: 1, 3, 7, 16 ngày.</p>
      </section>

      <section aria-labelledby="stats-week">
        <h3 id="stats-week" className="font-bold">
          <span lang="en">This week</span> <span className="text-sm font-semibold text-ink-soft">· Câu đúng 7 ngày qua</span>
        </h3>
        <ol className="mt-2 grid h-28 grid-cols-7 items-end gap-1.5" aria-label="Số câu tiếng Anh đúng mỗi ngày">
          {week.map((d, i) => {
            const v = rights[i];
            return (
              <li key={d} className="flex h-full flex-col items-center justify-end gap-0.5">
                <span className="text-xs font-semibold tabular-nums text-ink-soft" aria-hidden>{v > 0 ? v : ""}</span>
                <span className={`w-full max-w-9 rounded-t-md border-2 border-b-0 border-ink ${v > 0 ? "bg-leaf" : "bg-sky-deep"}`} style={{ height: `${Math.max(6, (v / top) * 100)}%` }} aria-hidden />
                <span className={`text-xs font-semibold ${d === today ? "text-ink" : "text-ink-soft"}`} aria-hidden>{d === today ? "Nay" : weekday(d)}</span>
                <span className="sr-only">
                  {d === today ? "Hôm nay" : weekday(d)}: {v} câu đúng
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="stats-goals">
        <h3 id="stats-goals" className="font-bold">
          <span lang="en">Milestones</span> <span className="text-sm font-semibold text-ink-soft">· Thành tích</span>
        </h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {list.map(({ m, value, done, got }) => (
            <li key={m.id} className={`flex items-center gap-2 rounded-xl border-2 border-ink px-2.5 py-2 ${got ? "bg-leaf-soft" : done ? "bg-sun" : "bg-card"}`}>
              <span className={`text-xl ${done || got ? "" : "opacity-50 grayscale"}`} aria-hidden>{m.emoji}</span>
              <span className="min-w-0 flex-1">
                <span lang="en" className="block text-sm font-bold leading-tight">{m.en}</span>
                <span className="block text-xs text-ink-soft">
                  {m.vi} · {value}/{m.goal}
                </span>
              </span>
              {got ? (
                <span className="flex items-center gap-1 text-xs font-bold">
                  <Check className="size-4" aria-hidden /> Đã nhận
                </span>
              ) : done ? (
                <button type="button" onClick={() => onClaim(m.id)} className="btn btn-primary min-h-10 px-2.5 py-1 text-sm">
                  {m.reward.freeze ? "Nhận 🧊" : `+${m.reward.coins} xu`}
                </button>
              ) : (
                <span className="text-xs font-semibold text-ink-soft">{m.reward.freeze ? "🧊" : `${m.reward.coins} xu`}</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
