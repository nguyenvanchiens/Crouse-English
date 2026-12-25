import { describe, expect, it } from "vitest";
import { rewardById } from "@/content/rewards";
import { getCourses } from "./content";
import { bonusLine, cardNote, chainText, doneSteps, hourText, inGoogle, justPassed, ownLead, remindChoices, reviewTitle, weekMarks } from "./done-text";
import { addDays, applyBuyReward, applyDailyGoal, applyFinishSession, applyStudyTime, daysStudied, emptyState, studyDays, type ProgressState, type SessionInput } from "./progress-core";

const TODAY = "2026-12-24";
const FREEZE = rewardById("freeze")!;
const at = (ago: number) => new Date(`${addDays(TODAY, -ago)}T20:00:00`);
const session: SessionInput = { course: "tieng-anh-a1", lesson: "chao-hoi", accuracy: 80, correct: 8, bestCombo: 3, words: [], xp: 10 };

/** A session on each of these days, by how long ago they are; `card`: one bought on the evening of that day. */
const studied = (ago: number[], { card, from = emptyState() }: { card?: number; from?: ProgressState } = {}): ProgressState =>
  [...ago]
    .sort((a, b) => b - a)
    .reduce((s, d) => {
      const next = applyFinishSession(s, session, at(d));
      return d === card ? applyBuyReward({ ...next, points: { ...next.points, earned: next.points.earned + FREEZE.cost } }, FREEZE, at(d)) : next;
    }, from);
const every = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => from - i);

/** Three days a week for a month, today among them: the fourteenth day of study. */
const threeAWeek = every(30, 0).filter((ago) => [0, 2, 4].includes(ago % 7));
const marks = (s: ProgressState) => weekMarks(s, TODAY).map((d) => d.mark);

describe("the calendar a reminder goes to", () => {
  const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";

  it("is Google's on Android, and on a computer, from where it reaches the phone", () => {
    expect(inGoogle("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", 5)).toBe(true);
    expect(inGoogle("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", 0)).toBe(true);
    expect(inGoogle(MAC, 0)).toBe(true);
  });

  it("is the phone's own on an iPhone and on an iPad, which calls itself a Mac", () => {
    expect(inGoogle("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1", 5)).toBe(false);
    expect(inGoogle(MAC, 5)).toBe(false);
  });
});

describe("the screens after a session", () => {
  const CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
  const ZALO = "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.0.0 Mobile Safari/537.36 Zalo android/24100000 ZaloTheme/light ZaloLanguage/vi";
  /** After one more session today, by who had `before`. */
  const steps = (before: ProgressState, more: { userAgent?: string; answered?: boolean; badge?: boolean } = {}) =>
    doneSteps({ before, after: applyFinishSession(before, session, at(0)), today: TODAY, userAgent: CHROME, answered: false, badge: false, ...more });
  const withGoal = (s: ProgressState) => applyDailyGoal(s, 5);

  it("on the first day ask when to go on, and last for how long, and leave the quests to the home page", () => {
    expect(steps(emptyState())).toEqual(["result", "streak", "remind", "goal"]);
    // the same day again: nothing is told or asked twice
    const again = studied([0]);
    expect(steps(again)).toEqual(["result", "goal"]);
    expect(steps(withGoal(again))).toEqual(["result"]);
  });

  it("do not ask for the hour in the window of another app, where no calendar opens, nor who has answered", () => {
    expect(steps(emptyState(), { userAgent: ZALO })).toEqual(["result", "streak", "goal"]);
    expect(steps(emptyState(), { answered: true })).toEqual(["result", "streak", "goal"]);
  });

  it("end the first day on one with the ways out, when the goal was chosen elsewhere before", () => {
    expect(steps(withGoal(emptyState()))).toEqual(["result", "remind", "streak"]);
    expect(steps(withGoal(emptyState()), { userAgent: ZALO })).toEqual(["result", "streak"]);
  });

  it("on later days are the days once, and the quests", () => {
    const second = withGoal(studied([1]));
    expect(steps(second)).toEqual(["result", "streak", "quests"]);
    expect(steps(withGoal(studied([1, 0])))).toEqual(["result", "quests"]);
    // the goal was closed unanswered on the first day
    expect(steps(studied([1]))).toEqual(["result", "streak", "goal", "quests"]);
    // back after a while: no first day a second time
    expect(steps(withGoal(studied([10])))).toEqual(["result", "streak", "quests"]);
  });

  it("show a badge after the days, but on the first day, which names it on the result", () => {
    expect(steps(withGoal(studied(every(6, 1))), { badge: true })).toEqual(["result", "streak", "badges", "quests"]);
    expect(steps(withGoal(studied([1, 0])), { badge: true })).toEqual(["result", "badges", "quests"]);
    expect(steps(studied([1]), { badge: true })).toEqual(["result", "streak", "badges", "goal", "quests"]);
    expect(steps(emptyState(), { badge: true })).toEqual(["result", "streak", "remind", "goal"]);
  });

  it("tell the days though the study timer counted the day before the session was over", () => {
    const before = applyStudyTime(withGoal(studied([1])), 300, at(0));
    expect(before.streak.lastDay).toBe(TODAY);
    expect(steps(before)).toEqual(["result", "streak", "quests"]);
    const first = applyStudyTime(applyStudyTime(emptyState(), 300, at(0)), 300, at(0));
    expect(first.streak.lastDay).toBe(TODAY);
    expect(steps(first)).toEqual(["result", "streak", "remind", "goal"]);
  });
});

