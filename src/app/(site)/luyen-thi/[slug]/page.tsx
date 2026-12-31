import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SetView } from "@/components/exam-sets/set-view";
import { setOf } from "@/content/exam-sets";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { setPage } from "@/lib/exam-set-page";
import { SETS_HREF } from "@/lib/stories";

export const dynamicParams = false;

export function generateStaticParams() {
  return EXAM_SETS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/luyen-thi/[slug]">): Promise<Metadata> {
  const { vi, level, lead } = setOf((await props.params).slug);
  return { title: `${vi} | Luyện thi ${level}`, description: `${lead} Dạng bài thi tiếng Anh ${level}, có cách làm bằng tiếng Việt và chấm ngay.` };
}

export default async function ExamSetPage(props: PageProps<"/luyen-thi/[slug]">) {
  const { slug } = await props.params;
  const set = setOf(slug);
  const card = EXAM_SETS.find((s) => s.slug === slug)!;
  return (
    <div className="mx-auto max-w-3xl px-4 pb-14 pt-4 sm:px-6 sm:pt-10">
      <Link href={SETS_HREF} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-tangerine-deep">
        <ArrowLeft className="size-5" aria-hidden />
        Tất cả các dạng bài
      </Link>
      <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{set.vi}</h1>
      <p className="mt-1 text-lg">{set.lead}</p>
      <p className="text-ink-soft">
        Cấp {set.level}, khoảng {card.minutes} phút
      </p>
      <SetView set={setPage(set)} />
      {set.parts.some((p) => p.kind === "listen" || p.kind === "talk" || p.kind === "discuss") && <p className="mt-8 text-sm text-ink-soft">Đề do Crouse English viết theo dạng bài của các kỳ thi, giọng đọc là giọng máy.</p>}
    </div>
  );
}
