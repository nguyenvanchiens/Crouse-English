"use client";

/**
 * The pet shop's mounts, the flying ones last: each with its picture, what it is like in English (read aloud on a tap), how much faster
 * than walking, its price, and once bought a button to ride it; with the words of riding under them.
 */
import { useEffect, useRef, useState } from "react";
import { FLY, MOUNTS, RIDE, mountById } from "@/content/mounts";
import type { FarmState } from "@/lib/farm";
import { speak } from "@/lib/speech";
import { onSheetArt, sheetArt } from "./sheet-art";

/** a mount standing, drawn sharp (nothing until the art has come) */
function MountPic({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(() => sheetArt() !== null);
  useEffect(() => onSheetArt(() => setReady(true)), []);
  useEffect(() => {
    const c = ref.current;
    const art = sheetArt();
    const img = mountById(id)?.fly ? art?.flyers[id]?.right.frames[1] : art?.mounts[id]?.right[4];
    if (!c || !img) return;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
  }, [id, ready]);
  return <canvas ref={ref} width={50} height={44} aria-hidden className="h-14 w-16 object-contain object-bottom [image-rendering:pixelated]" />;
}

export function MountShop({
  farm,
  coins,
  level,
  onBuy,
  onPick,
  onRide,
}: {
  farm: FarmState;
  coins: number;
  level: number;
  onBuy: (id: string) => void;
  onPick: (id: string) => void;
  onRide: () => void;
}) {
  const s = farm.stable;
  return (
    <section aria-labelledby="mounts-h" className="mt-5 border-t-2 border-ink/10 pt-4">
      <h3 id="mounts-h" className="font-display text-xl font-bold">
        🐴 <span lang="en">Mounts</span> <span className="text-sm font-semibold text-ink-soft">· Thú cưỡi: đi nhanh hơn khắp nông trại</span>
      </h3>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {MOUNTS.map((m) => {
          const owned = s.owned.includes(m.id);
          const locked = m.unlock > level;
          const on = s.pick === m.id;
          return (
            <li key={m.id} className={`flex h-[140px] gap-3 rounded-2xl border-2 p-2.5 ${on ? "border-ink bg-sun-soft" : "border-ink/20 bg-white"}`}>
              <div className={`grid w-16 shrink-0 place-items-center ${locked ? "opacity-40 grayscale" : ""}`}>
                <MountPic id={m.id} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="flex items-baseline gap-1.5">
                  <button type="button" onClick={() => speak(m.en)} className="font-display text-lg font-bold capitalize underline decoration-dotted underline-offset-4" lang="en">
                    {m.en}
                  </button>
                  <span className="truncate text-sm text-ink-soft">· {m.vi}</span>
                  <span className="ml-auto shrink-0 rounded-md bg-ink/5 px-1.5 text-xs font-bold tabular-nums" title={m.fly ? "Bay qua hồ, hàng rào và mái nhà" : undefined}>
                    {m.fly ? "🪽" : "⚡"} x{m.speed}
                  </span>
                </p>
                <button type="button" onClick={() => speak(m.about.en)} title={m.about.vi} className="line-clamp-3 text-left text-xs leading-4 text-ink-soft" lang="en">
                  🔊 {m.about.en}
                </button>
                <div className="mt-auto">
                  {owned ? (
                    on ? (
                      <button type="button" onClick={onRide} className="btn btn-ghost min-h-9 w-full py-1 text-sm">
                        {s.riding ? (
                          <>
                            <span lang="en">Get off</span> · Xuống
                          </>
                        ) : (
                          <>
                            <span lang="en">Get on</span> · Lên cưỡi
                          </>
                        )}
                      </button>
                    ) : (
                      <button type="button" onClick={() => onPick(m.id)} className="btn btn-ghost min-h-9 w-full py-1 text-sm">
                        <span lang="en">Ride this one</span> · Cưỡi con này
                      </button>
                    )
                  ) : locked ? (
                    <p className="flex min-h-9 items-center justify-center rounded-xl bg-ink/5 text-sm font-semibold text-ink-soft">🔒 Mở ở cấp {m.unlock}</p>
                  ) : (
                    <button type="button" onClick={() => onBuy(m.id)} title={coins < m.price ? `Thiếu ${m.price - coins} xu` : undefined} className={`btn ${coins < m.price ? "btn-ghost" : "btn-primary"} min-h-9 w-full whitespace-nowrap py-1 text-sm`}>
                      <span lang="en">Buy</span> · Mua {m.price} xu
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {/* the words of riding and of flying */}
      <ul aria-label="Từ về cưỡi và bay" className="mt-3 flex flex-wrap gap-1.5 text-sm">
        {[RIDE.on, RIDE.off, ...RIDE.words, FLY.on, FLY.off, ...FLY.words].map((w) => (
          <li key={w.en}>
            <button type="button" onClick={() => speak(w.en)} className="rounded-lg border-2 border-ink/15 bg-white px-2 py-0.5">
              <span lang="en" className="font-bold">
                {w.en}
              </span>{" "}
              <span className="text-ink-soft">· {w.vi}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-soft">Bấm nút thú cưỡi cạnh nút phóng to trên bản đồ (hoặc phím R) để lên hay xuống. Thú bay (🪽) bay qua được hồ, hàng rào và mái nhà.</p>
    </section>
  );
}