describe("the hours to be reminded at", () => {
  const says = (time: string) => remindChoices(new Date(`${TODAY}T${time}:00`)).map(({ hour, label }) => `${label} ${hourText(hour)}`);
  const THREE = ["Sáng 7:00", "Trưa 12:00", "Tối 20:00"];

  it("are three, and this one when it is none of them", () => {
    expect(says("21:10")).toEqual([...THREE, "Giống hôm nay 21:00"]);
    expect(says("17:40")).toEqual([...THREE, "Giống hôm nay 18:00"]);
    for (const time of ["20:05", "07:20", "12:45"]) expect(says(time)).toEqual(THREE);
  });

  it("do not call an hour the same as today's when it is only the nearest there is", () => {
    expect(says("16:00")).toEqual([...THREE, "Gần giờ này 18:00"]);
    expect(says("09:40")).toEqual([...THREE, "Gần giờ này 8:00"]);
    expect(says("00:30")).toEqual([...THREE, "Gần giờ này 22:00"]);
  });
});

describe("the seven circles", () => {
  it("are the last seven days, today the last, lit where there was study", () => {
    expect(weekMarks(studied([0]), TODAY).map((d) => d.day)).toEqual(every(6, 0).map((ago) => addDays(TODAY, -ago)));
    expect(marks(studied([0]))).toEqual(["none", "none", "none", "none", "none", "none", "studied"]);
    expect(marks(studied(threeAWeek))).toEqual(["none", "none", "studied", "none", "studied", "none", "studied"]);
    // the days before one that was missed stay: they were studied
    expect(marks(studied([...every(7, 2), 0]))).toEqual(["studied", "studied", "studied", "studied", "studied", "none", "studied"]);
    expect(marks(studied(every(29, 0)))).toEqual(Array(7).fill("studied"));
  });

  it("a day saved by a card is neither: it was not studied, and it did not break the chain", () => {
    const s = studied([...every(7, 2), 0], { card: 2 });
    expect(s.streak.current).toBe(7);
    expect(s.rewards.freezes).toBe(0);
    expect(marks(s)).toEqual(["studied", "studied", "studied", "studied", "studied", "saved", "studied"]);
    // and it stays one while the chain goes on
    expect(marks(studied([...every(9, 4), 2, 1, 0], { card: 4 }))).toEqual(["studied", "studied", "studied", "saved", "studied", "studied", "studied"]);
  });

  it("a day missed before the chain began is only empty, whatever cards were used since", () => {
    expect(marks(studied([6, 4, 3, 1, 0], { card: 3 }))).toEqual(["studied", "none", "studied", "studied", "saved", "studied", "studied"]);
  });

  it("show no fewer days than the chain, for progress saved before the days left their keys", () => {
    const old: ProgressState = { ...emptyState(), streak: { current: 11, lastDay: addDays(TODAY, -1) }, bestStreak: 11 };
    const s = studied([0], { from: old });
    expect(studyDays(s)).toHaveLength(1);
    expect(marks(s)).toEqual(Array(7).fill("studied"));
    const short = studied([0], { from: { ...old, streak: { current: 3, lastDay: addDays(TODAY, -1) }, bestStreak: 3 } });
    expect(marks(short)).toEqual(["none", "none", "none", "studied", "studied", "studied", "studied"]);
  });
});

