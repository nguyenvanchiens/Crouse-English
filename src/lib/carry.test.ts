import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyAddCustomWord, applyEnroll, applyFinishSession, emptyState, parseState, partsCopy, reviewCopy, savedState, type ProgressState } from "./progress-core";
import { chromeIntent } from "./in-app";
import { carryLink, carryText, choose, hasLearned, isBehind, linkIn, putBack, readCarried, replaced, sameLearner, sendAs, summaryOf, type Carried } from "./carry";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  });
});

const NOW = new Date("2026-12-20T09:00:00");
const LATER = new Date("2026-12-22T09:00:00");
const session = (s: ProgressState, lesson: string, at: Date) =>
  applyFinishSession(applyEnroll(s, "tieng-anh-a1"), { course: "tieng-anh-a1", lesson, accuracy: 90, correct: 9, bestCombo: 4, words: [{ key: `tieng-anh-a1:${lesson}`, ok: true }], lessonWords: [], xp: 10, marks: ["words"] }, at);
const learner = session(session(applyAddCustomWord(emptyState(), { word: "invoice", meaning: "hóa đơn", example: "", ipa: "" }, NOW), "bang-chu-cai", NOW), "chao-hoi", LATER);

const save = (s: ProgressState) => {
  store.set("ce:progress:v1", JSON.stringify(savedState(s)));
  store.set("ce:review:v1", JSON.stringify(reviewCopy(s)));
  store.set("ce:parts:v1", JSON.stringify(partsCopy(s)));
};
const saved = () => parseState(store.get("ce:progress:v1") ?? null, store.get("ce:review:v1") ?? null, store.get("ce:parts:v1") ?? null);
const payload = (link: string) => link.slice(link.indexOf("#"));

