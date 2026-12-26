"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Something to paste into a chat with an AI, copied with one tap; where it cannot be copied it is shown, to be marked by hand. */
export function AskAi({ title, about, action, text }: { title: string; about: string; action: string; text: string }) {
  const [copied, setCopied] = useState<{ text: string; ok: boolean } | null>(null);
  // written on since: what was copied is no longer what stands here
  const now = copied?.text === text ? copied : null;
  const copy = async () => {
    const ok = await navigator.clipboard.writeText(text).then(() => true, () => false);
    setCopied({ text, ok });
  };
  return (
    <div className="rounded-2xl border-2 border-ink/15 bg-card px-4 py-3.5">
      <p className="font-display text-lg font-bold leading-tight">{title}</p>
      <p className="mt-1 text-pretty">{about}</p>
      <button type="button" onClick={copy} className="btn btn-ghost mt-3 max-sm:w-full">
        {now?.ok ? <Check className="size-5 text-leaf" strokeWidth={3} aria-hidden /> : <Copy className="size-5" aria-hidden />}
        {now?.ok ? "Đã chép, giờ dán vào ô chat" : action}
      </button>
      <p role="status" className="sr-only">{now ? (now.ok ? "Đã chép." : "Chưa chép được. Hãy chép tay đoạn bên dưới.") : ""}</p>
      {now && !now.ok && <textarea readOnly rows={6} value={text} aria-label="Đoạn để chép" onFocus={(e) => e.target.select()} className="mt-3 w-full rounded-xl border-2 border-ink bg-card px-3 py-2" />}
    </div>
  );
}
