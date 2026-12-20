"use client";

import { useState } from "react";
import { Check, Mic, Snail, Volume2, X } from "lucide-react";
import { MEETING } from "@/content/office";
import type { OfficeDay } from "@/lib/farm";
import { listenItems, speakItems } from "@/lib/farm-office";
import { matchSpeech } from "@/lib/scoring";
import { listenOnce, speak, useSpeechSupport } from "@/lib/speech";
import { SayButton } from "./farm-parts";

export const MIC_ERRORS: Record<string, string> = {
  "not-allowed": "Hãy cho phép trang dùng micro rồi thử lại.",
  "no-speech": "Chưa nghe thấy gì, thử nói to hơn nhé.",
  "audio-capture": "Không tìm thấy micro.",
  network: "Mạng chập chờn, thử lại nhé.",
};

/**
 * The meeting room: lines from the office to hear, with a word to pick that is missing; and replies to say out
 * loud, which the browser listens to where it can. Nothing here is needed to play: it pays a little, gently.
 */
export function MeetingPanel({
  office,
  onListen,
  onSpeak,
  onMiss,
}: {
  office: OfficeDay;
  onListen: (key: string, first: boolean) => void;
  onSpeak: (key: string, self: boolean) => void;
  /** a word picked wrong, or a reply not heard well enough: only counted, it costs nothing */
  onMiss?: (skill: "listen" | "speak") => void;
}) {
  const listens = listenItems(office.day);
  const speaks = speakItems(office.day);
  const heardN = listens.filter((x) => office.heard[x.key]).length;
  const spokeN = speaks.filter((x) => office.spoke.includes(x.key)).length;
  const [open, setOpen] = useState<"listen" | "speak">(heardN < listens.length || spokeN >= speaks.length ? "listen" : "speak");

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Phòng họp">
        {(
          [
            ["listen", "🎧 Listen", "Nghe", heardN, listens.length],
            ["speak", "🎤 Speak", "Nói", spokeN, speaks.length],
          ] as const
        ).map(([id, label, vi, n, of]) => (
          <button
            key={id}
            type="button"
            aria-pressed={open === id}
            onClick={() => setOpen(id)}
            className={`min-h-11 rounded-2xl border-2 border-ink px-3 py-2 text-sm font-bold ${open === id ? "bg-sun" : "bg-card hover:bg-sun-soft"}`}
          >
            {label}
            <span className="hidden sm:inline"> · {vi}</span> <span className="font-semibold">{n}/{of}</span>
          </button>
        ))}
      </div>
      {open === "listen" ? (
        <ListenPart office={office} items={listens} onListen={onListen} onMiss={() => onMiss?.("listen")} />
      ) : (
        <SpeakPart office={office} items={speaks} onSpeak={onSpeak} onMiss={() => onMiss?.("speak")} />
      )}
    </div>
  );
}

