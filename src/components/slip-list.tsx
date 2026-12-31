"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, SearchCheck } from "lucide-react";
import { Rich } from "@/components/ui/rich";
import type { Slip } from "@/lib/slips";
import { fixedText, slipsTitle } from "@/lib/slips-text";

type Checker = typeof import("@/lib/slips");
let loaded: Checker | null = null;

/** What the checker finds in a text; null until it is there. It comes on its own, only where somebody writes. */
export function useSlips(text: string): Slip[] | null {
  const [checker, setChecker] = useState<Checker | null>(loaded);
  useEffect(() => {
    if (loaded) return;
    let on = true;
    import("@/lib/slips").then(
      (m) => {
        loaded = m;
        if (on) setChecker(m);
      },
      // offline and never here before: the text can still be written, and compared with the model
      () => undefined,
    );
    return () => {
      on = false;
    };
  }, []);
  return useMemo(() => (checker && text.trim() ? checker.slipsIn(text) : null), [checker, text]);
}

const SHOWN = 5;
/** On 80 texts it was not made with it found a quarter of what was wrong (tools/writing-check). */
const LIMITS = "Máy chỉ nhận ra khoảng một phần tư số lỗi. Hãy so với bài mẫu, hoặc nhờ AI sửa kỹ hơn.";

/** The usual mistakes in what the learner wrote, each with the right way, the reason, and a button that puts it right. */
export function SlipList({ text, onFix }: { text: string; onFix: (text: string) => void }) {
  const slips = useSlips(text);
  if (slips === null) return null;
  return (
    <section aria-label="Máy soát lỗi" className="rounded-2xl border-2 border-ink bg-card px-4 py-3.5">
      <p className="flex items-center gap-2 font-display text-lg font-bold leading-tight">
        <SearchCheck className={`size-5 shrink-0 ${slips.length === 0 ? "text-leaf" : ""}`} aria-hidden />
        <span role="status">{slipsTitle(slips.length)}</span>
      </p>
      {slips.length === 0 ? (
        <p className="mt-1 text-pretty text-ink-soft">{LIMITS}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {slips.slice(0, SHOWN).map((s) => (
            <li key={`${s.from}-${s.rule}`} className="border-t-2 border-ink/10 pt-3 first:border-0 first:pt-0">
              <p lang="en" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold leading-snug">
                <span className="rounded-md bg-tangerine-soft px-1.5 line-through decoration-2">{s.was}</span>
                {s.better !== null && (
                  <>
                    <ArrowRight className="size-4 shrink-0" aria-label="sửa thành" />
                    <span className="rounded-md bg-leaf-soft px-1.5">{s.better === "" ? <span lang="vi">bỏ đi</span> : s.better}</span>
                  </>
                )}
              </p>
              <p className="mt-1 text-pretty"><Rich text={s.why} /></p>
              {fixedText(text, s) !== null && (
                <button type="button" onClick={() => onFix(fixedText(text, s)!)} className="mt-1.5 min-h-11 font-semibold underline underline-offset-4">
                  Sửa chỗ này
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {slips.length > SHOWN && <p className="mt-3 text-ink-soft">Còn {slips.length - SHOWN} chỗ nữa. Sửa xong các chỗ trên thì chúng hiện ra.</p>}
      {slips.length > 0 && slips.length <= SHOWN && <p className="mt-3 text-pretty text-ink-soft">{LIMITS}</p>}
    </section>
  );
}
