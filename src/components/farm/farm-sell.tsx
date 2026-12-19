"use client";

/**
 * The market stall: the barn's goods sold for coins at half their value (an order pays more, and XP too), within
 * what the farm may still pay today. Each good is named in English, in the form a sale counts it.
 */
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { ANIMALS, ITEMS, sellPrice } from "@/content/farm";
import { SayButton } from "./farm-parts";

export function SellPanel({
  barn,
  wanted,
  room,
  cap,
  onSell,
}: {
  barn: Record<string, number>;
  /** how many of each good the open orders ask for: better kept for them */
  wanted: Record<string, number>;
  /** coins the farm may still pay today */
  room: number;
  cap: number;
  onSell: (item: string, n: number) => void;
}) {
  const goods = Object.values(ITEMS).filter((it) => (barn[it.id] ?? 0) > 0);
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        Sạp chợ mua nông sản bằng nửa giá trị. Giao đơn hàng được nhiều xu hơn và có thêm XP, nên món nào khách đang đặt thì để dành giao.
      </p>
      <p className={`rounded-xl border-2 border-ink px-4 py-2 text-sm font-semibold ${room > 0 ? "bg-leaf-soft" : "bg-sun-soft"}`} role="status">
        {room > 0 ? `Hôm nay nông trại còn trả được ${room}/${cap} xu (đơn hàng và bán hàng cộng chung).` : `Hôm nay đã nhận đủ ${cap} xu từ nông trại. Mai bán tiếp nhé, hàng vẫn để trong kho.`}
      </p>
      {goods.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-ink/40 p-4 text-center text-ink-soft">Kho đang trống: thu hoạch, thu sản phẩm hoặc hái quả rồi mang ra đây bán.</p>
      ) : (
        <ul className="space-y-2">
          {goods.map((it) => (
            <SellRow key={it.id} item={it.id} n={barn[it.id]} wanted={wanted[it.id] ?? 0} room={room} onSell={onSell} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** one good at the stall: any number of it, typed or stepped, or all of it; never more than today still pays for */
function SellRow({ item, n, wanted, room, onSell }: { item: string; n: number; wanted: number; room: number; onSell: (item: string, n: number) => void }) {
  const it = ITEMS[item];
  const price = sellPrice(item);
  const eater = ANIMALS.find((a) => a.eats === item);
  const name = n === 1 ? it.en : it.plural;
  // past what today still pays for, a sale would give goods away for nothing
  const limit = Math.min(n, Math.max(1, Math.floor(room / price)));
  // it starts on what the orders leave over (or one), and a typed number may be half-written
  const [draft, setDraft] = useState<string | null>(null);
  const start = Math.max(1, Math.min(limit, n - wanted));
  const typed = draft === null ? start : Number.parseInt(draft, 10);
  const qty = Number.isFinite(typed) ? Math.min(limit, Math.max(0, typed)) : 0;
  const closed = room <= 0;
  const sell = (q: number) => {
    if (closed || q < 1) return;
    onSell(item, q);
    setDraft(null);
  };
  const step = (d: number) => setDraft(String(Math.min(limit, Math.max(1, (qty || 0) + d))));
  return (
    <li className="rounded-2xl border-2 border-ink bg-card p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="text-3xl" aria-hidden>
          {it.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">
            <span lang="en">
              {n} {name}
            </span>{" "}
            <span className="font-semibold text-ink-soft">· {it.vi}</span>
          </span>
          <span className="block text-sm text-ink-soft">
            {price} xu một {it.vi.split(" ")[0]}
            {eater ? ` · ${eater.emoji} ${eater.vi} ăn món này` : ""}
          </span>
          {wanted > 0 && (
            <span className="mt-1 inline-block rounded-lg bg-tangerine-soft px-2 py-0.5 text-sm font-semibold text-ink">
              📋 Đơn hàng đang cần {wanted}: giữ lại giao đơn được nhiều xu hơn
            </span>
          )}
        </span>
        <SayButton text={`${n} ${name}`} />
      </div>
      <form
        className="mt-3 flex flex-wrap items-center justify-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          sell(qty);
        }}
      >
        <span className="flex items-center rounded-full border-2 border-ink bg-sky">
          <button type="button" disabled={closed || qty <= 1} onClick={() => step(-1)} aria-label={`Bớt một ${it.vi}`} className="grid size-10 place-items-center rounded-full disabled:opacity-40">
            <Minus className="size-4" aria-hidden />
          </button>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={limit}
            value={draft ?? String(start)}
            disabled={closed}
            onChange={(e) => setDraft(Number.parseInt(e.target.value, 10) > limit ? String(limit) : e.target.value)}
            onBlur={() => setDraft(String(Math.max(1, qty)))}
            onFocus={(e) => e.target.select()}
            aria-label={`Số ${it.vi} muốn bán (tối đa ${limit})`}
            className="w-14 bg-transparent text-center font-bold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button type="button" disabled={closed || qty >= limit} onClick={() => step(1)} aria-label={`Thêm một ${it.vi}`} className="grid size-10 place-items-center rounded-full disabled:opacity-40">
            <Plus className="size-4" aria-hidden />
          </button>
        </span>
        <button type="submit" disabled={closed || qty < 1} className="btn btn-primary min-h-10 px-3 py-1.5 text-sm disabled:opacity-50">
          Bán {qty || ""} · {qty * price} xu
        </button>
        {n > 1 && (
          <button type="button" disabled={closed} onClick={() => sell(limit)} className="btn btn-ghost min-h-10 px-3 py-1.5 text-sm disabled:opacity-50">
            {limit === n ? `Bán tất ${n}` : `Bán tối đa ${limit}`} · {limit * price} xu
          </button>
        )}
      </form>
      {!closed && limit < n && <p className="mt-2 text-right text-xs font-semibold text-ink-soft">Hôm nay chỉ còn nhận {room} xu, nên bán được tối đa {limit}.</p>}
    </li>
  );
}
