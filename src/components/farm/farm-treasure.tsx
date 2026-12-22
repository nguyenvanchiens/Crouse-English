"use client";

/**
 * The treasure hunt's map, on old paper: the clue in English (read aloud on a tap), its Vietnamese under a toggle
 * that costs the English-only bonus, the words of place to keep, and, once dug up, what the treasure held. A chip
 * over the map brings the clue back while the hunt is on.
 */
import { useState } from "react";
import { TREASURE, type TreasureClue } from "@/content/treasure";
import type { TreasureDay } from "@/lib/farm-treasure";
import { speak } from "@/lib/speech";

export function TreasureMap({ clue, day, onVi }: { clue: TreasureClue; day: TreasureDay; onVi: () => void }) {
  const [vi, setVi] = useState(day.vi && !day.found);
  return (
    <div className="space-y-3">
      <article
        aria-labelledby="map-h"
        className="relative overflow-hidden rounded-xl border-2 border-[#7a4a28] px-4 pb-4 pt-3 shadow-[0_3px_0_0_rgba(122,74,40,0.4)]"
        style={{ background: "radial-gradient(circle at 30% 20%, #fbecc4, #efd59a 70%, #e2bf78)" }}
      >
        {/* the X where it lies, drawn on the paper's corner */}
        <span aria-hidden className="absolute -right-1 -top-2 rotate-12 font-display text-4xl font-black text-[#c9302c]/70">
          ✕
        </span>
        <h3 id="map-h" className="font-display text-lg font-bold text-[#5a3418]">
          📜 <span lang="en">Treasure map</span> <span className="text-sm font-semibold text-[#7a4a28]">· Bản đồ kho báu</span>
        </h3>
        <p lang="en" className="mt-1.5 min-h-[84px] pr-4 text-[16px] leading-7 text-[#3d2410]">
          {clue.en}
        </p>
        <div className="mt-1 flex flex-wrap gap-2">
          <button type="button" onClick={() => speak(clue.en)} className="btn btn-ghost min-h-10 bg-[#fff8e6] px-3 py-1 text-sm">
            🔊 <span lang="en">Listen</span> · Nghe
          </button>
          <button
            type="button"
            aria-expanded={vi}
            onClick={() => {
              if (!vi) onVi();
              setVi((v) => !v);
            }}
            className="btn btn-ghost min-h-10 bg-[#fff8e6] px-3 py-1 text-sm"
          >
            {vi ? "Ẩn nghĩa" : day.found ? "Xem nghĩa" : `Xem nghĩa (mất +${TREASURE.english} xu)`}
          </button>
        </div>
        {vi && <p className="mt-2 rounded-lg bg-white/60 p-2 text-sm leading-6 text-[#5a3418]">{clue.vi}</p>}
      </article>

      {/* the words of place this map teaches */}
      <p className="flex items-center gap-2 rounded-xl border-2 border-[#e0a400] bg-[#fff6d6] px-3 py-2 text-sm">
        <span aria-hidden>💡</span>
        <span className="min-w-0 flex-1">
          <span lang="en" className="font-bold">
            “{clue.key.en}”
          </span>{" "}
          <span className="text-ink-soft">= {clue.key.vi}</span>
        </span>
        <button type="button" onClick={() => speak(clue.key.en.replace(/…/g, ""))} aria-label={`Nghe: ${clue.key.en}`} className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-card">
          🔊
        </button>
      </p>

      <p className="min-h-10 text-center text-sm font-semibold" role="status">
        {day.found ? (
          <span className="text-[#2f7a3a]">
            🎉 <span lang="en">You found it!</span> Mai lại có chai thư mới ở bờ hồ.
          </span>
        ) : (
          <span className="text-ink-soft">
            Đi tới đúng chỗ trên bản đồ, khi hiện nút <b lang="en">Dig</b> thì đào. Thưởng +{TREASURE.coins} xu
            {day.vi ? "" : `, +${TREASURE.english} nếu chỉ đọc tiếng Anh`}.
          </span>
        )}
      </p>
    </div>
  );
}

/** over the map while the hunt is on: the clue, one tap away */
export function TreasureChip({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="pointer-events-auto flex min-h-10 items-center gap-1.5 rounded-full border-2 border-[#7a4a28] bg-[#fbecc4] px-3 text-sm font-bold text-[#5a3418] shadow-[0_2px_0_0_#7a4a28]"
    >
      📜 <span lang="en">Treasure map</span> <span className="font-semibold text-[#7a4a28]">· đọc lại</span>
    </button>
  );
}
