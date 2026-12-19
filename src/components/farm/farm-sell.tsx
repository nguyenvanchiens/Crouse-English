"use client";

/**
 * The market stall: the barn's goods sold for coins at half their value (an order pays more, and XP too), within
 * what the farm may still pay today. Each good is named in English, in the form a sale counts it.
 */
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
          {goods.map((it) => {
            const n = barn[it.id];
            const price = sellPrice(it.id);
            const eater = ANIMALS.find((a) => a.eats === it.id);
            // the big button keeps what the orders ask for, and sells no more than today still pays for
            const spare = Math.max(0, n - (wanted[it.id] ?? 0));
            const most = Math.min(spare, Math.max(1, Math.floor(room / price)));
            const name = n === 1 ? it.en : it.plural;
            return (
              <li key={it.id} className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-2xl border-2 border-ink bg-card p-3">
                <span className="flex min-w-0 flex-1 basis-56 items-center gap-3">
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
                    {wanted[it.id] > 0 && <span className="mt-1 inline-block rounded-lg bg-tangerine-soft px-2 py-0.5 text-sm font-semibold text-ink">📋 Đơn hàng đang cần {wanted[it.id]}: giữ lại giao đơn được nhiều xu hơn</span>}
                  </span>
                  <SayButton text={`${n} ${name}`} />
                </span>
                <span className="flex shrink-0 gap-2">
                  <button type="button" disabled={room <= 0} onClick={() => onSell(it.id, 1)} className="btn btn-ghost min-h-10 px-3 py-1.5 text-sm disabled:opacity-50">
                    Bán 1 · {price} xu
                  </button>
                  {most > 1 && (
                    <button type="button" disabled={room <= 0} onClick={() => onSell(it.id, most)} className="btn btn-primary min-h-10 px-3 py-1.5 text-sm disabled:opacity-50">
                      {most === n ? "Bán hết" : most === spare ? `Bán ${most} dư` : `Bán ${most}`} · {most * price} xu
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
