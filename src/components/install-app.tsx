"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Download, Smartphone } from "lucide-react";
import { install, useInstall } from "@/lib/install-prompt";

/** The browser's own way to install, where it offers one, and what became of it; `children` where it offers none. */
export function InstallButton({ children }: { children: ReactNode }) {
  const state = useInstall();
  const offered = state === "ready" || state === "asking";
  return (
    // the height of the button, so that nothing below moves when the browser's offer comes
    <div role="status" className="flex min-h-14 items-center font-semibold">
      {offered && (
        <button type="button" className="btn btn-primary" onClick={() => void install()} disabled={state === "asking"}>
          <Download className="size-5" aria-hidden />
          Cài app
        </button>
      )}
      {state === "installing" && <p>Đang cài. Lát nữa có biểu tượng Crouse trên màn hình chính.</p>}
      {state === "installed" && <p>Máy này đã cài app rồi. Mở Crouse từ màn hình chính nhé.</p>}
      {state === "none" && children}
    </div>
  );
}

/** The app on the home screen, for a page about something else: the button, or the way to the steps. Not in the app itself. */
export function InstallApp() {
  return (
    <section aria-labelledby="install-app" className="clay p-6 sm:p-8 [@media(display-mode:standalone)]:hidden">
      <h2 id="install-app" className="flex items-center gap-2 font-display text-2xl font-bold">
        <Smartphone className="size-6 text-tangerine-deep" aria-hidden />
        Cài Crouse English lên điện thoại
      </h2>
      <p className="mt-2 max-w-3xl">
        Cài một lần là có biểu tượng trên màn hình chính, mở toàn màn hình như ứng dụng, và vẫn xem được các trang đã mở khi không có mạng.
      </p>
      <div className="mt-3">
        <InstallButton>
          <Link href="/cai-app" className="inline-flex min-h-11 items-center underline underline-offset-4">Xem cách cài</Link>
        </InstallButton>
      </div>
    </section>
  );
}
