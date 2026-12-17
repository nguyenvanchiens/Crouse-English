"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Gift, Headphones, RotateCcw } from "lucide-react";
import { FISH, QUEST_CHEST, QUEST_TEXT, fishById, type Fish } from "@/content/farm";
import type { QuestDay } from "@/lib/farm";
import { makeCast, rollFish, type Cast } from "@/lib/farm-quests";
import { play } from "@/lib/farm-sfx";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";

/** the dice and timers of the handlers (never called while rendering) */
const rand = () => Math.random();

const HOW: Record<string, string> = {
  plant: "Tới ô đất trống và gieo hạt.",
  harvest: "Thu hoạch cây đã chín, hoặc sản phẩm của vật nuôi.",
  feed: "Tới chuồng vật nuôi đang đói, có sẵn thức ăn trong kho.",
  deliver: "Đủ hàng thì giao ở bảng đơn hàng hoặc nói chuyện với khách.",
  water: "Tới cây đang lớn, bấm tưới và chọn đúng nghĩa của từ.",
  talk: "Tới gặp khách đứng trên đường và chọn câu trả lời đúng.",
  fish: "Ra cầu gỗ ở hồ phía dưới, nghe từ rồi chọn đúng chữ.",
};

/** The day's three tasks, their rewards, the chest for all three, and the streak of days. */
export function QuestPanel({
  quests,
  streak,
  chestReady,
  onClaim,
  onChest,
}: {
  quests: QuestDay;
  streak: number;
  chestReady: boolean;
  onClaim: (i: number) => void;
  onChest: () => void;
}) {
  const done = quests.list.filter((q) => q.n >= q.goal).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-ink-soft">Mỗi ngày 3 việc mới, luôn có ít nhất một việc luyện tiếng Anh.</p>
        <p className="rounded-full border-2 border-ink bg-sun-soft px-3 py-1 text-sm font-bold" title="Số ngày liên tiếp làm xong cả 3 việc">
          🔥 Chuỗi {streak} ngày
        </p>
      </div>
      <ul className="space-y-2">
        {quests.list.map((q, i) => {
          const t = QUEST_TEXT[q.kind];
          const finished = q.n >= q.goal;
          return (
            <li key={q.kind} className={`rounded-2xl border-2 border-ink p-3 ${q.claimed ? "bg-leaf-soft" : "bg-card"}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-2xl" aria-hidden>{t.emoji}</span>
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-bold">
                    {t.say(q.goal)}
                    {t.learn && <span className="ml-2 rounded-full bg-grape px-2 py-0.5 align-middle text-[11px] font-bold text-white">tiếng Anh</span>}
                  </p>
                  <p className="text-sm text-ink-soft">{HOW[q.kind]}</p>
                  <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full border-2 border-ink bg-card" role="progressbar" aria-label={t.say(q.goal)} aria-valuenow={q.n} aria-valuemin={0} aria-valuemax={q.goal}>
                    <span className="block h-full bg-leaf transition-[width] duration-500" style={{ width: `${(q.n / q.goal) * 100}%` }} />
                  </span>
                </div>
                {q.claimed ? (
                  <span className="flex items-center gap-1 text-sm font-bold">
                    <Check className="size-4" aria-hidden /> Đã nhận
                  </span>
                ) : finished ? (
                  <button type="button" onClick={() => onClaim(i)} className="btn btn-primary min-h-10 px-3 py-1.5 text-sm">
                    Nhận +{t.xp} XP
                  </button>
                ) : (
                  <span className="text-sm font-bold tabular-nums">
                    {q.n}/{q.goal}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink p-3 ${chestReady ? "bg-sun" : "bg-sun-soft"}`}>
        <span className={`text-3xl ${chestReady ? "farm-nudge" : ""}`} aria-hidden>
          {quests.chest ? "📭" : "🎁"}
        </span>
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-bold">Rương hằng ngày</p>
          <p className="text-sm">
            {quests.chest
              ? "Đã mở hôm nay. Mai quay lại có 3 việc mới và giữ chuỗi ngày nhé!"
              : `Xong cả 3 việc (${done}/3) và nhận thưởng để mở: +${QUEST_CHEST.points} xu, +${QUEST_CHEST.xp} XP.`}
          </p>
        </div>
        {!quests.chest && (
          <button type="button" onClick={onChest} disabled={!chestReady} className="btn btn-primary min-h-10 px-3 py-1.5 text-sm disabled:opacity-50">
            <Gift className="size-4" aria-hidden /> Mở rương
          </button>
        )}
      </div>
    </div>
  );
}

type Phase = { kind: "ready" } | { kind: "wait" } | { kind: "bite"; cast: Cast } | { kind: "caught"; cast: Cast; fish: Fish; first: boolean } | { kind: "lost"; cast: Cast; picked: string };

/**
 * Fishing by ear: cast, wait for a bite, then hear a word (never shown) and pick it from four written alike.
 * A right pick lands a fish, a wrong one lets it go and shows the word that was said. Every kind landed goes
 * into the notebook, so the collection below fills up over the days.
 */
export function FishingPanel({ pool, caught, onCatch, onMiss }: { pool: { w: string; m: string }[]; caught: Record<string, number>; onCatch: (fish: Fish) => void; onMiss: () => void }) {
  const [phase, setPhase] = useState<Phase>({ kind: "ready" });
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const cast = () => {
    const c = makeCast(pool, rand);
    if (!c) return;
    play("splash");
    setPhase({ kind: "wait" });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      play("bite");
      setPhase({ kind: "bite", cast: c });
      speak(c.word);
    }, 1200 + rand() * 1800);
  };
  const pick = (o: string) => {
    if (phase.kind !== "bite") return;
    if (o.toLowerCase() === phase.cast.word.toLowerCase()) {
      const fish = rollFish(rand);
      play("right");
      setPhase({ kind: "caught", cast: phase.cast, fish, first: !caught[fish.id] });
      onCatch(fish);
    } else {
      play("wrong");
      setPhase({ kind: "lost", cast: phase.cast, picked: o });
      speak(phase.cast.word);
      onMiss();
    }
  };

  const kinds = FISH.filter((x) => caught[x.id]).length;
  return (
    <div className="space-y-4">
      {/* the water, the line and the float */}
      <div className="relative h-36 overflow-hidden rounded-2xl border-2 border-ink bg-gradient-to-b from-[#7fcdf5] to-[#3e8fe0]" aria-hidden>
        <span className="absolute inset-x-0 top-8 h-px bg-white/50" />
        <span className="absolute left-[20%] top-14 h-1 w-10 rounded-full bg-white/40" />
        <span className="absolute right-[18%] top-24 h-1 w-14 rounded-full bg-white/30" />
        {phase.kind !== "ready" && (
          <>
            <span className="absolute left-1/2 top-0 h-[3.25rem] w-px bg-ink/60" />
            <span className={`absolute left-1/2 top-12 -ml-2.5 block ${phase.kind === "bite" ? "farm-bite" : "farm-bob"}`}>
              <span className="block size-5 rounded-full border-2 border-ink bg-[linear-gradient(#e0453a_50%,#fff_50%)]" />
            </span>
          </>
        )}
        {phase.kind === "caught" && <span className="card-in absolute bottom-3 left-1/2 -ml-6 text-5xl">{phase.fish.emoji}</span>}
        {phase.kind === "bite" && <span className="absolute right-3 top-2 rounded-full border-2 border-ink bg-sun px-2 text-sm font-extrabold text-ink">Cá cắn câu!</span>}
      </div>

      <div role="status" aria-live="polite" className="min-h-6">
        {phase.kind === "ready" && <p>Thả câu, chờ cá cắn rồi <strong>nghe</strong> từ tiếng Anh và chọn đúng chữ để kéo cá lên.</p>}
        {phase.kind === "wait" && <p className="font-semibold">Đang chờ cá cắn câu…</p>}
        {phase.kind === "bite" && <p className="font-semibold">Nghe kỹ: từ nào vừa được đọc?</p>}
        {phase.kind === "caught" && (
          <div className="space-y-1">
            <p className="text-lg font-extrabold">
              Câu được {phase.fish.emoji} <span lang="en">{phase.fish.en}</span> · {phase.fish.vi}! +{phase.fish.xp} XP
              {phase.first && <span className="ml-2 rounded-full bg-tangerine px-2 py-0.5 align-middle text-xs text-white">Mới! vào sổ tay</span>}
            </p>
            <p className="flex flex-wrap items-center gap-2 text-ink-soft">
              Từ vừa nghe: <strong lang="en" className="text-ink">{phase.cast.word}</strong> · {phase.cast.meaning}
              <SayButton text={phase.cast.word} label={`Nghe lại ${phase.cast.word}`} />
            </p>
          </div>
        )}
        {phase.kind === "lost" && (
          <div className="space-y-1">
            <p className="font-bold">Cá sổng mất rồi!</p>
            <p className="flex flex-wrap items-center gap-2">
              Từ được đọc là <strong lang="en">{phase.cast.word}</strong> ({phase.cast.meaning}), không phải <span lang="en">{phase.picked}</span>.
              <SayButton text={phase.cast.word} label={`Nghe lại ${phase.cast.word}`} />
            </p>
          </div>
        )}
      </div>

      {phase.kind === "bite" && (
        <>
          <button type="button" onClick={() => speak(phase.cast.word)} className="btn btn-ghost min-h-10 bg-card px-3 py-1.5 text-sm">
            <Headphones className="size-4" aria-hidden /> Nghe lại
          </button>
          <ul className="grid gap-2 sm:grid-cols-2">
            {phase.cast.options.map((o) => (
              <li key={o}>
                <button type="button" lang="en" onClick={() => pick(o)} className="min-h-12 w-full rounded-2xl border-2 border-ink bg-card px-4 py-2 text-left text-lg font-bold hover:bg-sun-soft">
                  {o}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {(phase.kind === "ready" || phase.kind === "caught" || phase.kind === "lost") && (
        <button type="button" onClick={cast} className="btn btn-primary w-full">
          {phase.kind === "ready" ? "🎣 Thả câu" : (
            <>
              <RotateCcw className="size-5" aria-hidden /> Thả câu tiếp
            </>
          )}
        </button>
      )}

      {/* the collection */}
      <div>
        <p className="text-sm font-bold">
          Bộ sưu tập: {kinds}/{FISH.length} loài
        </p>
        <ul className="mt-2 grid grid-cols-5 gap-1.5">
          {FISH.map((x) => {
            const n = caught[x.id] ?? 0;
            const f = fishById(x.id)!;
            return (
              <li key={x.id} title={n ? `${f.en} · ${f.vi}` : "Chưa câu được"} className={`grid aspect-square place-items-center rounded-xl border-2 border-ink text-2xl ${n ? "bg-card" : "bg-ink/10"}`}>
                <span aria-hidden className={n ? "" : "opacity-30 grayscale"}>
                  {n ? f.emoji : "❔"}
                </span>
                <span className="sr-only">{n ? `${f.en}, ${f.vi}: ${n} con` : "Chưa câu được"}</span>
                {n > 0 && <span aria-hidden className="-mt-1 text-[10px] font-bold leading-none tabular-nums">×{n}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