describe("what the screen of the days says", () => {
  const says = (s: ProgressState) => chainText(s, TODAY);

  it("on the very first day, and on the next", () => {
    expect(says(studied([0]))).toEqual({ chain: 1, title: "1 ngày liên tiếp!", line: "Ngày đầu tiên của chuỗi. Mai quay lại để lên 2 ngày nhé!" });
    expect(says(studied([1, 0]))).toEqual({ chain: 2, title: "2 ngày liên tiếp!", line: "Giữ vững phong độ! Mai học tiếp để lên 3 ngày." });
  });

  it("to who does not come every day: the days studied, and how many of the week", () => {
    const s = studied(threeAWeek);
    expect(daysStudied(s)).toBe(14);
    expect(says(s)).toEqual({ chain: null, title: "Ngày học thứ 14!", line: "7 ngày qua bạn đã học 3 ngày." });
    expect(says(studied([...every(7, 2), 0]))).toEqual({ chain: null, title: "Ngày học thứ 7!", line: "7 ngày qua bạn đã học 6 ngày." });
  });

  it("to who comes back after four days or more: the longest chain, when it was one", () => {
    const line = "Chuỗi dài nhất của bạn: 20 ngày. Mai học tiếp để nối chuỗi mới.";
    expect(says(studied([...every(29, 10), 0]))).toEqual({ chain: null, title: "Ngày học thứ 21!", line });
    expect(says(studied([...every(23, 4), 0])).line).toBe(line);
    expect(says(studied([...every(22, 3), 0])).line).toBe("7 ngày qua bạn đã học 5 ngày.");
    // Saturdays and Sundays: two days are no chain to speak of
    expect(says(studied([14, 13, 7, 6, 0]))).toEqual({ chain: null, title: "Ngày học thứ 5!", line: "7 ngày qua bạn đã học 2 ngày." });
    expect(says(studied([10, 0]))).toEqual({ chain: null, title: "Ngày học thứ 2!", line: "Mai quay lại để lên 2 ngày liên tiếp nhé!" });
  });

  it("to who has a chain from before the days left their keys", () => {
    const old: ProgressState = { ...emptyState(), streak: { current: 11, lastDay: addDays(TODAY, -9) }, bestStreak: 11 };
    expect(says(studied([0], { from: old }))).toEqual({ chain: null, title: "Ngày học thứ 11!", line: "Chuỗi dài nhất của bạn: 11 ngày. Mai học tiếp để nối chuỗi mới." });
  });

  it("nobody who has studied on another day reads that this is the first", () => {
    for (const days of [threeAWeek, [10, 0], [2, 0], [...every(29, 10), 0], every(29, 0)]) {
      const { title, line } = says(studied(days));
      expect(`${title} ${line}`, days.join(" ")).not.toMatch(/đầu tiên|^1 ngày/);
    }
  });
});

describe("the days that matter", () => {
  const WORDS = Array.from({ length: 19 }, (_, i) => [`tieng-anh-a1/w${i}`, { box: 1, due: TODAY }]);
  /** So many days in a row, with these words and marks. */
  const line = (days: number, parts: ProgressState["parts"] = {}, words = WORDS) => chainText({ ...studied(every(days - 1, 0)), srs: Object.fromEntries(words), parts }, TODAY).line;
  const PARTS = { "tieng-anh-a1/one": ["words", "read", "own", "said", "wrote"], "tieng-anh-a1/two": ["words", "read"] };
  /** A number is never parted from what it counts where the line breaks. */
  const COUNTS = "19\u00a0từ, 2\u00a0bài\u00a0đọc, 1\u00a0lần\u00a0tự\u00a0viết.";

  it("have a sentence of their own, with what the learner has done", () => {
    expect(line(3, PARTS)).toBe("Ba ngày rồi. Khó nhất là mấy ngày đầu.");
    expect(line(7, PARTS)).toBe(`Một tuần trọn vẹn! ${COUNTS}`);
    expect(line(14, PARTS)).toBe(`Tròn hai tuần! ${COUNTS}`);
    expect(line(30, PARTS)).toBe(`Một tháng! ${COUNTS}`);
    expect(line(50, PARTS)).toBe(`Nửa đường tới 100 ngày rồi! ${COUNTS}`);
    expect(line(100, PARTS)).toBe(`Một trăm ngày! ${COUNTS}`);
    for (const days of [2, 4, 6, 8, 29, 31, 99, 101]) expect(line(days, PARTS)).toBe(`Giữ vững phong độ! Mai học tiếp để lên ${days + 1} ngày.`);
  });

  it("count nothing the learner has not done", () => {
    // said, never written
    expect(line(7, { "tieng-anh-a1/one": ["words", "own", "said"] })).toBe("Một tuần trọn vẹn! 19\u00a0từ.");
    expect(line(7, {}, [])).toBe("Một tuần trọn vẹn!");
  });

  it("the title and the line never tell two stories", () => {
    for (let days = 2; days <= 101; days++) expect(line(days)).not.toMatch(/đầu tiên/);
  });
});

