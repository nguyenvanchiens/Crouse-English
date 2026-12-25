"use client";

import { useState } from "react";
import { Check, Snowflake } from "lucide-react";
import { chainToSave, FREEZE } from "@/lib/home-text";
import { balance } from "@/lib/points";
import { progress } from "@/lib/progress";
import type { ProgressState } from "@/lib/progress-core";
import { Sentences } from "./sentences";

/**
 * On the one day a streak freeze can still save the chain: the freeze, at its price in the rewards shop. Its button is
 * gone once pressed, so `onBought` puts the focus elsewhere.
 */
export function FreezeOffer({ state, today, onBought, className }: { state: ProgressState; today: string; onBought: () => void; className: string }) {
  const [bought, setBought] = useState(false);
  const buy = () => {
    progress.buyReward(FREEZE);
    setBought(true);
    onBought();
  };
  return (
    <div className={className}>
      {chainToSave(state, today) !== null && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 short:sm:pt-0">
          <button type="button" onClick={buy} aria-describedby="freeze-what" className="btn btn-ghost min-h-11 shrink-0 gap-1.5 px-3.5 py-2 text-base">
            <Snowflake className="size-5 text-grape" aria-hidden />
            Giữ chuỗi · {FREEZE.cost} điểm
          </button>
          <p id="freeze-what" className="min-w-24 flex-1 text-[0.8125rem] font-medium leading-tight text-ink-soft min-[22rem]:text-sm">
            Thẻ đóng băng giữ chuỗi cho một ngày nghỉ.
          </p>
        </div>
      )}
      <div role="status">
        {bought && (
          <p className="flex items-start gap-1.5 text-[0.9375rem] font-medium text-ink-soft sm:text-base">
            <Check className="mt-1 size-4 shrink-0 text-leaf" strokeWidth={3.5} aria-hidden />
            <Sentences text={`Đã đổi thẻ đóng băng. Bạn còn ${balance(state.points).toLocaleString("vi-VN")} điểm.`} />
          </p>
        )}
      </div>
    </div>
  );
}
