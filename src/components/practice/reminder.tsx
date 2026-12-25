"use client";

import { useState } from "react";
import { BellRing, CalendarPlus } from "lucide-react";
import { SHORT } from "@/lib/part-text";

/** The times a daily reminder can be set for (each has its calendar file in public/nhac-hoc). */
export const REMINDER_HOURS = ["06", "07", "08", "12", "18", "19", "20", "21", "22"] as const;

const pad = (n: number) => String(n).padStart(2, "0");

/** A Google Calendar event every day at `hour`, from tomorrow, in the learner's time zone. */
function googleUrl(hour: string): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Học tiếng Anh 5 phút 🔥",
    details: `Luyện nhanh ${SHORT} để giữ chuỗi ngày học: ${window.location.origin}/luyen`,
    dates: `${day}T${hour}0000/${day}T${hour}1000`,
    recur: "RRULE:FREQ=DAILY",
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/**
 * A daily reminder in the learner's own calendar: the web cannot send a notification on its own, but the
 * phone's calendar can, at the hour the learner picks. Asked for, never pushed.
 */
export function Reminder({ compact = false }: { compact?: boolean }) {
  const [hour, setHour] = useState<string>("20");
  return (
    <div className={compact ? "" : "clay-soft p-5"}>
      <p className="flex items-center gap-2 font-display text-lg font-extrabold">
        <BellRing className="size-5 text-tangerine-deep" aria-hidden />
        Nhắc tôi học mỗi ngày
      </p>
      <p className="mt-1 text-sm text-ink-soft">Lịch trên điện thoại sẽ báo đúng giờ bạn chọn. Muốn tắt thì xóa sự kiện trong lịch.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 font-semibold">
          <span>Lúc</span>
          <select
            value={hour}
            onChange={(e) => setHour(e.target.value)}
            className="min-h-11 rounded-xl border-2 border-ink bg-card px-3 font-semibold"
          >
            {REMINDER_HOURS.map((h) => (
              <option key={h} value={h}>
                {h}:00
              </option>
            ))}
          </select>
        </label>
        <a href={`/nhac-hoc/${hour}.ics`} className="btn btn-ghost min-h-11 px-4 py-2 text-base">
          <CalendarPlus className="size-5" aria-hidden />
          Thêm vào lịch máy
        </a>
        <a href={googleUrl(hour)} target="_blank" rel="noopener noreferrer" className="min-h-11 px-2 py-2.5 text-base font-semibold underline underline-offset-4">
          Google Calendar
        </a>
      </div>
    </div>
  );
}
