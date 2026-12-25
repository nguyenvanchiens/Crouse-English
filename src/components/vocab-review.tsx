"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { dueMistakes } from "@/lib/due";
import { todayKey } from "@/lib/progress-core";
import { progress, useProgress } from "@/lib/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { PersistNotice } from "@/components/ui/persist-notice";
import { PronounceCard } from "@/components/pronounce-card";
import { ProgressBar } from "@/components/ui/progress-bar";
import { REVIEW_HREF } from "@/lib/learn-path";
import { buildReviewPlan, type ReviewWord } from "@/lib/review-queue";
import { stopSpeaking } from "@/lib/speech";
import { REVIEW_NOW } from "@/lib/step-text";
import { useStudyTimer } from "@/lib/use-study-timer";

export type { ReviewWord };

export function VocabReview({ words }: { words: ReviewWord[] }) {
  useStudyTimer();
  const { state, ready } = useProgress();
  // the session is fixed when it starts, so answering a card doesn't reshuffle the queue under the learner
  const [session, setSession] = useState<ReviewWord[] | null>(null);
  const [i, setI] = useState(0);
  const [remembered, setRemembered] = useState(0);
  // points earned at the start of this session, to show what the session brought
  const [earnedAtStart, setEarnedAtStart] = useState(0);

  if (!ready) return <div className="clay mt-10 h-72 animate-pulse bg-card" aria-hidden />;

  const today = todayKey();
  const { learned, queue } = buildReviewPlan(words, state, today);

  if (learned.length === 0) {
    return (
      <div className="mt-10">
        <EmptyState title="Chưa có từ nào để ôn" body="Làm một lượt luyện nhanh, học xong một bài, thêm một chủ đề trong kho từ vựng, hoặc tự thêm từ của bạn ở mục bên dưới, từ sẽ xuất hiện ở đây.">
          <Link href="/khoa-hoc" className="btn btn-primary">Chọn khóa học</Link>
          <Link href="/tu-vung" className="btn btn-ghost">Mở kho từ vựng</Link>
          <a href="#tu-cua-toi" className="btn btn-ghost">Thêm từ của bạn</a>
        </EmptyState>
      </div>
    );
  }

  if (session === null) {
    const mistakes = dueMistakes(state.mistakes, today).length;
    const waits = queue.length > 0 || mistakes > 0;
    return (
      <div className="clay mt-10 p-8">
        <PersistNotice />
        <p className="font-display text-2xl font-bold">{queue.length > 0 ? "Hôm nay có từ cần ôn" : waits ? "Hôm nay có câu cần làm lại" : "Hôm nay bạn đã ôn xong"}</p>
        <p className="mt-2 text-ink-soft">
          Sổ từ của bạn có {learned.length} từ, từ các bài đã học, lượt luyện nhanh, chủ đề đã thêm và từ bạn tự thêm.
          {queue.length > 0 && " Một lượt ôn hỏi các từ sắp quên trước và cả những câu bạn từng làm sai."}
          {queue.length === 0 && mistakes > 0 && ` Hôm nay không có từ nào tới lượt, còn ${mistakes} câu bạn từng làm sai chờ làm lại.`}
        </p>
        {waits ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={REVIEW_HREF} className="btn btn-primary">{REVIEW_NOW}</Link>
            {queue.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setSession(queue);
                  setEarnedAtStart(state.points.earned);
                  setI(0);
                  setRemembered(0);
                }}
              >
                Ôn bằng thẻ từ
              </button>
            )}
          </div>
        ) : (
          <Link href="/" className="btn btn-ghost mt-6">Học tiếp bài mới</Link>
        )}
      </div>
    );
  }

  if (i >= session.length) {
    return (
      <div className="clay card-in mt-10 p-8 text-center">
        <Check className="mx-auto size-10 text-leaf" aria-hidden />
        <p className="mt-3 font-display text-3xl font-extrabold">Xong buổi ôn hôm nay</p>
        <p className="mt-2 text-lg">Bạn nhớ {remembered}/{session.length} từ. Những từ chưa nhớ sẽ quay lại vào ngày mai.</p>
        {state.points.earned > earnedAtStart && (
          <p className="mt-2 font-display text-xl font-bold">+{state.points.earned - earnedAtStart} điểm học</p>
        )}
        <button type="button" className="btn btn-ghost mt-6" onClick={() => setSession(null)}>Về trang ôn tập</button>
      </div>
    );
  }

  const current = session[i];
  function answer(ok: boolean) {
    stopSpeaking();
    progress.reviewWord(current.key, ok);
    if (ok) setRemembered((n) => n + 1);
    setI(i + 1);
  }

  return (
    <div className="mt-10 space-y-4">
      <ProgressBar value={(i / session.length) * 100} label={`Đã ôn ${i}/${session.length} từ`} />
      <PronounceCard key={current.key} word={current.word} plain={"custom" in current.source} label={`${current.course}, từ ${i + 1}/${session.length}`}>
        <p className="text-ink-soft">Nhớ nghĩa của từ trước, rồi bấm “Xem nghĩa” để kiểm tra.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => answer(false)}>
            <RotateCcw className="size-5" aria-hidden />
            Chưa nhớ
          </button>
          <button type="button" className="btn btn-primary" onClick={() => answer(true)}>
            <Check className="size-5" aria-hidden />
            Đã nhớ
          </button>
        </div>
      </PronounceCard>
    </div>
  );
}
