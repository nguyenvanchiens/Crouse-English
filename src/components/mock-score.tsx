"use client";

import Link from "next/link";
import { useState } from "react";
import { MOCK_PASS, MOCK_SKILLS } from "@/content/mock-exam";
import type { LessonPart } from "@/content/types";
import { practiceHref } from "@/lib/learn-path";
import { markKey, mockResult, mostOf, type Marked } from "@/lib/mock-exam";
import { PART_NAMES } from "@/lib/part-text";

const points = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

/** Where the learner marks the mock exam: how many were right in each part, the points of all, and what to go over. `titles`: of the course's lessons. */
export function MockScore({ course, titles }: { course: string; titles: Record<string, string> }) {
  const [marked, setMarked] = useState<Marked>({});
  const { total, left, passed, weak } = mockResult(marked);
  const set = (key: string, value: string) =>
    setMarked((m) => {
      const rest = Object.fromEntries(Object.entries(m).filter(([k]) => k !== key));
      return value === "" ? rest : { ...rest, [key]: Number(value) };
    });
  const lessonLink = ([slug, part]: readonly [string, LessonPart]) => (
    <li key={slug}>
      <Link href={practiceHref(course, slug, part)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-tangerine-deep">
        {titles[slug]}, {PART_NAMES[part].toLowerCase()}
      </Link>
    </li>
  );
  return (
    <div className="mt-6 space-y-4">
      <div className="clay divide-y-2 divide-ink/10 px-5 sm:px-6">
        {MOCK_SKILLS.map((skill) => (
          <div key={skill.id} role="group" aria-labelledby={`mark-${skill.id}`} className="py-4">
            <h3 id={`mark-${skill.id}`} className="mb-2 font-display text-lg font-bold">
              {skill.name} <span className="font-sans text-base font-medium text-ink-soft">· tối đa {points(mostOf(skill))} điểm</span>
            </h3>
            <div className="space-y-2">
              {skill.marks.map((m) => {
                const key = markKey(skill, m);
                return (
                  <label key={key} className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span>{m.label}</span>
                    <select value={marked[key] ?? ""} onChange={(e) => set(key, e.target.value)} className="min-h-11 max-w-full rounded-xl border-2 border-ink bg-card px-3 font-semibold">
                      <option value="">Chưa chấm</option>
                      {Array.from({ length: m.of + 1 }, (_, n) => (
                        <option key={n} value={n}>{m.levels ? m.levels[n] : `${n}/${m.of}`}</option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div role="status" className={`clay p-5 sm:p-6 ${left === 0 && passed ? "bg-leaf-soft" : "bg-sun-soft"}`}>
        <p className="font-display text-3xl font-extrabold">{points(total)}/100 điểm</p>
        <p className="mt-1 text-lg">
          {left > 0 ? `Còn ${left} ô chưa chấm. Đạt từ ${MOCK_PASS} điểm.` : passed ? `Bạn đạt đề này: từ ${MOCK_PASS} điểm là đạt.` : `Còn thiếu ${points(MOCK_PASS - total)} điểm để đạt. Xem lại các phần dưới đây, vài tuần sau làm lại.`}
        </p>
      </div>

      {weak.length > 0 && (
        <section aria-labelledby="weak">
          <h3 id="weak" className="font-display text-2xl font-extrabold">Nên xem lại</h3>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {weak.map((skill) => (
              <li key={skill.id} className="rounded-2xl border-[2.5px] border-ink bg-card p-5">
                <p className="font-display text-lg font-bold">{skill.name}</p>
                <p className="mt-1">{skill.again}</p>
                <ul className="mt-1">{skill.lessons.map(lessonLink)}</ul>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