describe("the bonus for days in a row, under the points", () => {
  const paid = (ago: number[]) => bonusLine(studied(ago), studied([...ago, 0]));

  it("is named in the session that brought it", () => {
    expect(paid(every(6, 1))).toBe("gồm 50 điểm thưởng 7 ngày liên tiếp");
    expect(paid(every(29, 1))).toBe("gồm 200 điểm thưởng 30 ngày liên tiếp");
    expect(paid(every(5, 1))).toBeNull();
    expect(paid(every(7, 1))).toBeNull();
    expect(bonusLine(studied(every(6, 0)), studied(every(6, 0)))).toBeNull();
  });

  it("is one sum when a chain from before the bonuses brings two at once", () => {
    const old: ProgressState = { ...emptyState(), streak: { current: 29, lastDay: addDays(TODAY, -1) }, bestStreak: 29 };
    expect(bonusLine(old, studied([0], { from: old }))).toBe("gồm 250 điểm thưởng 30 ngày liên tiếp");
  });
});

describe("the streak card", () => {
  const note = (s: ProgressState) => cardNote(s, TODAY);
  const USED = { text: "Hôm qua bạn nghỉ, thẻ đóng băng đã giữ chuỗi cho bạn.", offer: false };

  it("is told of on the day it was used, once", () => {
    expect(note(studied([...every(7, 2), 0], { card: 2 }))).toEqual(USED);
    // used on the eighth day, the chain at seven and no card left: what it did, not what it costs
    expect(studied([...every(7, 2), 0], { card: 2 }).streak.current).toBe(7);
    expect(note(studied([...every(8, 3), 1, 0], { card: 3 }))).toBeNull();
  });

  it("is offered on the seventh day, at its price, to who has none", () => {
    expect(note(studied(every(6, 0)))).toEqual({ text: `Lỡ nghỉ một hôm? Thẻ đóng băng giữ chuỗi cho bạn, ${FREEZE.cost} điểm.`, offer: true });
    expect(note(studied(every(6, 0), { card: 1 }))).toBeNull();
    for (const days of [every(5, 0), every(7, 0), threeAWeek]) expect(note(studied(days))).toBeNull();
  });
});

describe("a lesson passed in this session", () => {
  const lesson = { course: "tieng-anh-a2", lesson: "bai-mot" };
  const again = (s: ProgressState) => applyFinishSession(s, { ...session, ...lesson }, at(0));

  it("is one that was not behind the learner before it", () => {
    const [one, two, three] = [again(emptyState()), again(again(emptyState())), again(again(again(emptyState())))];
    expect(justPassed(emptyState(), one, lesson)).toBe(false);
    expect(justPassed(one, two, lesson)).toBe(true);
    expect(justPassed(two, three, lesson)).toBe(false);
  });

  it("has a conversation to hear in the full lesson, whether it has parts or not", async () => {
    const lessons = (await getCourses()).filter((c) => c.status === "open").flatMap((c) => c.modules.flatMap((m) => m.lessons));
    const whole = lessons.filter((l) => !l.final && !l.review);
    expect(whole.length).toBeGreaterThan(100);
    expect(whole.filter((l) => !l.steps.some((s) => s.type === "dialogue")).map((l) => l.slug)).toEqual([]);
  });
});

describe("the title after a review", () => {
  const words = (ok: number, missed: number) => Array.from({ length: ok + missed }, (_, i) => ({ ok: i < ok }));

  it("is how many of the words were remembered", () => {
    expect(reviewTitle(words(23, 3), false)).toBe("Bạn còn nhớ 23/26 từ!");
    expect(reviewTitle(words(1, 4), false)).toBe("Bạn còn nhớ 1/5 từ!");
    // every word right, an exercise wrong
    expect(reviewTitle(words(26, 0), false)).toBe("Bạn còn nhớ 26/26 từ!");
  });

  it("is that nothing was wrong, when nothing was", () => {
    expect(reviewTitle(words(26, 0), true)).toBe("Không sai câu nào!");
    expect(reviewTitle([], true)).toBe("Không sai câu nào!");
  });

  it("does not count out that no word was remembered, nor words where there were none", () => {
    expect(reviewTitle(words(0, 5), false)).toBe("Bạn đã ôn lại 5 từ!");
    expect(reviewTitle([], false)).toBe("Hoàn thành!");
  });
});

describe("over the learner's own sentences", () => {
  it("stands what they were for", () => {
    expect(ownLead("words", [])).toBe("Bạn vừa tự giới thiệu bằng tiếng Anh:");
    expect(ownLead("own", ["own", "wrote", "said"])).toBe("Bạn vừa viết và nói:");
  });

  it("does not say they were spoken when the microphone was passed over", () => {
    expect(ownLead("own", ["own", "wrote"])).toBe("Bạn vừa viết:");
  });
});