function ListenPart({ office, items, onListen, onMiss }: { office: OfficeDay; items: ReturnType<typeof listenItems>; onListen: (key: string, first: boolean) => void; onMiss: () => void }) {
  const firstOpen = items.findIndex((x) => !office.heard[x.key]);
  const [k, setK] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [tried, setTried] = useState<Record<string, string[]>>({});
  const item = items[k];
  if (!item) return null;
  const done = !!office.heard[item.key];
  const mine = tried[item.key] ?? [];
  const play = (rate: number) => speak(item.line.en, { rate });
  const pick = (w: string) => {
    if (done || mine.includes(w)) return;
    setTried({ ...tried, [item.key]: [...mine, w] });
    if (w === item.answer) onListen(item.key, mine.length === 0);
    else onMiss();
  };
  const nextOpen = items.findIndex((x, i) => i !== k && !office.heard[x.key]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        Nghe câu rồi chọn từ còn thiếu. Đúng ngay +{MEETING.pay.listenFirst.coins} xu. Câu {k + 1}/{items.length}.
      </p>
      <div className="rounded-2xl border-2 border-ink bg-sun-soft p-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => play(0.9)} className="btn btn-primary inline-flex min-h-11 items-center gap-2">
            <Volume2 className="size-5" aria-hidden /> Play · Nghe
          </button>
          <button type="button" onClick={() => play(0.6)} className="btn inline-flex min-h-11 items-center gap-2 border-2 border-ink bg-card">
            <Snail className="size-5" aria-hidden /> Slow · Chậm
          </button>
        </div>
        <p lang="en" className="mt-3 text-lg font-semibold leading-relaxed">
          {item.words.map((w, i) =>
            i === item.blank ? (
              <span key={i}>
                {done ? (
                  <mark className="rounded bg-[#c9f0c4] px-1">{w}</mark>
                ) : (
                  <span className="inline-block min-w-16 border-b-2 border-ink text-center">
                    <span className="sr-only">(từ còn thiếu)</span>
                    {"\u00a0"}
                  </span>
                )}{" "}
              </span>
            ) : (
              <span key={i}>{w} </span>
            ),
          )}
        </p>
        {done && <p className="mt-1 text-sm text-ink-soft">{item.line.vi}</p>}
      </div>
      <fieldset>
        <legend className="font-display text-lg font-bold">The missing word · Từ còn thiếu:</legend>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {item.options.map((w) => {
            const shown = mine.includes(w) || (done && w === item.answer);
            const ok = w === item.answer;
            return (
              <li key={w}>
                <button
                  type="button"
                  lang="en"
                  disabled={done || mine.includes(w)}
                  onClick={() => pick(w)}
                  className={`flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-ink px-3 py-2 font-semibold ${
                    shown ? (ok ? "bg-[#c9f0c4]" : "bg-[#ffd6d0]") : "bg-card hover:bg-sun-soft disabled:opacity-70"
                  }`}
                >
                  {shown && (ok ? <Check className="size-5 shrink-0" aria-label="Đúng" /> : <X className="size-5 shrink-0" aria-label="Chưa đúng" />)}
                  {w}
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>
      {done && (
        <button type="button" className="btn btn-primary w-full" onClick={() => setK(nextOpen >= 0 ? nextOpen : (k + 1) % items.length)}>
          {nextOpen >= 0 ? "Next line · Câu tiếp →" : "Xong phần nghe 🎉 Xem lại câu khác"}
        </button>
      )}
    </div>
  );
}

function SpeakPart({ office, items, onSpeak, onMiss }: { office: OfficeDay; items: ReturnType<typeof speakItems>; onSpeak: (key: string, self: boolean) => void; onMiss: () => void }) {
  const { stt } = useSpeechSupport();
  const firstOpen = items.findIndex((x) => !office.spoke.includes(x.key));
  const [k, setK] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [heard, setHeard] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const item = items[k];
  if (!item) return null;
  const done = office.spoke.includes(item.key);
  const match = heard !== null ? matchSpeech(item.line.en, heard) : null;
  const go = (i: number) => {
    setK(i);
    setHeard(null);
    setErr(null);
  };
  const record = () => {
    setErr(null);
    setHeard(null);
    setBusy(true);
    listenOnce({
      onResult: (text) => {
        setHeard(text);
        if (done) return;
        if (matchSpeech(item.line.en, text).percent >= MEETING.pass) onSpeak(item.key, false);
        else onMiss();
      },
      onError: (code) => setErr(MIC_ERRORS[code] ?? "Chưa nghe được, thử lại nhé."),
      onEnd: () => setBusy(false),
    });
  };
  const nextOpen = items.findIndex((x, i) => i !== k && !office.spoke.includes(x.key));

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        Đọc to câu trả lời này. Khớp từ {MEETING.pass}% trở lên +{MEETING.pay.speak.coins} xu. Câu {k + 1}/{items.length}.
      </p>
      <div className="rounded-2xl border-2 border-ink bg-sun-soft p-4">
        <div className="flex items-start gap-3">
          <p lang="en" className="flex-1 text-lg font-semibold leading-snug">
            {match
              ? match.words.map((w, i) => (
                  <span key={i} className={`rounded px-0.5 ${w.matched ? "bg-[#c9f0c4]" : "bg-[#ffd6d0] underline decoration-wavy"}`}>
                    {w.word}
                    {!w.matched && <span className="sr-only"> (chưa rõ)</span>}{" "}
                  </span>
                ))
              : item.line.en}
          </p>
          <SayButton text={item.line.en} label="Nghe mẫu" />
        </div>
        <p className="mt-1 text-sm text-ink-soft">{item.line.vi}</p>
      </div>

      {stt ? (
        <button type="button" disabled={busy} onClick={record} className="btn btn-primary inline-flex w-full items-center justify-center gap-2">
          <Mic className="size-5" aria-hidden /> {busy ? "Listening… · Đang nghe…" : done ? "Say it again · Nói lại" : "Speak · Bấm rồi nói"}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm">Trình duyệt này chưa nghe được giọng nói (dùng Chrome hoặc Edge để được chấm). Bạn vẫn có thể tự đọc to rồi bấm nút dưới.</p>
          <button type="button" disabled={done} onClick={() => onSpeak(item.key, true)} className="btn btn-primary w-full">
            {done ? "Đã đọc ✓" : `I said it · Mình đã đọc (+${MEETING.pay.speakSelf.coins} xu)`}
          </button>
        </div>
      )}
      <div role="status" className="text-sm">
        {err && <p className="font-semibold">{err}</p>}
        {match && (
          <p className="font-semibold">
            Khớp {match.percent}%. {match.percent >= MEETING.pass ? "Rõ lắm! 👏" : "Gần được rồi, nghe mẫu rồi thử lại nhé."}
          </p>
        )}
        {heard !== null && (
          <p className="text-ink-soft">
            Nghe được: <span lang="en">“{heard || "…"}”</span>
          </p>
        )}
      </div>
      {done && (
        <button type="button" className="btn w-full border-2 border-ink bg-card" onClick={() => go(nextOpen >= 0 ? nextOpen : (k + 1) % items.length)}>
          {nextOpen >= 0 ? "Next reply · Câu tiếp →" : "Xong phần nói 🎉 Luyện lại câu khác"}
        </button>
      )}
    </div>
  );
}
