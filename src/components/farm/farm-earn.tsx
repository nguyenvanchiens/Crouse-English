"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Coins, RotateCcw, X } from "lucide-react";
import { EARN_PER_RIGHT, EARN_ROUND } from "@/content/farm";
import { makeEarnRound, type EarnQuestion } from "@/lib/farm-earn";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";

/** the dice of the handlers (never called while rendering) */
const rand = () => Math.random();

interface Round { qs: EarnQuestion[]; k: number; picked: string | null; right: number; earned: number; paid: number | null }

/**
 * "Kiếm xu nhanh": a few words of the learner's level, each paid at once when answered right (as game points,
 * so within the games' daily cap). Ends with what was earned, another round, and the way back to what the
 * learner was buying.
 */
export function EarnPanel({
  first,
  pool,
  coins,
  need,
  gameLeft,
  cap,
  onRight,
  onWrong,
  onBack,
  backLabel,
}: {
  /** the first round, made by the caller when the panel was opened */
  first: EarnQuestion[];
  pool: { w: string; m: string }[];
  coins: number;
  /** the price the learner is short of, if they came from a purchase */
  need?: number;
  /** game points still payable today */
  gameLeft: number;
  cap: number;
  /** pays a right answer (the word asked); returns the points actually paid */
  onRight: (word: string) => number;
  /** a wrong answer: only counted */
  onWrong?: (word: string) => void;
  onBack: () => void;
  backLabel: string;
}) {
  const [round, setRound] = useState<Round>({ qs: first, k: 0, picked: null, right: 0, earned: 0, paid: null });

  const again = () => {
    const qs = makeEarnRound(pool, EARN_ROUND, rand);
    setRound({ qs, k: 0, picked: null, right: 0, earned: 0, paid: null });
    if (qs[0]) speak(qs[0].word);
  };
  const pick = (o: string) => {
    if (round.picked) return;
    const q = round.qs[round.k];
    const ok = o === q.meaning;
    const paid = ok ? onRight(q.word) : 0;
    if (!ok) onWrong?.(q.word);
    setRound({ ...round, picked: o, right: round.right + (ok ? 1 : 0), earned: round.earned + paid, paid: ok ? paid : null });
    if (!ok) speak(q.word);
  };
  const next = () => {
    const k = round.k + 1;
    setRound({ ...round, k, picked: null, paid: null });
    if (round.qs[k]) speak(round.qs[k].word);
  };

  const enough = need !== undefined && coins >= need;
  const purse = (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 border-ink bg-sun-soft px-4 py-2 font-semibold">
      <span className="flex items-center gap-1.5">
        <Coins className="size-5 text-tangerine-deep" aria-hidden /> Bạn có <span className="tabular-nums">{coins}</span> xu
      </span>
      {need !== undefined && <span className={enough ? "text-[#1f7a3a]" : "text-ink-soft"}>{enough ? "· đã đủ để mua!" : `· cần ${need} xu`}</span>}
    </p>
  );

  // nothing left to earn from games today: point to the lessons instead
  if (gameLeft <= 0 && round.k === 0 && !round.picked)
    return (
      <div className="space-y-4">
        {purse}
        <p>
          Hôm nay bạn đã nhận đủ {cap} xu từ trò chơi. Muốn thêm xu thì học một bài trong lộ trình: mỗi bài xong lần đầu được 20 xu.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/ban-do-lo-trinh" className="btn btn-primary">
            Học một bài
          </Link>
          <button type="button" onClick={onBack} className="btn btn-ghost bg-card">
            {backLabel}
          </button>
        </div>
      </div>
    );

  if (round.k >= round.qs.length)
    return (
      <div className="space-y-4">
        {purse}
        <p className="text-center font-display text-3xl font-extrabold">+{round.earned} xu</p>
        <p className="text-center text-ink-soft">
          Đúng {round.right}/{round.qs.length} câu.
          {round.earned < round.right * EARN_PER_RIGHT && ` Đã chạm mức ${cap} xu một ngày từ trò chơi.`}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onBack} className={enough || need === undefined ? "btn btn-primary" : "btn btn-ghost bg-card"}>
            {backLabel}
          </button>
          {gameLeft > 0 && (
            <button type="button" onClick={again} className={enough || need === undefined ? "btn btn-ghost bg-card" : "btn btn-primary"}>
              <RotateCcw className="size-5" aria-hidden /> Thêm một lượt
            </button>
          )}
        </div>
      </div>
    );

  const q = round.qs[round.k];
  return (
    <div className="space-y-4">
      {purse}
      <div className="flex items-center justify-between gap-3 text-sm font-semibold text-ink-soft">
        <span>
          Câu {round.k + 1}/{round.qs.length} · mỗi câu đúng +{EARN_PER_RIGHT} xu
        </span>
        <span>Hôm nay còn nhận được {gameLeft} xu</span>
      </div>
      <div className="flex items-center gap-3">
        <p lang="en" className="font-display text-4xl font-extrabold">
          {q.word}
        </p>
        <SayButton text={q.word} label={`Nghe ${q.word}`} />
      </div>
      <p className="font-semibold">Nghĩa là gì?</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {q.options.map((o) => {
          const isRight = o === q.meaning;
          const tone = round.picked ? (isRight ? "bg-[#c9f0c4]" : o === round.picked ? "bg-[#ffd6d0]" : "bg-card opacity-70") : "bg-card hover:bg-sun-soft";
          return (
            <li key={o}>
              <button type="button" disabled={!!round.picked} onClick={() => pick(o)} className={`flex min-h-12 w-full items-center gap-2 rounded-2xl border-2 border-ink px-4 py-2 text-left font-semibold ${tone}`}>
                {round.picked && isRight && <Check className="size-5 shrink-0" aria-label="Đúng" />}
                {round.picked && !isRight && o === round.picked && <X className="size-5 shrink-0" aria-label="Sai" />}
                <span>{o}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {round.picked && (
        <div className="flex flex-wrap items-center justify-between gap-3" role="status">
          <p className="font-bold">
            {round.picked === q.meaning ? (round.paid ? `Đúng rồi! +${round.paid} xu` : "Đúng rồi! (hôm nay đã đủ xu từ trò chơi)") : `Chưa đúng: ${q.word} là "${q.meaning}".`}
          </p>
          <button type="button" onClick={next} className="btn btn-primary">
            {round.k + 1 < round.qs.length ? "Câu tiếp" : "Xem kết quả"}
          </button>
        </div>
      )}
    </div>
  );
}
