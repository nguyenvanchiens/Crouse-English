import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { retestDue, testDay, wayText } from "@/lib/level-tests";
import type { ProgressState } from "@/lib/progress-core";

const SHOWN = 5;

/** The level tests taken, one after the other, and when to take the next: whether the studying has moved the learner up. */
export function LevelTests({ state, today }: { state: ProgressState; today: string }) {
  const { levelTests } = state;
  if (levelTests.length === 0) return null;
  const due = retestDue(state, today);
  const shown = levelTests.slice(-SHOWN);
  return (
    <section aria-labelledby="level-tests" className="clay p-5 sm:p-7">
      <h2 id="level-tests" className="font-display text-2xl font-extrabold">{wayText(levelTests) ?? `Bạn bắt đầu từ cấp ${levelTests[0].startLevel}`}</h2>
      <ol aria-label="Các lần kiểm tra trình độ" className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-3">
        {shown.map((t, i) => (
          <li key={t.takenAt} className="flex items-center gap-2">
            {i > 0 && <ArrowRight className="size-5 shrink-0 text-ink-soft" aria-hidden />}
            <span className="text-center">
              <span className={`grid h-12 min-w-14 place-items-center rounded-2xl border-[2.5px] border-ink px-2 font-display text-xl font-extrabold ${LEVEL_TONE[t.startLevel].soft}`}>{t.startLevel}</span>
              <span className="mt-1 block text-sm tabular-nums text-ink-soft">{testDay(t)}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4">
        {due !== null ? `Đã ${due} ngày từ lần kiểm tra trước. Làm lại để biết mình lên tới đâu.` : "Mỗi tháng làm lại một lần để biết mình có lên trình độ thật không. Câu hỏi mỗi lần một khác."}
      </p>
      <Link href="/kiem-tra-trinh-do" className={due !== null ? "btn btn-primary mt-4 min-h-12" : "mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"}>
        Kiểm tra lại trình độ
      </Link>
    </section>
  );
}
