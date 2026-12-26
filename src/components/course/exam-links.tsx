import Link from "next/link";
import { ArrowRight, BookOpenCheck, Briefcase, GraduationCap } from "lucide-react";

const PAGES = [
  { href: "/khoa-hoc/toeic", title: "TOEIC", line: "Bảy phần của đề, làm thử 15 câu", tone: "bg-leaf-soft", Icon: Briefcase },
  { href: "/khoa-hoc/ielts", title: "IELTS", line: "Bốn kỹ năng, đề viết và thẻ nói", tone: "bg-tangerine-soft", Icon: GraduationCap },
  { href: "/khoa-hoc/tre-em", title: "Tiếng Anh cho con", line: "Trang miễn phí cho trẻ, 15 phút mỗi ngày", tone: "bg-sky-deep", Icon: BookOpenCheck },
];

/** The ways to the pages on TOEIC, IELTS and children; `exams`: without the last. */
export function ExamLinks({ exams = false }: { exams?: boolean }) {
  const shown = exams ? PAGES.slice(0, 2) : PAGES;
  return (
    <ul className={`mt-5 grid gap-3 ${exams ? "sm:grid-cols-2" : "lg:grid-cols-3"}`}>
      {shown.map(({ href, title, line, tone, Icon }) => (
        <li key={href}>
          <Link href={href} className="clay-soft flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-sun-soft">
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-tight">{title}</span>
              <span className="block text-[0.9375rem] text-ink-soft">{line}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