describe("what a link carries", () => {
  it("is the same learner on the other side: progress, parts, own sentences, plan", async () => {
    save(learner);
    store.set("ce:own:v1", JSON.stringify({ "tieng-anh-a1/chao-hoi": { gaps: ["Lan", "Đà Nẵng"] } }));
    store.set("ce:seen:v1", JSON.stringify({ placement: ["a", "b"] }));
    store.set("ce:plan:v1", JSON.stringify({ done: ["g:1"], hours: {}, exams: {}, used: {}, history: [], reviews: {}, sprints: [] }));
    const link = await carryLink("https://crouse.example");
    expect(link).toMatch(/^https:\/\/crouse\.example\/mang-theo#[\w-]+$/);

    store.clear();
    const read = await readCarried(payload(link!));
    expect(read).not.toBeNull();
    expect(choose(read!)).toBe(true);
    expect(saved()).toEqual(learner);
    expect(JSON.parse(store.get("ce:own:v1")!)).toEqual({ "tieng-anh-a1/chao-hoi": { gaps: ["Lan", "Đà Nẵng"] } });
    expect(JSON.parse(store.get("ce:seen:v1")!)).toEqual({ placement: ["a", "b"] });
    expect(JSON.parse(store.get("ce:plan:v1")!).done).toEqual(["g:1"]);
  });

  it("is not there for somebody who has learned nothing", async () => {
    expect(await carryLink("https://crouse.example")).toBeNull();
    save(emptyState());
    expect(await carryLink("https://crouse.example")).toBeNull();
  });

  it("can be read from a file, and from a message with the link in it", async () => {
    save(learner);
    const link = await carryLink("https://crouse.example");
    const text = await carryText("https://crouse.example", LATER);
    expect(text).toContain(link);
    for (const given of [text!, `Tiến độ của tôi ${link}`, `${link}\n`, link!]) expect((await readCarried(given))?.state).toEqual(learner);
    expect(linkIn(`Hôm nay #tiengAnh: ${link} nhé`, "https://crouse.example")).toBe(link);
    expect(linkIn("#tiengAnh", "https://crouse.example")).toBe("");
  });

  it("does not hold what the games keep", async () => {
    save(learner);
    const without = await carryLink("https://crouse.example");
    store.set("ce:farm:v1", JSON.stringify({ gold: 5000 }));
    store.set("ce:battle:v1", "{}");
    expect(await carryLink("https://crouse.example")).toBe(without);
  });

  it("goes without compression where the browser has none, and is read all the same", async () => {
    save(learner);
    vi.stubGlobal("CompressionStream", undefined);
    const link = await carryLink("https://crouse.example");
    vi.unstubAllGlobals();
    expect((await readCarried(payload(link!)))?.state).toEqual(learner);
  });
});

describe("from the window of another app to Chrome", () => {
  /** Android's Intent.parseUri: what follows the last "#" is for itself, the scheme is put back in front of the rest. */
  const opened = (intent: string) => {
    const at = intent.lastIndexOf("#");
    const [, scheme] = /^#Intent;scheme=(\w+);/.exec(intent.slice(at))!;
    return `${scheme}:${intent.slice("intent:".length, at)}`;
  };
  it("goes the whole link", async () => {
    save(learner);
    const link = (await carryLink("https://crouse.example"))!;
    expect(opened(chromeIntent(link))).toBe(link);
    expect(opened(chromeIntent("https://crouse.example/khoa-hoc?a=1"))).toBe("https://crouse.example/khoa-hoc?a=1");
  });
});

describe("a link that cannot be read", () => {
  it("gives nothing, wherever it was cut", async () => {
    save(learner);
    const whole = payload((await carryLink("https://crouse.example"))!);
    for (const cut of [1, 2, 10, Math.floor(whole.length / 2), whole.length - 40, whole.length - 5, whole.length - 1]) expect(await readCarried(whole.slice(0, cut))).toBeNull();
    // one letter another
    const at = Math.floor(whole.length / 2);
    expect(await readCarried(whole.slice(0, at) + (whole[at] === "A" ? "B" : "A") + whole.slice(at + 1))).toBeNull();
  });

  it("gives nothing for what is no link of ours", async () => {
    for (const other of ["", "#", "#top", "xin chào", "https://crouse.example/mang-theo", "https://crouse.example/#khoa-hoc", "{}", "null"]) expect(await readCarried(other)).toBeNull();
  });
});

describe("two learners on one device", () => {
  const other = session(emptyState(), "chao-hoi", LATER);
  const carried = async (s: ProgressState): Promise<Carried> => {
    const before = new Map(store);
    store.clear();
    save(s);
    const read = await readCarried((await carryLink("https://crouse.example"))!);
    store.clear();
    before.forEach((v, k) => store.set(k, v));
    return read!;
  };

  it("keeps the one replaced, and changes the two over as often as asked", async () => {
    save(learner);
    store.set("ce:own:v1", JSON.stringify({ x: { text: "Hello" } }));
    store.set("ce:session:v1", "a session left in the middle");
    const before = new Map(store);
    expect(choose(await carried(other))).toBe(true);
    expect(saved()).toEqual(other);
    // nothing of the first is left among what the second one has
    expect(store.has("ce:own:v1")).toBe(false);
    expect(store.has("ce:session:v1")).toBe(false);
    expect(replaced()?.state).toEqual(learner);

    expect(putBack()).toBe(true);
    // what was learned with the other one in the meantime is not lost either
    expect(replaced()?.state).toEqual(other);
    const back = new Map(store);
    back.delete("ce:replaced:v1");
    expect(back).toEqual(before);
    expect(putBack()).toBe(true);
    expect(saved()).toEqual(other);
    expect(replaced()?.state).toEqual(learner);
  });

  it("goes back to an empty device when there was nobody", async () => {
    expect(choose(await carried(other))).toBe(true);
    expect(replaced()).toBeNull();
    expect(putBack()).toBe(false);
    expect(saved()).toEqual(other);
  });

  it("knows the same learner when they come to where they are", async () => {
    save(learner);
    expect(sameLearner((await carried(learner)).state, saved())).toBe(true);
    expect(sameLearner((await carried(other)).state, saved())).toBe(false);
  });

  it("says which of the two has gone less far", () => {
    expect(isBehind({ days: 1, words: 10, last: null }, { days: 9, words: 80, last: null })).toBe(true);
    expect(isBehind({ days: 9, words: 80, last: null }, { days: 1, words: 10, last: null })).toBe(false);
    expect(isBehind({ days: 9, words: 10, last: null }, { days: 1, words: 80, last: null })).toBe(false);
    expect(isBehind({ days: 3, words: 10, last: null }, { days: 3, words: 10, last: null })).toBe(false);
  });

  it("leaves the games alone", async () => {
    save(learner);
    const games = { "ce:farm:v1": '{"gold":5000}', "ce:farm:sound": "off", "ce:battle:v1": "{}", "ce:race:v1": "[]", "ce:mail:v1": "[]", "ce:path:v1": '{"a":3}', "ce:voice:v1": "x" };
    Object.entries(games).forEach(([k, v]) => store.set(k, v));
    choose(await carried(other));
    putBack();
    expect(Object.fromEntries(Object.keys(games).map((k) => [k, store.get(k)]))).toEqual(games);
  });

  it("changes nothing when there is no room to keep the one replaced", async () => {
    save(learner);
    const incoming = await carried(other);
    const before = new Map(store);
    window.localStorage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(choose(incoming)).toBe(false);
    expect(store).toEqual(before);
  });

  it("changes nothing when the room ends half way", async () => {
    save(learner);
    const incoming = await carried(other);
    const before = new Map(store);
    let left = 2;
    window.localStorage.setItem = (k: string, v: string) => {
      if (left-- === 0) throw new Error("QuotaExceededError");
      store.set(k, v);
    };
    expect(choose(incoming)).toBe(false);
    expect(store).toEqual(before);
  });
});

describe("how it is sent", () => {
  it("is a link as long as a message takes it, then a file", () => {
    expect(sendAs(1200, { share: true, files: true })).toBe("link");
    expect(sendAs(5000, { share: true, files: true })).toBe("file");
  });
  it("is the link, whatever its length, where no file can be sent", () => {
    expect(sendAs(5000, { share: true, files: false })).toBe("link");
  });
  it("is copied where nothing can be sent", () => {
    expect(sendAs(1200, { share: false, files: false })).toBe("copy");
  });
});

describe("what is said about a learner", () => {
  it("is nothing for a newcomer who has only enrolled", () => {
    expect(hasLearned(applyEnroll(emptyState(), "tieng-anh-a1"))).toBe(false);
    expect(hasLearned(learner)).toBe(true);
  });

  it("is their days, their words and when they last studied", () => {
    expect(summaryOf(learner, "2026-12-22")).toEqual({ days: 2, words: 2, last: "hôm nay" });
    expect(summaryOf(learner, "2026-12-23").last).toBe("hôm qua");
    expect(summaryOf(learner, "2026-12-30").last).toBe("ngày 22/12");
  });
});
