"use client";

/**
 * The mailbox's letter of the day, on paper: who it is from, the letter in English (read aloud on a tap, its
 * Vietnamese under a toggle), the phrase worth keeping, and its question. The gift is paid on opening; the question
 * is for a little more and can be left.
 */
import { useState, useSyncExternalStore } from "react";
import { LETTERS, MAIL } from "@/content/mail";
import { MAIL_KEY, emptyMail, letterById, parseMail, type MailState } from "@/lib/farm-mail";
import { speak } from "@/lib/speech";

// ---- the mailbox kept in the browser, shared by everything that shows it
const listeners = new Set<() => void>();
const SERVER = emptyMail();
let cache: { raw: string | null; v: MailState } | null = null;
function readMail(): MailState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(MAIL_KEY);
  } catch {
    // blocked storage: an empty mailbox
  }
  if (!cache || cache.raw !== raw) {
    let v = emptyMail();
    try {
      v = parseMail(raw ? JSON.parse(raw) : null);
    } catch {
      // a broken save: start again
    }
    cache = { raw, v };
  }
  return cache.v;
}
function writeMail(s: MailState) {
  try {
    localStorage.setItem(MAIL_KEY, JSON.stringify(s));
  } catch {
    // full or blocked: kept for this visit only
    cache = { raw: cache?.raw ?? null, v: s };
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === MAIL_KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

/** the mailbox as kept, and a way to keep a new one */
export function useMail(): [MailState, (s: MailState) => void] {
  const s = useSyncExternalStore(subscribe, readMail, () => SERVER);
  return [s, writeMail];
}

export function MailLetter({ mail, onAnswer }: { mail: MailState; onAnswer: (pick: number) => void }) {
  const l = letterById(mail.letter);
  const [vi, setVi] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const answered = mail.answered;
  const n = LETTERS.findIndex((x) => x.id === l.id) + 1;
  return (
    <div className="space-y-3">
      {/* the letter, on paper */}
      <article
        aria-labelledby="mail-subject"
        className="relative rounded-xl border-2 border-ink/70 bg-[#fffaf0] px-4 pb-4 pt-3 shadow-[0_3px_0_0_rgba(31,27,46,0.25)]"
        style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, rgba(62,124,201,0.13) 27px 28px)", backgroundPosition: "0 10px" }}
      >
        {/* the gift, as a stamp in the corner */}
        <span aria-label={`Quà: ${MAIL.gift} xu`} className="absolute -right-2 -top-3 rotate-6 rounded-md border-2 border-dashed border-[#c9302c] bg-[#fff1ec] px-2 py-0.5 text-sm font-extrabold text-[#c9302c]">
          🪙 +{MAIL.gift}
        </span>
        <p className="pr-12 text-sm">
          <span lang="en" className="font-bold">From: {l.from}</span>{" "}
          <span className="text-ink-soft">
            · <span lang="en">{l.role.en}</span> ({l.role.vi})
          </span>
        </p>
        <h3 id="mail-subject" lang="en" className="mt-1 font-display text-lg font-bold leading-tight">
          {l.subject}
        </h3>
        <p lang="en" className="mt-1.5 text-[15px] leading-7">
          {l.en}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => speak(l.en)} className="btn btn-ghost min-h-10 bg-card px-3 py-1 text-sm">
            🔊 <span lang="en">Listen</span> · Nghe
          </button>
          <button type="button" aria-expanded={vi} onClick={() => setVi((v) => !v)} className="btn btn-ghost min-h-10 bg-card px-3 py-1 text-sm">
            {vi ? "Ẩn nghĩa" : "Xem nghĩa"}
          </button>
        </div>
        {vi && <p className="mt-2 rounded-lg bg-white/70 p-2 text-sm leading-6 text-ink-soft">{l.vi}</p>}
      </article>

      {/* the phrase worth keeping */}
      <p className="flex items-center gap-2 rounded-xl border-2 border-[#e0a400] bg-[#fff6d6] px-3 py-2 text-sm">
        <span aria-hidden>💡</span>
        <span className="min-w-0 flex-1">
          <span lang="en" className="font-bold">“{l.phrase.en}”</span> <span className="text-ink-soft">= {l.phrase.vi}</span>
        </span>
        <button type="button" onClick={() => speak(l.phrase.en.replace(/…/g, ""))} aria-label={`Nghe: ${l.phrase.en}`} className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-card">
          🔊
        </button>
      </p>

      {/* the question: for a little more, never needed */}
      <fieldset className="rounded-xl border-2 border-ink/20 bg-card p-3">
        <legend className="px-1 text-sm font-bold">
          ❓ <span lang="en">{l.q.en}</span> <span className="font-semibold text-ink-soft">· {l.q.vi}</span>
        </legend>
        <div className="mt-1 grid gap-1.5 sm:grid-cols-3">
          {l.q.options.map((o, k) => {
            const right = k === l.q.answer;
            const shown = answered !== null;
            const mine = picked === k || (shown && picked === null && right && answered);
            return (
              <button
                key={o}
                type="button"
                disabled={shown}
                onClick={() => {
                  setPicked(k);
                  onAnswer(k);
                }}
                className={`min-h-11 rounded-xl border-2 px-2 py-1.5 text-left text-sm font-semibold leading-tight transition-colors sm:text-center ${
                  shown && right ? "border-[#2f7a3a] bg-[#e3f6e6]" : shown && mine ? "border-[#c9302c] bg-[#fdeceb]" : "border-ink/25 bg-white hover:border-ink"
                }`}
              >
                <span lang="en">{o}</span>
                {shown && right && <span aria-label="đúng"> ✓</span>}
                {shown && mine && !right && <span aria-label="sai"> ✗</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-2 min-h-5 text-sm font-semibold" role="status">
          {answered === true ? (
            <span className="text-[#2f7a3a]">
              ✓ <span lang="en">Right!</span> +{MAIL.answer} xu
            </span>
          ) : answered === false ? (
            <span className="text-ink-soft">Chưa đúng. Đáp án đúng có dấu ✓. Mai có thư mới!</span>
          ) : (
            <span className="text-ink-soft">Trả lời đúng được thêm +{MAIL.answer} xu (không bắt buộc).</span>
          )}
        </p>
      </fieldset>
      <p className="text-center text-xs text-ink-soft">
        📬 Mỗi ngày một lá thư mới · <span lang="en">Letter {n} of {LETTERS.length}</span>
      </p>
    </div>
  );
}
