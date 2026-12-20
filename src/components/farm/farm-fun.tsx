"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Gift, Headphones, RotateCcw, X } from "lucide-react";
import { FISH, QUEST_CHEST, QUEST_TEXT, fishById, type Fish } from "@/content/farm";
import type { QuestDay } from "@/lib/farm";
import { makeCast, rollFish, type Cast } from "@/lib/farm-quests";
import { FIGHT_MS, type FishTrip } from "@/lib/farm-fishing";
import { fishSprites } from "./pixel-art";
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
  office: "Vào Dev Office ở phía bắc, mở Inbox và chọn câu trả lời đúng.",
  meeting: "Vào Dev Office, mở Meeting: nghe chọn từ còn thiếu, hoặc đọc to câu trả lời.",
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
        <p className="rounded-full border-2 border-ink bg-sun-soft px-3 py-1 text-sm font-bold" title="Mỗi ngày có 1 câu tiếng Anh đúng là giữ chuỗi">
          🔥 {streak} ngày học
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
              ? "Đã mở hôm nay. Mai có 3 việc mới nhé!"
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
export function FishingPanel({ pool, caught, best = {}, onCatch, onMiss }: { pool: { w: string; m: string }[]; caught: Record<string, number>; best?: Record<string, number>; onCatch: (fish: Fish, word: string) => void; onMiss: (word: string) => void }) {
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
      onCatch(fish, phase.cast.word);
    } else {
      play("wrong");
      setPhase({ kind: "lost", cast: phase.cast, picked: o });
      speak(phase.cast.word);
      onMiss(phase.cast.word);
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
        {phase.kind === "caught" && (
          <span className="card-in absolute bottom-3 left-1/2 -translate-x-1/2">
            <FishIcon id={phase.fish.id} scale={4} />
          </span>
        )}
        {phase.kind === "bite" && <span className="absolute right-3 top-2 rounded-full border-2 border-ink bg-sun px-2 text-sm font-extrabold text-ink">Cá cắn câu!</span>}
      </div>

      <div role="status" aria-live="polite" className="min-h-6">
        {phase.kind === "ready" && <p>Thả câu, chờ cá cắn rồi <strong>nghe</strong> từ tiếng Anh và chọn đúng chữ để kéo cá lên.</p>}
        {phase.kind === "wait" && <p className="font-semibold">Đang chờ cá cắn câu…</p>}
        {phase.kind === "bite" && <p className="font-semibold">Nghe kỹ: từ nào vừa được đọc?</p>}
        {phase.kind === "caught" && (
          <div className="space-y-1">
            <p className="text-lg font-extrabold">
              Câu được <span lang="en">{phase.fish.en}</span> · {phase.fish.vi}! +{phase.fish.xp} XP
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
              <li key={x.id} title={n ? `${f.en} · ${f.vi}${best[f.id] ? ` · kỷ lục ${best[f.id]} cm` : ""}` : "Chưa câu được"} className={`grid aspect-square place-items-center rounded-xl border-2 border-ink text-2xl ${n ? "bg-card" : "bg-ink/10"}`}>
                {n ? <FishIcon id={f.id} scale={2} /> : <span aria-hidden className="opacity-30 grayscale">❔</span>}
                <span className="sr-only">{n ? `${f.en}, ${f.vi}: ${n} con${best[f.id] ? `, kỷ lục ${best[f.id]} cm` : ""}` : "Chưa câu được"}</span>
                {n > 0 && <span aria-hidden className="-mt-1 text-[10px] font-bold leading-none tabular-nums">×{n}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** A catch's pixel sprite, scaled up by whole pixels. */
export function FishIcon({ id, scale = 3 }: { id: string; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const c = ref.current;
    const img = fishSprites()[id];
    if (!c || !img) return;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    setSize({ w: img.width, h: img.height });
  }, [id]);
  return <canvas ref={ref} aria-hidden className="block" style={{ imageRendering: "pixelated", width: size ? size.w * scale : 0, height: size ? size.h * scale : 0 }} />;
}

/**
 * The card over the map while a trip to the jetty needs the player: a fish on the line (hear the word and pick
 * it before the line gives; keys 1 to 4 pick, R hears it again), then what came of it.
 */
export function FishCard({ trip, kinds, onPick, onAgain, onClose }: { trip: FishTrip; kinds: number; onPick: (word: string) => void; onAgain: () => void; onClose: () => void }) {
  const line = useRef<HTMLDivElement>(null);
  const hooked = trip.phase === "hooked" && trip.cast;
  // the line's strength running out, from where it stands now
  useEffect(() => {
    const el = line.current;
    if (!el || trip.phase !== "hooked" || !trip.ends) return;
    const left = Math.max(0, trip.ends - performance.now());
    const a = el.animate([{ transform: `scaleX(${left / FIGHT_MS})` }, { transform: "scaleX(0)" }], { duration: left, fill: "forwards" });
    return () => a.cancel();
  }, [trip.phase, trip.ends]);
  useEffect(() => {
    if (!hooked) return;
    const opts = trip.cast!.options;
    const word = trip.cast!.word;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) {
        e.preventDefault();
        onPick(opts[n - 1]);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        speak(word);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hooked, trip.cast, onPick]);

  if (trip.phase === "hooked" && trip.cast) {
    const c = trip.cast;
    return (
      <section aria-label="Cá cắn câu: nghe và chọn đúng từ" className="card-in pointer-events-auto w-full max-w-md rounded-2xl border-[2.5px] border-ink bg-card p-3 shadow-[0_4px_0_0_var(--color-ink)]">
        <div className="flex items-center gap-2">
          <p className="flex-1 font-display text-lg font-bold leading-tight">🐟 Cá đang giãy! Nghe rồi chọn đúng từ</p>
          <button type="button" onClick={() => speak(c.word)} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border-2 border-ink bg-sun px-3 text-sm font-bold" title="Nghe lại (R)">
            <Headphones className="size-4" aria-hidden /> Nghe lại
          </button>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-ink/10" aria-hidden>
          <div ref={line} className="h-full origin-left bg-[linear-gradient(90deg,#e0453a,#ffd23f_40%,#3fae5c)]" />
        </div>
        <p className="mt-1 text-xs font-semibold text-ink-soft">Chọn càng nhanh cá càng to. Dây đứt khi thanh cạn.</p>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {c.options.map((o, k) => (
            <li key={o}>
              <button type="button" lang="en" onClick={() => onPick(o)} className="flex min-h-12 w-full items-center gap-2 rounded-xl border-2 border-ink bg-card px-2.5 py-1.5 text-left text-base font-bold hover:bg-sun-soft sm:text-lg">
                <kbd className="hidden size-6 shrink-0 place-items-center rounded-md border-2 border-ink/30 text-xs sm:grid" aria-hidden>
                  {k + 1}
                </kbd>
                <span className="min-w-0 break-words">{o}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if ((trip.phase === "show" && trip.fish) || trip.phase === "lost") {
    const c = trip.cast;
    return (
      <section aria-label={trip.phase === "show" ? "Câu được cá" : "Cá sổng mất"} className="card-in pointer-events-auto relative w-full max-w-md rounded-2xl border-[2.5px] border-ink bg-card p-3 pr-11 shadow-[0_4px_0_0_var(--color-ink)]">
        <button type="button" onClick={onClose} aria-label="Đóng" className="absolute right-2 top-2 grid size-8 place-items-center rounded-full border-2 border-ink/30 hover:bg-sun-soft">
          <X className="size-4" aria-hidden />
        </button>
        {trip.phase === "show" && trip.fish ? (
          <div className="flex items-center gap-3">
            <div className="grid size-20 shrink-0 place-items-center rounded-xl border-2 border-ink bg-[#bfe6ff]">
              <FishIcon id={trip.fish.id} scale={4} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold leading-tight">
                <span lang="en">{trip.fish.en}</span> · {trip.fish.vi}
              </p>
              <p className="text-sm font-bold">
                {trip.size} cm · +{trip.fish.xp} XP
              </p>
              <p className="mt-1 flex flex-wrap gap-1">
                {trip.first && <span className="rounded-full bg-tangerine px-2 py-0.5 text-xs font-bold text-white">Loài mới! · {kinds} loài</span>}
                {trip.record && <span className="rounded-full bg-sun px-2 py-0.5 text-xs font-bold">🏆 Kỷ lục mới!</span>}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p className="font-display text-lg font-bold">💨 Cá sổng mất rồi!</p>
            <p className="text-sm">
              {trip.why === "slow" ? "Phao chìm mà chưa giật cần kịp. Lần sau thấy phao chìm thì bấm ngay nhé." : trip.why === "time" ? "Để lâu quá nên dây đứt." : null}
              {trip.why === "wrong" && trip.picked && (
                <>
                  Bạn chọn <span lang="en" className="font-bold">{trip.picked}</span>, nhưng từ được đọc là:
                </>
              )}
            </p>
          </div>
        )}
        {c && (
          <p className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-ink/5 px-2 py-1 text-sm">
            {trip.phase === "show" ? "Từ vừa nghe:" : trip.why === "time" ? "Từ được đọc là:" : null}
            <strong lang="en" className="text-base">{c.word}</strong> · {c.meaning}
            <SayButton text={c.word} label={`Nghe lại ${c.word}`} />
          </p>
        )}
        <button type="button" onClick={onAgain} className="btn btn-primary mt-2 min-h-10 w-full py-1.5 text-sm">
          🎣 Thả câu tiếp <kbd className="ml-1 hidden rounded border border-ink/40 bg-card/60 px-1 text-xs font-bold text-ink sm:inline">E</kbd>
        </button>
      </section>
    );
  }
  return null;
}
