import Link from "next/link";
import { ArrowRight, CircleHelp, MessageCircle, Sprout, type LucideIcon } from "lucide-react";
import type { Course, Level } from "@/content/types";
import { CARRY_PATH } from "@/lib/in-app";
import { practiceHref } from "@/lib/learn-path";

/** The quick practice of a level's first lesson, where a newcomer of that level starts. */
export function firstPractice(courses: Course[], level: Level): string | null {
  const c = courses.find((x) => x.goal === "lo-trinh" && x.level === level && x.status === "open");
  const l = c?.modules.flatMap((m) => m.lessons).find((x) => !x.final);
  return c && l ? practiceHref(c.slug, l.slug) : null;
}

interface Answer {
  label: string;
  note: string;
  href: string;
  Icon: LucideIcon;
}

/** Said as a person would say it: who has just come does not know what "A1" is. The first is the answer of most. */
export const answersOf = (courses: Course[]): Answer[] => [
  { label: "Chưa biết gì", note: "Hoặc đã quên hết: học từ đầu", href: firstPractice(courses, "A1") ?? "/khoa-hoc", Icon: Sprout },
  { label: "Biết chút ít", note: "Học mua sắm, hỏi đường…", href: firstPractice(courses, "A2") ?? "/khoa-hoc", Icon: MessageCircle },
  { label: "Không chắc", note: "Làm bài kiểm tra 5–20 phút", href: "/kiem-tra-trinh-do", Icon: CircleHelp },
];

/** The one question a newcomer is asked: a tap on an answer and they are learning. No sign-up, no form. */
export function LevelStart({ answers }: { answers: Answer[] }) {
  return (
    <div className="clay p-4 sm:p-6">
      <h2 className="font-display text-[1.3rem] font-extrabold leading-tight sm:text-2xl">Bạn biết tiếng Anh tới đâu?</h2>
      <p className="mt-1 text-ink-soft">Chạm một dòng là vào học ngay.</p>
      <ul className="mt-4 grid gap-3">
        {answers.map(({ label, note, href, Icon }, i) => (
          <li key={label}>
            <Link
              href={href}
              className={`group flex items-center gap-3 rounded-2xl border-[2.5px] border-ink px-3.5 py-3 shadow-[0_4px_0_0_var(--color-ink)] transition-[transform,box-shadow,background-color] duration-150 active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] sm:gap-4 sm:px-4 ${i === 0 ? "bg-tangerine hover:bg-tangerine-deep" : "bg-card hover:bg-sky"}`}
            >
              <Icon className="size-6 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-extrabold leading-tight">{label}</span>
                <span className={`mt-0.5 block text-sm leading-snug ${i === 0 ? "" : "text-ink-soft"}`}>{note}</span>
              </span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/khoa-hoc" className="-mb-2 mt-3 inline-flex min-h-11 items-center text-[0.9375rem] font-semibold underline underline-offset-4">
        Đã khá rồi? Tự chọn cấp B1, B2, C1
      </Link>
      {/* an iPhone gives the installed app a memory of its own: whoever studied in Safari is a newcomer there */}
      <Link href={CARRY_PATH} className="mt-3 hidden min-h-11 items-center text-[0.9375rem] font-semibold underline underline-offset-4 [@media(display-mode:standalone)]:flex">
        Đã học trên trình duyệt? Mang tiến độ sang app
      </Link>
    </div>
  );
}
