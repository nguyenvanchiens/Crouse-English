"use client";

import { useState } from "react";
import { BellRing, Check, Snowflake } from "lucide-react";
import { chainToSave, FREEZE, homeOffer } from "@/lib/home-text";
import { inAppBrowser, isOwnApp } from "@/lib/in-app";
import { offerAnswered, offerFor } from "@/lib/install-prompt";
import { balance } from "@/lib/points";
import { progress } from "@/lib/progress";
import { daysStudied, type ProgressState } from "@/lib/progress-core";
import { answerReminder, nearestHour, remindHref, reminderAnswered } from "@/lib/reminder";
import { InstallOffer } from "./install-offer";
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

/** The daily reminder in the phone's calendar, asked once, at the hour the learner is here. */
function ReminderOffer() {
  const [now] = useState(() => new Date());
  const [answer, setAnswer] = useState<"set" | "no" | null>(null);
  if (answer === "no") return null;
  const hour = nearestHour(now);
  // Apple's phones and tablets take the calendar file (an iPad calls itself a Mac, but is touched); Google's calendar,
  // open to the rest, also reaches the phone from a computer
  const google = !/iPhone|iPad/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const reply = (given: "set" | "no") => {
    answerReminder();
    setAnswer(given);
    // what was pressed is gone: back to the day's card
    document.getElementById("today-title")?.focus({ preventScroll: true });
  };
  return (
    <div className="clay-soft flex flex-wrap items-center justify-end gap-x-3 gap-y-2 p-4">
      <p role="status" className="flex min-w-60 flex-1 items-start gap-2 font-medium">
        {answer === "set" ? <Check className="mt-1 size-4 shrink-0 text-leaf" strokeWidth={3.5} aria-hidden /> : <BellRing className="mt-0.5 size-5 shrink-0 text-tangerine-deep" aria-hidden />}
        <span className="text-balance">{answer === "set" ? "Lịch đã mở: bấm Lưu là xong." : `Muốn điện thoại nhắc bạn học lúc ${hour}:00?`}</span>
      </p>
      {answer === null && (
        <>
          <button type="button" onClick={() => reply("no")} className="min-h-11 px-3 font-semibold underline underline-offset-4">
            Không cần
          </button>
          <a
            href={remindHref(hour, { android: google, origin: window.location.origin, now })}
            {...(google ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            onClick={() => reply("set")}
            className="btn btn-ghost min-h-11 px-5 py-2 text-base"
          >
            Nhắc tôi
          </a>
        </>
      )}
    </div>
  );
}

/** Under the day's card, one offer at a time and the same for the whole visit; none on the day of the streak freeze, which stands under the greeting. */
export function HomeOffer({ state, today }: { state: ProgressState; today: string }) {
  const [offer] = useState(() => {
    const { userAgent, maxTouchPoints } = navigator;
    const kept = offerFor({ userAgent, touchPoints: maxTouchPoints, ownApp: isOwnApp(), days: daysStudied(state), ready: false, answered: offerAnswered() });
    return homeOffer(state, today, { askReminder: !reminderAnswered() && inAppBrowser(userAgent) === null, forgets: kept === "safari" });
  });
  if (offer === "freeze") return null;
  return offer === "reminder" ? <ReminderOffer /> : <InstallOffer />;
}
