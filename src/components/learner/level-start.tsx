import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import type { Course, Level } from "@/content/types";
import { practiceHref } from "@/lib/learn-path";

export interface LevelOption {
  level: Level;
  label: string;
  note: string;
  href: string;
}

const STARTS: { level: Level; label: string; note: string }[] = [
  { level: "A1", label: "Mới bắt đầu, mất gốc", note: "Chào hỏi, giới thiệu bản thân" },
  { level: "A2", label: "Biết vài câu cơ bản", note: "Mua sắm, hỏi đường, chuyện hằng ngày" },
  { level: "B1", label: "Giao tiếp được đôi chút", note: "Trò chuyện khi đi du lịch" },
  { level: "B2", label: "Dùng tiếng Anh khi đi làm", note: "Họp, email, thuyết trình" },
];

/** The quick practice of a level's first lesson, where a newcomer of that level starts. */
export function firstPractice(courses: Course[], level: Level): string | null {
  const c = courses.find((x) => x.goal === "lo-trinh" && x.level === level && x.status === "open");
  const l = c?.modules.flatMap((m) => m.lessons).find((x) => !x.final);
  return c && l ? practiceHref(c.slug, l.slug) : null;
}

/** One way in per level, for the levels that have a course open. */
export function levelStarts(courses: Course[]): LevelOption[] {
  return STARTS.flatMap((s) => {
    const href = firstPractice(courses, s.level);
    return href ? [{ ...s, href }] : [];
  });
}

/**
 * "Bạn đang ở đâu?": a newcomer picks how much English they have and is in a three-minute practice at that
 * level at once; the placement test is there for whoever is unsure. No sign-up, no form.
 */
export function LevelStart({ options }: { options: LevelOption[] }) {
  return (
    <div className="clay p-5 sm:p-6">
      <h2 className="font-display text-2xl font-extrabold leading-tight">Bạn đang ở đâu?</h2>
      <p className="mt-1 text-ink-soft">Chọn một mức là vào học ngay, không cần đăng ký.</p>
      <ul className="mt-4 grid gap-3">
        {options.map((o) => (
          <li key={o.level}>
            <Link
              href={o.href}
              className="group flex items-center gap-4 rounded-2xl border-[2.5px] border-ink bg-card px-4 py-3 shadow-[0_4px_0_0_var(--color-ink)] transition-[transform,box-shadow,background-color] duration-150 hover:bg-sky active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)]"
            >
              <span className={`grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-ink font-display text-lg font-extrabold ${LEVEL_TONE[o.level].strong}`}>{o.level}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-extrabold leading-tight">{o.label}</span>
                <span className="block text-sm text-ink-soft">{o.note}</span>
              </span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[0.9375rem]">
        Không chắc?{" "}
        <Link href="/kiem-tra-trinh-do" className="font-semibold underline underline-offset-4">
          Làm bài kiểm tra trình độ (5–20 phút)
        </Link>
      </p>
    </div>
  );
}
