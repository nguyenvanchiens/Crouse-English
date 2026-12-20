"use client";

import { useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import { COLLEAGUES, MEETING, OFFICE_KINDS, OFFICE_PAY, officeTask } from "@/content/office";
import type { OfficeDay } from "@/lib/farm";
import { repliesOf } from "@/lib/farm-office";
import { SayButton } from "./farm-parts";
import { MeetingPanel } from "./farm-meeting";
import { StandupPanel } from "./farm-standup";
import { STAND_PARTS, type StandPart } from "@/content/standup";

/**
 * The office: the morning stand-up (three answers to give and say), its inbox (work messages to answer) and
 * its meeting room (lines to hear and to say). It opens on the first of them with something left to do.
 */
export function OfficePanel({
  office,
  missed,
  onMiss,
  onAnswer,
  onListen,
  onSpeak,
  onMeetMiss,
  onStandPick,
  onStandMiss,
  onStandSay,
  onStandSayMiss,
}: Parameters<typeof InboxPanel>[0] & {
  onListen: (key: string, first: boolean) => void;
  onSpeak: (key: string, self: boolean) => void;
  onMeetMiss?: (skill: "listen" | "speak") => void;
  onStandPick: (part: StandPart, first: boolean) => void;
  onStandMiss: () => void;
  onStandSay: (part: StandPart, self: boolean) => void;
  onStandSayMiss: () => void;
}) {
  const standLeft = STAND_PARTS.filter((p) => !office.stand[p]).length;
  const inboxLeft = office.picks.filter((id) => !office.done[id]).length;
  const meetLeft = MEETING.listen + MEETING.speak - Object.keys(office.heard).length - office.spoke.length;
  const [room, setRoom] = useState<"standup" | "inbox" | "meeting">(standLeft ? "standup" : inboxLeft || !meetLeft ? "inbox" : "meeting");
  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b-2 border-ink/15 pb-3 pr-1.5 pt-1.5" role="group" aria-label="Văn phòng">
        {(
          [
            ["standup", "🧍", "Stand-up", "Họp sáng", standLeft],
            ["inbox", "📨", "Inbox", "Hộp thư", inboxLeft],
            ["meeting", "📞", "Meeting", "Phòng họp", Math.max(0, meetLeft)],
          ] as const
        ).map(([id, emoji, label, vi, n]) => (
          <button
            key={id}
            type="button"
            aria-pressed={room === id}
            onClick={() => setRoom(id)}
            className={`relative min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-ink px-2 py-1 text-sm font-bold leading-tight ${room === id ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
          >
            {/* three rooms side by side: the English on top, the Vietnamese under it, small */}
            <span className="block whitespace-nowrap" lang="en">
              <span aria-hidden className="hidden sm:inline">
                {emoji}{" "}
              </span>
              {label}
            </span>
            <span className={`block whitespace-nowrap text-xs font-semibold ${room === id ? "text-card/80" : "text-ink-soft"}`}>{vi}</span>
            {n > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ink bg-tangerine px-1 text-xs text-ink">
                {n}
                <span className="sr-only"> việc còn lại</span>
              </span>
            )}
          </button>
        ))}
      </div>
      {room === "standup" ? (
        <StandupPanel office={office} onPick={onStandPick} onMiss={onStandMiss} onSay={onStandSay} onSayMiss={onStandSayMiss} />
      ) : room === "inbox" ? (
        <InboxPanel office={office} missed={missed} onMiss={onMiss} onAnswer={onAnswer} />
      ) : (
        <MeetingPanel office={office} onListen={onListen} onSpeak={onSpeak} onMiss={onMeetMiss} />
      )}
    </div>
  );
}

/**
 * The office: today's work messages as an inbox, and one opened to answer. A wrong reply says why and costs
 * nothing; the task can be answered again for less. Answered, it shows a phrase worth keeping.
 */
function InboxPanel({
  office,
  missed,
  onMiss,
  onAnswer,
}: {
  office: OfficeDay;
  /** the tasks with a wrong reply tried today (they pay the lower rate) */
  missed: string[];
  onMiss: (id: string) => void;
  /** a right reply: on the first try or not */
  onAnswer: (id: string, first: boolean) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [tried, setTried] = useState<Record<string, number[]>>({});
  const [showVi, setShowVi] = useState(false);
  const left = office.picks.filter((id) => !office.done[id]).length;

  const task = open ? officeTask(open) : undefined;
  if (task) {
    const who = COLLEAGUES[task.from];
    const kind = OFFICE_KINDS[task.kind];
    const replies = repliesOf(task, office.day);
    const done = !!office.done[task.id];
    const mine = tried[task.id] ?? [];
    const pick = (k: number) => {
      if (done || mine.includes(k)) return;
      setTried({ ...tried, [task.id]: [...mine, k] });
      if (replies[k].ok) onAnswer(task.id, !missed.includes(task.id));
      else onMiss(task.id);
    };
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => { setOpen(null); setShowVi(false); }} className="inline-flex min-h-10 items-center gap-1 text-sm font-bold underline underline-offset-4">
          <ArrowLeft className="size-4" aria-hidden /> Inbox · Hộp thư
        </button>
        <div className="rounded-2xl border-2 border-ink bg-sun-soft p-4">
          <p className="text-sm font-bold">
            <span aria-hidden>{kind.emoji}</span> <span lang="en">{kind.en}</span> · <span lang="en">{who.name}</span>{" "}
            <span className="font-semibold text-ink-soft">
              (<span lang="en">{who.role}</span> · {who.vi})
            </span>
          </p>
          <div className="mt-2 flex items-start gap-3">
            <p lang="en" className="flex-1 text-lg font-semibold leading-snug">
              {task.msg.en}
            </p>
            <SayButton text={task.msg.en} label={`Nghe ${who.name} nói`} />
          </div>
          {showVi && <p className="mt-2 text-ink-soft">{task.msg.vi}</p>}
          <button type="button" onClick={() => setShowVi((v) => !v)} className="mt-2 min-h-9 text-sm font-semibold underline underline-offset-4">
            {showVi ? "Ẩn nghĩa" : "Xem nghĩa"}
          </button>
        </div>

        <fieldset>
          <legend className="font-display text-lg font-bold">Your reply · Bạn trả lời:</legend>
          <ul className="mt-2 space-y-2">
            {replies.map((r, k) => {
              const shown = mine.includes(k) || (done && r.ok);
              return (
                <li key={k}>
                  <button
                    type="button"
                    disabled={done || mine.includes(k)}
                    onClick={() => pick(k)}
                    className={`flex min-h-12 w-full items-start gap-2 rounded-2xl border-2 border-ink px-4 py-2.5 text-left font-semibold ${
                      shown ? (r.ok ? "bg-[#c9f0c4]" : "bg-[#ffd6d0]") : "bg-card hover:bg-sun-soft disabled:opacity-70"
                    }`}
                  >
                    {shown && (r.ok ? <Check className="mt-0.5 size-5 shrink-0" aria-label="Đúng" /> : <X className="mt-0.5 size-5 shrink-0" aria-label="Chưa hợp" />)}
                    <span lang="en">{r.en}</span>
                  </button>
                  {shown && (
                    <p className="mt-1 px-2 text-sm">
                      <span className="text-ink-soft">{r.vi}</span>
                      {!r.ok && r.why && <span className="mt-0.5 block font-semibold">{r.why}</span>}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </fieldset>

        {done && (
          <div className="rounded-2xl border-2 border-ink bg-card p-3" role="status">
            <p className="text-sm font-bold">💡 Useful phrase · Câu nên nhớ</p>
            <div className="mt-1 flex items-start gap-2">
              <p lang="en" className="flex-1 font-semibold">
                {task.phrase.en}
              </p>
              <SayButton text={task.phrase.en} label="Nghe câu này" />
            </div>
            <p className="text-sm text-ink-soft">{task.phrase.vi}</p>
          </div>
        )}
        {done && left > 0 && (
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => {
              setShowVi(false);
              setOpen(office.picks.find((id) => !office.done[id]) ?? null);
            }}
          >
            Next message · Việc tiếp →
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        {left
          ? `Trả lời tin nhắn công việc bằng tiếng Anh. Đúng ngay lần đầu +${OFFICE_PAY.first.coins} xu, sau đó +${OFFICE_PAY.later.coins} xu. Không bắt buộc.`
          : "Xong việc hôm nay rồi 🎉 Mai có tin nhắn mới. Bấm lại để nghe câu nên nhớ."}
      </p>
      <ul className="space-y-2" aria-label="Today's messages · Tin nhắn hôm nay">
        {office.picks.map((id) => {
          const t = officeTask(id);
          if (!t) return null;
          const who = COLLEAGUES[t.from];
          const kind = OFFICE_KINDS[t.kind];
          const d = office.done[id];
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => setOpen(id)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-ink px-3 py-2 text-left ${d ? "bg-[#c9f0c4]" : "bg-card hover:bg-sun-soft"}`}
              >
                <span aria-hidden className="text-2xl">
                  {kind.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">
                    <span lang="en">{kind.en}</span> · <span lang="en">{who.name}</span>
                  </span>
                  <span lang="en" className="block truncate text-sm text-ink-soft">
                    {t.msg.en}
                  </span>
                </span>
                {d ? <Check className="size-5 shrink-0" aria-label={d === "first" ? "Đúng ngay" : "Đã xong"} /> : <span className="shrink-0 text-sm font-bold">Reply</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
