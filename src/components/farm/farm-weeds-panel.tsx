"use client";

/**
 * A word weed, tapped: the word heard and read, and four meanings to pick from. Remembered, the weed is pulled
 * and the word comes back later, after longer each time; forgotten, its meaning is shown and it grows again in a
 * few hours. Nothing is lost either way.
 */
import { useEffect, useMemo, useState } from "react";
import { WEEDS } from "@/lib/farm-weeds";
import { shuffled, type Rng } from "@/lib/test-draw";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";

const H = 3600_000;
/** when a word pulled from a box comes back, in words */
export function backIn(box: number): string {
  const ms = WEEDS.wait[box];
  if (ms === undefined) return "";
  return ms < 24 * H ? `${Math.round(ms / H)} giờ` : `${Math.round(ms / (24 * H))} ngày`;
}

export function WeedPanel({
  word,
  meaning,
  box,
  pool,
  rand,
  onAnswer,
  onClose,
}: {
  word: string;
  meaning: string;
  /** how many times in a row it has been pulled */
  box: number;
  pool: { w: string; m: string }[];
  rand: Rng;
  /** the answer given: the farm is changed by the caller */
  onAnswer: (right: boolean) => void;
  onClose: () => void;
}) {
  const options = useMemo(() => {
    const others = shuffled([...new Set(pool.map((p) => p.m))].filter((m) => m !== meaning), rand).slice(0, 3);
    return shuffled([meaning, ...others], rand);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one set of options for the weed
  }, [word]);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => speak(word), [word]);
  const right = picked === meaning;
  const last = box + 1 >= WEEDS.wait.length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        Từ bạn từng trả lời sai đã mọc lại thành cỏ. Nhớ đúng nghĩa để nhổ: <strong>+{WEEDS.coins} xu · +{WEEDS.xp} XP</strong>.
      </p>
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-sun-soft px-4 py-3">
        <p lang="en" className="font-display text-2xl font-extrabold">{word}</p>
        <SayButton text={word} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const isRight = o === meaning;
          return (
            <button
              key={o}
              type="button"
              disabled={!!picked}
              onClick={() => {
                setPicked(o);
                onAnswer(isRight);
              }}
              className={`min-h-12 rounded-xl border-2 border-ink px-3 text-left font-bold disabled:cursor-default ${
                picked && isRight ? "bg-[#bfe9c8]" : picked === o ? "bg-[#ffd0d0]" : "bg-card enabled:hover:bg-sun-soft"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="space-y-2" role="status">
          <p className={`rounded-xl border-2 border-ink px-4 py-2 ${right ? "bg-[#bfe9c8]" : "bg-sun-soft"}`}>
            {right ? (
              last ? (
                <>🎉 Nhổ tận gốc! <span lang="en" className="font-bold">{word}</span> đã thuộc hẳn, không mọc lại nữa.</>
              ) : (
                <>🌿 Nhổ được rồi! <span lang="en" className="font-bold">{word}</span> sẽ mọc lại sau <strong>{backIn(box + 1)}</strong> để ôn lần nữa.</>
              )
            ) : (
              <>
                <span lang="en" className="font-bold">{word}</span> nghĩa là <strong>{meaning}</strong>. Không sao, nó sẽ mọc lại sau {backIn(0)} để bạn thử lại.
              </>
            )}
          </p>
          <button type="button" onClick={onClose} className="btn btn-primary min-h-11 w-full">
            {right ? "Tiếp tục" : "Đã hiểu"}
          </button>
        </div>
      )}
    </div>
  );
}
