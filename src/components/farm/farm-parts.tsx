"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Coins, Droplets, Lock, Plus, Volume2, X } from "lucide-react";
import { ITEMS, animalById, cropById } from "@/content/farm";
import { growth, orderText, penStage, plotStage, type FarmState, type OrderSlot, type Pen, type Plot } from "@/lib/farm";
import { speak } from "@/lib/speech";

/** "45 giây", "12 phút", "2 giờ 5 phút" */
export function timeLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s} giây`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} giờ ${m % 60} phút` : `${h} giờ`;
}

/** An English word or sentence that reads itself aloud. */
export function SayButton({ text, label, className = "" }: { text: string; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      aria-label={label ?? `Nghe: ${text}`}
      className={`grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-card hover:bg-sun-soft ${className}`}
    >
      <Volume2 className="size-4" aria-hidden />
    </button>
  );
}

/** A modal on the native <dialog>: Esc and a click on the backdrop close it, focus stays inside. */
/** a dialog; wide ones (long lists, shown two to a row on a big screen) take more of a wide screen */
export function Modal({ open, onClose, title, wide, children }: { open: boolean; onClose: () => void; title: string; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  /** whether the page wants it open, for telling its own closing from the browser's */
  const wanted = useRef(open);
  useEffect(() => {
    wanted.current = open;
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  // while open the page behind stays still, so a scroll that runs past the dialog's end does not move it
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = was;
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      // Esc closes at once. The close event can arrive late, after the page has closed this dialog itself or
      // opened it (or another) again, so it is heeded only while the page still wants this one open.
      onCancel={onClose}
      onClose={() => {
        if (wanted.current && !ref.current?.open) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={title}
      className={`m-auto max-h-[90dvh] ${wide ? "w-[min(48rem,calc(100vw-2rem))]" : "w-[min(34rem,calc(100vw-2rem))]"} overflow-hidden rounded-[1.5rem] border-[2.5px] border-ink bg-card p-0 text-ink shadow-[0_6px_0_0_var(--color-ink)] backdrop:bg-ink/45`}
    >
      {/* the title and the close button stay put at the top; only what is under them scrolls */}
      {open && (
        <div className="flex max-h-[calc(90dvh-5px)] flex-col">
          {/* on a short screen (a phone held sideways) the title takes one line, to leave the room to what is under it */}
          <div className="flex shrink-0 items-start justify-between gap-4 border-b-2 border-ink/10 px-5 pb-3 pt-5 sm:px-6 sm:pt-6 short:items-center short:pb-2 short:pt-2.5">
            {/* "English · Tiếng Việt": the Vietnamese smaller after it */}
            <h2 className="font-display text-2xl font-bold short:text-xl">
              {title.split(" · ")[0]}
              {title.includes(" · ") && <span className="block text-sm font-semibold text-ink-soft short:ml-2 short:inline">{title.split(" · ").slice(1).join(" · ")}</span>}
            </h2>
            <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink hover:bg-sun-soft short:size-9">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-4 sm:px-6 sm:pb-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}

function Bar({ value, tone }: { value: number; tone: string }) {
  return (
    <span className="block h-2.5 w-full overflow-hidden rounded-full border-2 border-ink bg-card" aria-hidden>
      <span className={`block h-full ${tone} transition-[width] duration-1000 ease-linear`} style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

/** One plot of the field: empty soil to sow, a crop growing (with its watering), or a crop to harvest. */
export function PlotTile({ plot, now, onTap, onWater }: { plot: Plot; now: number; onTap: () => void; onWater: () => void }) {
  const stage = plotStage(plot, now);
  const crop = plot.crop ? cropById(plot.crop) : undefined;
  const g = growth(plot, now);
  const label =
    stage === "empty" ? "Ô đất trống, bấm để gieo hạt" : stage === "ready" ? `${crop!.vi} (${crop!.en}) đã chín, bấm để thu hoạch` : `${crop!.vi} (${crop!.en}) đang lớn, còn ${timeLeft(plot.readyAt - now)}`;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onTap}
        disabled={stage === "growing"}
        aria-label={label}
        className={`group flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl border-[2.5px] border-ink p-2 shadow-[0_4px_0_0_var(--color-ink)] transition-transform enabled:hover:-translate-y-0.5 enabled:active:translate-y-0.5 disabled:cursor-default ${
          stage === "ready" ? "bg-[#a8d672]" : "bg-[#c98d5b]"
        } ${stage === "empty" ? "bg-[repeating-linear-gradient(0deg,#c98d5b_0_10px,#bd8050_10px_20px)]" : ""}`}
      >
        {stage === "empty" && (
          <span className="flex flex-col items-center text-card">
            <Plus className="size-7" strokeWidth={3} aria-hidden />
            <span className="text-xs font-bold sm:text-sm">Gieo hạt</span>
          </span>
        )}
        {stage === "growing" && (
          <>
            <span className="text-3xl sm:text-4xl" aria-hidden>{g < 0.5 ? "🌱" : "🌿"}</span>
            <span className="text-[0.7rem] font-bold text-card sm:text-xs">{timeLeft(plot.readyAt - now)}</span>
            <span className="w-4/5"><Bar value={g} tone={plot.watered ? "bg-sky-deep" : "bg-leaf"} /></span>
          </>
        )}
        {stage === "ready" && (
          <>
            <span className="animate-bounce text-4xl sm:text-5xl" aria-hidden>{crop!.emoji}</span>
            <span className="whitespace-nowrap rounded-full border-2 border-ink bg-sun px-1.5 text-[0.7rem] font-extrabold">Thu hoạch</span>
          </>
        )}
      </button>
      {stage === "growing" && !plot.watered && (
        <button
          type="button"
          onClick={onWater}
          aria-label={`Tưới ${crop!.vi}: trả lời một từ để cây chín sớm hơn`}
          className="absolute -right-1.5 -top-1.5 grid size-9 place-items-center rounded-full border-2 border-ink bg-sky-deep shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sky"
        >
          <Droplets className="size-4" aria-hidden />
        </button>
      )}
      {stage === "growing" && plot.watered && (
        <span className="absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full border-2 border-ink bg-sky text-xs" title="Đã tưới" aria-hidden>
          💧
        </span>
      )}
    </div>
  );
}

/** One pen: empty, an animal waiting for food, making its product, or a product to collect. */
export function PenTile({ pen, now, barn, onTap }: { pen: Pen; now: number; barn: FarmState["barn"]; onTap: () => void }) {
  const stage = penStage(pen, now);
  const a = pen.animal ? animalById(pen.animal) : undefined;
  const food = a ? ITEMS[a.eats] : undefined;
  const product = a ? ITEMS[a.gives] : undefined;
  const hasFood = !!a && (barn[a.eats] ?? 0) > 0;
  const total = a ? a.produceMinutes * 60_000 : 1;
  const label =
    stage === "empty"
      ? pen.water
        ? "Ao cá trống, bấm để thả cá giống"
        : "Chuồng trống, bấm để mua vật nuôi"
      : stage === "hungry"
        ? hasFood
          ? `${a!.vi} (${a!.en}) đang đói, bấm để cho ăn 1 ${food!.vi}`
          : `${a!.vi} (${a!.en}) đang đói, cần ${food!.vi}: hãy trồng thêm`
        : stage === "producing"
          ? `${a!.vi} đang làm ra ${product!.vi}, còn ${timeLeft(pen.readyAt! - now)}`
          : pen.water
            ? `${product!.vi} đã lớn, bấm để kéo lưới`
            : `${product!.vi} đã sẵn sàng, bấm để thu`;
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={stage === "producing" || (stage === "hungry" && !hasFood)}
      aria-label={label}
      className={`flex min-h-36 w-full flex-col items-center justify-center gap-1 rounded-2xl border-[2.5px] border-dashed border-ink p-3 transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-default ${pen.water ? "bg-[#cdeaf8]" : "bg-[#dff3c8]"}`}
    >
      {stage === "empty" && (
        <span className="flex flex-col items-center text-ink-soft">
          <Plus className="size-7" strokeWidth={3} aria-hidden />
          <span className="text-sm font-bold">{pen.water ? "Thả cá giống" : "Mua vật nuôi"}</span>
        </span>
      )}
      {a && (
        <>
          <span className={`text-4xl ${stage === "hungry" ? "grayscale-[40%]" : ""}`} aria-hidden>{a.emoji}</span>
          <span className="text-sm font-bold">
            {a.en} <span className="font-semibold text-ink-soft">· {a.vi}</span>
          </span>
        </>
      )}
      {stage === "hungry" && (
        <span className={`rounded-full border-2 border-ink px-2 py-0.5 text-xs font-bold ${hasFood ? "bg-sun" : "bg-card text-ink-soft"}`}>
          {hasFood ? `Cho ăn 1 ${food!.emoji}` : `Cần ${food!.emoji} ${food!.vi}`}
        </span>
      )}
      {stage === "producing" && (
        <span className="flex w-4/5 flex-col items-center gap-1">
          <span className="text-xs font-semibold">{product!.emoji} còn {timeLeft(pen.readyAt! - now)}</span>
          <Bar value={1 - (pen.readyAt! - now) / total} tone="bg-tangerine" />
        </span>
      )}
      {stage === "ready" && (
        <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-xs font-extrabold">
          <span className="animate-bounce text-lg" aria-hidden>{product!.emoji}</span> {pen.water ? "Kéo lưới" : "Thu"}
        </span>
      )}
    </button>
  );
}

/** An order on the board: the message in English (hear it, or open its meaning), the goods, the pay. */
export function OrderCard({ slot, now, barn, onDeliver, onDiscard }: { slot: OrderSlot; now: number; barn: FarmState["barn"]; onDeliver: () => void; onDiscard: () => void }) {
  const [showVi, setShowVi] = useState(false);
  if (!slot.order)
    return (
      <li className="flex min-h-24 items-center justify-center rounded-2xl border-[2.5px] border-dashed border-ink/40 p-4 text-center text-sm font-semibold text-ink-soft">
        Đơn mới đến sau {timeLeft(slot.arrivesAt - now)}
      </li>
    );
  const o = slot.order;
  const t = orderText(o);
  const ready = o.lines.every((l) => (barn[l.item] ?? 0) >= l.qty);
  return (
    <li className="rounded-2xl border-[2.5px] border-ink bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="min-w-0 text-sm font-bold text-ink-soft">{t.from}</p>
        <p className="whitespace-nowrap rounded-full bg-sun-soft px-2 py-0.5 text-sm font-extrabold">
          +{o.coins} xu · +{o.xp} XP
        </p>
      </div>
      <div className="mt-2 flex items-start gap-2">
        <p lang="en" className="flex-1 font-semibold leading-snug">{t.en}</p>
        <SayButton text={t.en} label="Nghe đơn hàng" />
      </div>
      <button type="button" onClick={() => setShowVi(!showVi)} aria-expanded={showVi} className="mt-1 min-h-9 text-sm font-semibold underline underline-offset-4">
        {showVi ? "Ẩn nghĩa" : "Xem nghĩa"}
      </button>
      {showVi && <p className="text-sm text-ink-soft">{t.vi}</p>}
      <ul className="mt-2 flex flex-wrap gap-2">
        {o.lines.map((l) => {
          const have = barn[l.item] ?? 0;
          const ok = have >= l.qty;
          return (
            <li key={l.item} className={`flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-sm font-bold ${ok ? "border-leaf bg-leaf-soft" : "border-ink/30 bg-card"}`}>
              <span aria-hidden>{ITEMS[l.item].emoji}</span>
              {Math.min(have, l.qty)}/{l.qty}
              <span className="sr-only"> {ITEMS[l.item].vi}</span>
              {ok && <Check className="size-3.5 text-leaf" strokeWidth={3} aria-hidden />}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onDeliver} disabled={!ready} className="btn btn-primary min-h-10 flex-1 px-4 py-1.5 text-sm disabled:opacity-50">
          {ready ? "Giao hàng" : "Chưa đủ hàng"}
        </button>
        <button type="button" onClick={onDiscard} className="btn btn-ghost min-h-10 px-3 py-1.5 text-sm" aria-label={`Bỏ đơn của ${t.from}`}>
          Bỏ
        </button>
      </div>
    </li>
  );
}

/** A shop row: icon, names, price, and its button (locked below its level). */
export function ShopRow({
  emoji,
  en,
  vi,
  detail,
  cost,
  locked,
  disabled,
  action,
  onBuy,
  short = 0,
  onEarn,
}: {
  emoji: string;
  en: string;
  vi: string;
  detail?: string;
  cost: number;
  locked?: number;
  disabled?: boolean;
  action: string;
  onBuy: () => void;
  /** points missing to buy it; with onEarn, the row offers to earn them instead of a dead button */
  short?: number;
  onEarn?: () => void;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-2xl border-2 border-ink bg-card p-3">
      {/* the picture; the names with their sound across the top; under them what it does, and the button */}
      <span className={`row-span-2 self-start text-3xl leading-none ${locked ? "grayscale" : ""}`} aria-hidden>
        {emoji}
      </span>
      <span className="col-span-2 flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 font-bold leading-tight">
          <span lang="en">{en}</span> <span className="font-semibold text-ink-soft">· {vi}</span>
        </span>
        {!locked && <SayButton text={en} className="size-8" />}
      </span>
      {locked ? (
        <span className="col-start-3 row-start-2 flex shrink-0 items-center gap-1 rounded-full border-2 border-ink/30 px-2.5 py-1 text-sm font-semibold text-ink-soft">
          <Lock className="size-3.5" aria-hidden /> Cấp {locked}
        </span>
      ) : short > 0 && onEarn ? (
        <span className="col-start-3 row-start-2 flex shrink-0 items-center gap-2">
          <span className="hidden text-sm font-semibold text-ink-soft sm:inline">{cost} xu</span>
          <button type="button" onClick={onEarn} aria-label={`Còn thiếu ${short} xu để ${action.toLowerCase()} ${en}. Kiếm xu ngay`} className="btn btn-ghost min-h-10 bg-sun px-3 py-1.5 text-sm">
            <Coins className="size-4" aria-hidden /> Kiếm {short} xu
          </button>
        </span>
      ) : (
        <button type="button" onClick={onBuy} disabled={disabled} className="btn btn-primary col-start-3 row-start-2 min-h-10 shrink-0 px-3 py-1.5 text-sm disabled:opacity-50">
          {action} · {cost} xu
        </button>
      )}
      <span className="col-start-2 row-start-2 text-sm leading-snug text-ink-soft">{detail}</span>
    </li>
  );
}
