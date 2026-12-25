import { SHORT } from "./part-text";
import { addSeen, getSeen } from "./seen";

/*
 * The daily reminder: an event in the learner's own calendar. Without accounts it is the only thing that calls
 * somebody back from outside the site. Offered at the end of the first day, on the home page once, and at its end always.
 */

/** The times it can be set for (each has its calendar file in public/nhac-hoc). */
export const REMINDER_HOURS = ["06", "07", "08", "12", "18", "19", "20", "21", "22"] as const;
export type ReminderHour = (typeof REMINDER_HOURS)[number];

const DAY = 24 * 60;

/** The hour nearest to `now`: who studies at this time today can most likely do so tomorrow. */
export function nearestHour(now: Date): ReminderHour {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const away = (h: ReminderHour) => {
    const d = Math.abs(Number(h) * 60 - minutes);
    return Math.min(d, DAY - d);
  };
  return REMINDER_HOURS.reduce((best, h) => (away(h) < away(best) ? h : best));
}

const pad = (n: number) => String(n).padStart(2, "0");

/** An event in Google's calendar every day at `hour`, from the day after `now`, in the learner's time zone. */
export function googleCalendarUrl(hour: ReminderHour, origin: string, now: Date): string {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Học tiếng Anh 5 phút 🔥",
    details: `Luyện nhanh ${SHORT} để giữ chuỗi ngày học: ${origin}/luyen`,
    dates: `${day}T${hour}0000/${day}T${hour}1000`,
    recur: "RRULE:FREQ=DAILY",
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export const calendarFile = (hour: ReminderHour): string => `/nhac-hoc/${hour}.ics`;

/** Where one tap sets it: Android opens Google's calendar, which it has; anything else takes the calendar file. */
export const remindHref = (hour: ReminderHour, { android, origin, now }: { android: boolean; origin: string; now: Date }): string =>
  android ? googleCalendarUrl(hour, origin, now) : calendarFile(hour);

/** What the home page offered once, by name, and was answered: not offered again. */
const OFFERS = "offers";
const REMINDER = "reminder";
export const reminderAnswered = (): boolean => getSeen(OFFERS).includes(REMINDER);
/** It was set or turned down. "Để sau" on the first day is no answer: the home page asks once more. */
export const answerReminder = () => addSeen(OFFERS, [REMINDER]);
