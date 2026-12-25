"use client";

import Link from "next/link";
import { useState } from "react";
import { isOwnApp } from "@/lib/in-app";
import { answerOffer, install, offerAnswered, offerFor, offerText, useInstall } from "@/lib/install-prompt";
import { useProgress } from "@/lib/progress";
import { daysStudied } from "@/lib/progress-core";

const BUTTON = "btn btn-ghost min-h-11 px-5 py-2 text-base";
const QUIET = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

/** The offer to put Crouse on the home screen, or how to keep progress in a browser that forgets; nothing when there is none to make. */
export function InstallOffer() {
  const { state, ready } = useProgress();
  const offered = useInstall() === "ready";
  const [stage, setStage] = useState<"offer" | "asking" | "coming" | "failed" | "closed">("offer");
  if (!ready || stage === "closed") return null;

  const { userAgent, maxTouchPoints } = navigator;
  const offer =
    stage === "offer"
      ? offerFor({ userAgent, touchPoints: maxTouchPoints, ownApp: isOwnApp(), days: daysStudied(state), ready: offered, answered: offerAnswered() })
      : "install";
  if (!offer) return null;

  const close = () => {
    answerOffer();
    setStage("closed");
    // what was pressed is gone: back to the day's card
    document.getElementById("today-title")?.focus({ preventScroll: true });
  };
  const accept = async () => {
    answerOffer();
    setStage("asking");
    const outcome = await install();
    if (outcome === "dismissed") close();
    else setStage(outcome === "accepted" ? "coming" : "failed");
  };

  return (
    <div className="clay-soft flex flex-wrap items-center justify-end gap-x-5 gap-y-2 p-4">
      <p role="status" className="min-w-56 flex-1">
        {stage === "coming"
          ? "Đang cài. Xong là máy có biểu tượng Crouse, lần sau bạn mở từ đó nhé."
          : stage === "failed"
            ? "Chưa cài được từ đây. Bạn làm theo từng bước nhé."
            : offerText(offer, window.matchMedia("(pointer: coarse)").matches)}
      </p>
      {stage === "failed" && <Link href="/cai-app" className={BUTTON}>Xem cách cài</Link>}
      {(stage === "offer" || stage === "asking") && (
        <>
          {offer === "install" && <button type="button" onClick={accept} disabled={stage === "asking"} className={BUTTON}>Cài</button>}
          {offer === "safari-early" && <Link href="/cai-app#iphone" onClick={answerOffer} className={BUTTON}>Xem cách làm</Link>}
          <button type="button" onClick={close} className={offer === "safari-weekly" ? BUTTON : QUIET}>
            {offer === "safari-weekly" ? "Đã hiểu" : "Không cần"}
          </button>
        </>
      )}
    </div>
  );
}
