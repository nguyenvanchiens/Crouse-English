"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import type { TryPart, TryQuestion } from "@/content/tries/types";
import { tally } from "@/lib/exam-try";

export interface ExamTryProps {
  parts: TryPart[];
  /** the recordings by their key, and what is said in them */
  heard: Record<string, { src: string; lines: string[] }>;
  /** the drawings by their name */
  pictures: Record<string, string>;
}

/** Each part of an exam: what it is, and a few questions of its kind, marked at once. Nothing is kept. */
export function ExamTry({ parts, heard, pictures }: ExamTryProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const { right, answered, all, weak } = tally(parts, answers);
  const pick = (id: string, n: number) => setAnswers((a) => (id in a ? a : { ...a, [id]: n }));
  return (
    <>
      <div className="mt-6 space-y-3">
        {parts.map((part) => {
          const done = tally([part], answers);
          return (
            <details key={part.id} id={part.id} className="clay-soft group scroll-mt-24 open:bg-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-[1.25rem] px-4 py-3.5 sm:px-6 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-tight sm:text-xl">
                    <span lang="en">{part.name}</span>: {part.title}
                  </span>
                  <span className="mt-0.5 block text-ink-soft">{part.size}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{done.answered > 0 ? `${done.right}/${done.all}` : `Thử ${done.all} câu`}</span>
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="space-y-8 px-4 pb-6 sm:px-6">
                <div className="max-w-2xl space-y-2">
                  <p>{part.about}</p>
                  <p><strong>Mẹo:</strong> {part.tip}</p>
                </div>
                {part.questions.map((q, i) => (
                  <Question key={q.id} q={q} before={part.questions[i - 1]} picked={answers[q.id] ?? null} onPick={(n) => pick(q.id, n)} heard={q.heard ? heard[q.heard] : undefined}
                    // what was said is shown once nothing on it is left to answer
                    told={part.questions.every((x) => x.heard !== q.heard || x.id in answers)}
                    picture={q.picture && pictures[q.picture.of]} />
                ))}
                <p>
                  Luyện phần này:{" "}
                  {part.train.map((t, i) => (
                    <span key={t.href}>
                      {i > 0 && ", "}
                      <Link href={t.href} className="font-semibold underline underline-offset-4">{t.label}</Link>
                    </span>
                  ))}
                </p>
              </div>
            </details>
          );
        })}
      </div>
      <p role="status" className={answered > 0 ? "mt-5 text-lg font-semibold" : "sr-only"}>
        {answered > 0 && `Đúng ${right}/${answered} câu đã làm.`}
        {answered === all && weak.length > 0 && ` Nên luyện thêm: ${weak.map((p) => p.name).join(", ")}.`}
        {answered === all && " Vài câu thì chưa nói được điểm thật, hãy làm một đề đầy đủ ở dưới."}
      </p>
    </>
  );
}

const LETTERS = ["A", "B", "C", "D"];

function Question({ q, before, picked, onPick, heard, told, picture }: { q: TryQuestion; before?: TryQuestion; picked: number | null; onPick: (n: number) => void; heard?: { src: string; lines: string[] }; told: boolean; picture?: string }) {
  const done = picked !== null;
  return (
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element -- a drawing of the site, its size known */}
      {q.picture && <img src={picture} alt={q.picture.alt} width={800} height={450} loading="lazy" className="mb-4 w-full max-w-lg rounded-2xl border-[2.5px] border-ink" />}
      {q.text && q.text !== before?.text && <p lang="en" className="mb-4 max-w-2xl whitespace-pre-line rounded-2xl border-2 border-ink/15 bg-card px-4 py-3 text-lg leading-relaxed">{q.text}</p>}
      {/* preload none: a page of seven recordings loads none until one is asked for */}
      {heard && q.heard !== before?.heard && <audio controls preload="none" src={heard.src} aria-label={`Đoạn nghe cho câu: ${q.prompt}`} className="mb-4 w-full max-w-lg" />}
      <p lang={/[ăâđêôơưạ-ỹ]/i.test(q.prompt) ? undefined : "en"} className="font-display text-xl font-bold leading-snug">{q.prompt}</p>
      <ul className={`mt-3 grid max-w-2xl gap-2.5 ${q.spoken && !done ? "grid-cols-4" : ""}`}>
        {q.options.map((o, i) => {
          const tone = !done ? "bg-card hover:bg-sun-soft" : i === q.answer ? "bg-leaf-soft" : i === picked ? "bg-tangerine-soft" : "bg-card";
          return (
            <li key={o}>
              <button type="button" disabled={done} onClick={() => onPick(i)} aria-label={q.spoken && !done ? `Câu ${LETTERS[i]}` : undefined} className={`flex min-h-12 w-full items-center gap-3 rounded-2xl border-[2.5px] border-ink px-4 py-2.5 text-left font-medium ${q.spoken && !done ? "justify-center" : ""} ${tone}`}>
                <span className="font-display font-extrabold">{LETTERS[i]}</span>
                {(!q.spoken || done) && <span lang="en" className="min-w-0 flex-1">{o}</span>}
                {done && i === q.answer && <Check className="size-5 shrink-0 text-leaf" strokeWidth={3} aria-label="đáp án đúng" />}
                {done && i === picked && i !== q.answer && <X className="size-5 shrink-0" strokeWidth={3} aria-label="bạn chọn" />}
              </button>
            </li>
          );
        })}
      </ul>
      {done && <p role="status" className="mt-3 max-w-2xl"><strong>{picked === q.answer ? "Đúng." : `Chưa đúng, đáp án là ${LETTERS[q.answer]}.`}</strong> {q.why}</p>}
      {heard && done && told && (
        <details className="mt-3 max-w-2xl">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold underline underline-offset-4">Xem lời đoạn nghe</summary>
          <div lang="en" className="space-y-1.5">{heard.lines.map((l) => <p key={l}>{l}</p>)}</div>
        </details>
      )}
    </div>
  );
}
