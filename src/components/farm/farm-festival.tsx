"use client";

/**
 * A Winter Festival gift, opened: the word or line of the season inside (read aloud on a tap), the question on
 * its meaning for a little more, and how many of the day's gifts are found.
 */
import { useState } from "react";
import { FESTIVAL } from "@/content/festival";
import { giftOptions, giftWord, type GiftDay } from "@/lib/farm-festival";
import { speak } from "@/lib/speech";

export function GiftCard({ day, k, gifts, onAnswer }: { day: string; k: number; gifts: GiftDay; onAnswer: (pick: string) => void }) {
  const w = giftWord(day, k);
  const got = gifts.got[k];
  const [picked, setPicked] = useState<string | null>(null);
  const shown = got === "right" || got === "wrong";
  const found = Object.keys(gifts.got).length;
  return (
    <div className="space-y-3">
      {/* the gift, unwrapped */}
      <div
        className="relative grid place-items-center gap-1 overflow-hidden rounded-2xl border-2 border-ink px-4 pb-4 pt-5 text-center text-white short:pb-2 short:pt-2"
        style={{ background: "radial-gradient(circle at 50% 30%, #2f6fd0, #173a7a 70%)" }}
      >
        {/* snow, falling for ever behind the word */}
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1.5px)", backgroundSize: "22px 22px" }} />
        <span aria-hidden className="relative text-5xl motion-safe:animate-[bounce_1.6s_ease-in-out_2] short:text-3xl">{w.emoji}</span>
        <p lang="en" className="relative flex min-h-16 items-center font-display text-2xl font-bold leading-tight short:min-h-0 short:text-xl">
          {w.en}
        </p>
        <button type="button" onClick={() => speak(w.en)} className="relative min-h-10 rounded-full border-2 border-white/80 bg-white/15 px-3 text-sm font-bold">
          🔊 <span lang="en">Listen</span> · Nghe
        </button>
      </div>

      {/* what it means: for a little more, never needed */}
      <fieldset className="rounded-xl border-2 border-ink/20 bg-card p-3">
        <legend className="px-1 text-sm font-bold">
          ❓ <span lang="en">What does it mean?</span> <span className="font-semibold text-ink-soft">· Nghĩa là gì?</span>
        </legend>
        <div className="mt-1 grid gap-1.5">
          {giftOptions(w).map((o) => {
            const right = o === w.vi;
            const mine = picked === o;
            return (
              <button
                key={o}
                type="button"
                disabled={shown}
                onClick={() => {
                  setPicked(o);
                  onAnswer(o);
                }}
                className={`min-h-11 rounded-xl border-2 px-3 py-1.5 text-left text-sm font-semibold leading-tight transition-colors ${
                  shown && right ? "border-[#2f7a3a] bg-[#e3f6e6]" : shown && mine ? "border-[#c9302c] bg-[#fdeceb]" : "border-ink/25 bg-white hover:border-ink"
                }`}
              >
                {o}
                {shown && right && <span aria-label="đúng"> ✓</span>}
                {shown && mine && !right && <span aria-label="sai"> ✗</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-2 min-h-5 text-sm font-semibold" role="status">
          {got === "right" ? (
            <span className="text-[#2f7a3a]">
              ✓ <span lang="en">Right!</span> +{FESTIVAL.right} xu
            </span>
          ) : got === "wrong" ? (
            <span className="text-ink-soft">Chưa đúng. Nghĩa đúng có dấu ✓.</span>
          ) : (
            <span className="text-ink-soft">Đúng được thêm +{FESTIVAL.right} xu (không bắt buộc).</span>
          )}
        </p>
      </fieldset>

      {/* the day's gifts found */}
      <p className="flex items-center justify-center gap-2 text-sm">
        <span aria-hidden className="flex gap-1 text-lg">
          {Array.from({ length: FESTIVAL.gifts }, (_, n) => (
            <span key={n} className={n < found ? "" : "opacity-30 grayscale"}>
              🎁
            </span>
          ))}
        </span>
        <span className="font-semibold">
          {found < FESTIVAL.gifts ? (
            <>
              <span lang="en">
                {found} of {FESTIVAL.gifts} gifts found today
              </span>{" "}
              <span className="text-ink-soft">· tìm đủ {FESTIVAL.gifts} được thưởng +{FESTIVAL.all} xu</span>
            </>
          ) : (
            <>
              <span lang="en">All gifts found!</span> <span className="text-ink-soft">· mai có quà mới</span>
            </>
          )}
        </span>
      </p>
    </div>
  );
}
