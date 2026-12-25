import { describe, expect, it } from "vitest";
import { nearestHour, REMINDER_HOURS, remindHref } from "./reminder";

const at = (h: number, m = 0) => new Date(2026, 11, 25, h, m);

describe("the hour of a daily reminder", () => {
  it("is offered at the hour nearest to now", () => {
    expect(nearestHour(at(21, 10))).toBe("21");
    expect(nearestHour(at(21, 40))).toBe("22");
    expect(nearestHour(at(9, 50))).toBe("08");
    expect(nearestHour(at(10, 15))).toBe("12");
    expect(nearestHour(at(6, 20))).toBe("06");
  });
  it("counts the night round midnight", () => {
    expect(nearestHour(at(23, 50))).toBe("22");
    expect(nearestHour(at(1, 30))).toBe("22");
    expect(nearestHour(at(3, 0))).toBe("06");
  });
  it("always has a calendar file of its own", () => {
    for (let h = 0; h < 24; h++) for (const m of [0, 29, 30, 59]) expect(REMINDER_HOURS).toContain(nearestHour(at(h, m)));
  });
});

describe("where a reminder is set", () => {
  const now = at(21, 10);
  it("is Google's calendar on Android: every day, from tomorrow, with the way to the day's session", () => {
    const url = new URL(remindHref("21", { android: true, origin: "https://crouse.example", now }));
    expect(url.host).toBe("calendar.google.com");
    expect(url.searchParams.get("dates")).toBe("20261226T210000/20261226T211000");
    expect(url.searchParams.get("recur")).toBe("RRULE:FREQ=DAILY");
    expect(url.searchParams.get("details")).toContain("https://crouse.example/luyen");
  });
  it("is the file of that hour anywhere else", () => {
    expect(remindHref("07", { android: false, origin: "https://crouse.example", now })).toBe("/nhac-hoc/07.ics");
  });
});
