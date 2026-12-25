import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";

/** What the device was asked to say; it tells when a line begins and when it is over. */
interface Said {
  text: string;
  second: boolean;
  accent: string;
  rate: number;
  onStart: () => void;
  onEnd: () => void;
}
const said: Said[] = [];
let stops = 0;
vi.mock("./lesson-sound", () => ({ speakRole: (text: string, o: Omit<Said, "text">) => void said.push({ text, ...o }) }));
vi.mock("./sound", () => ({ stopSound: () => void stops++ }));

const { readsEnglish, sceneOf, voicePlayer } = await import("./voice-scene");

const LINES = [{ en: "Hello." }, { en: "Hi, Tom.", b: true as const }, { en: "How are you?" }, { en: "Fine, thanks.", b: true as const }];
const open = (accent: "US" | "GB" = "US") => {
  const heard: number[] = [];
  const player = voicePlayer(LINES, accent);
  player.open((i) => heard.push(i));
  return { player, heard };
};
/** The device says the line it was asked for last, to its end. */
const say = () => {
  said.at(-1)!.onStart();
  said.at(-1)!.onEnd();
  vi.advanceTimersByTime(1000);
};

beforeEach(() => {
  vi.useFakeTimers();
  said.length = 0;
  stops = 0;
});
afterEach(() => vi.useRealTimers());

describe("a conversation read by the device", () => {
  it("line after line to its end, each person in their voice, in the English of the course", () => {
    const { player, heard } = open("GB");
    expect(player.get()).toMatchObject({ source: "device", playing: false, started: false, line: -1 });
    player.play();
    expect(player.get()).toMatchObject({ playing: true, started: true, line: 0 });
    say();
    expect(player.get().line).toBe(1);
    expect(heard).toEqual([0]);
    say();
    say();
    say();
    expect(said.map((x) => [x.text, x.second])).toEqual([["Hello.", false], ["Hi, Tom.", true], ["How are you?", false], ["Fine, thanks.", true]]);
    expect(new Set(said.map((x) => x.accent))).toEqual(new Set(["GB"]));
    expect(player.get()).toMatchObject({ playing: false, ended: true, cut: false, line: -1 });
    expect(heard).toEqual([0, 1, 2, 3]);
  });

  it("only the lines asked for", () => {
    const { player, heard } = open();
    player.play(1, 3);
    say();
    say();
    expect(said.map((x) => x.text)).toEqual(["Hi, Tom.", "How are you?"]);
    expect(player.get()).toMatchObject({ playing: false, ended: true });
    expect(heard).toEqual([1, 2]);
  });

  it("stops at once, and goes on from the start of the line it stopped at", () => {
    const { player, heard } = open();
    player.play();
    say();
    said.at(-1)!.onStart();
    player.stop();
    expect(stops).toBeGreaterThan(0);
    expect(player.get()).toMatchObject({ playing: false, ended: false, cut: false, line: 1 });
    // the device tells of the line that was cut off a little later
    said.at(-1)!.onEnd();
    vi.advanceTimersByTime(60_000);
    expect(said).toHaveLength(2);
    expect(heard).toEqual([0]);
    player.resume();
    expect(said.at(-1)!.text).toBe("Hi, Tom.");
    say();
    say();
    say();
    expect(player.get().ended).toBe(true);
    expect(new Set(heard)).toEqual(new Set([0, 1, 2, 3]));
  });

  it("slowly when asked, from the next line on", () => {
    const { player } = open();
    player.play();
    player.setSlow(true);
    expect(player.get().slow).toBe(true);
    say();
    expect(said[1].rate).toBeLessThan(said[0].rate * 0.8);
  });

  it("does not listen to what an earlier start still has to say", () => {
    const { player, heard } = open();
    player.play();
    const before = said[0];
    player.play(2, 3);
    before.onStart();
    before.onEnd();
    vi.advanceTimersByTime(1000);
    expect(said.map((x) => x.text)).toEqual(["Hello.", "How are you?"]);
    expect(player.get()).toMatchObject({ playing: true, line: 2 });
    expect(heard).toEqual([]);
    // the line asked for is still waited for, and no longer than any other
    vi.advanceTimersByTime(3500);
    expect(player.get()).toMatchObject({ playing: false, cut: true });
  });

  it("is silent once its screen is gone, and tells nobody any more", () => {
    const { player, heard } = open();
    player.play();
    const before = stops;
    player.close();
    expect(stops).toBeGreaterThan(before);
    say();
    vi.advanceTimersByTime(60_000);
    expect(said).toHaveLength(1);
    expect(heard).toEqual([]);
    expect(player.get().playing).toBe(false);
  });
});

describe("a device that does not do as it is told", () => {
  it("never begins a line: it stops there, and the line was not heard", () => {
    const { player, heard } = open();
    player.play();
    const before = stops;
    vi.advanceTimersByTime(3000);
    expect(player.get()).toMatchObject({ playing: true, cut: false });
    vi.advanceTimersByTime(2000);
    expect(player.get()).toMatchObject({ playing: false, cut: true, line: 0 });
    // nor does it begin after all, when nobody waits for it any more
    expect(stops).toBeGreaterThan(before);
    said[0].onStart();
    vi.advanceTimersByTime(60_000);
    expect(said).toHaveLength(1);
    expect(heard).toEqual([]);
    // it can be tried again, from there
    player.resume();
    expect(player.get()).toMatchObject({ playing: true, cut: false });
    say();
    expect(heard).toEqual([0]);
  });

  it("refuses a line in the middle: over before it began", () => {
    const { player, heard } = open();
    player.play();
    say();
    said.at(-1)!.onEnd();
    expect(player.get()).toMatchObject({ playing: false, cut: true, line: 1 });
    vi.advanceTimersByTime(60_000);
    expect(said).toHaveLength(2);
    expect(heard).toEqual([0]);
  });

  it("begins a line and never tells of its end: it goes on after a while, the line heard", () => {
    const { player, heard } = open();
    player.play(0, 2);
    said[0].onStart();
    vi.advanceTimersByTime(4500);
    expect(said).toHaveLength(1);
    vi.advanceTimersByTime(3000);
    expect(said).toHaveLength(2);
    expect(heard).toEqual([0]);
    say();
    expect(player.get().ended).toBe(true);
  });

  it("tells twice that a line is over: the next one is said once", () => {
    const { player, heard } = open();
    player.play(0, 3);
    said[0].onStart();
    said[0].onEnd();
    said[0].onEnd();
    vi.advanceTimersByTime(1000);
    expect(said).toHaveLength(2);
    expect(heard).toEqual([0]);
  });
});

describe("whether the device can read English at all", () => {
  const voice = (lang: string, name = lang) => ({ lang, name, voiceURI: name, default: false, localService: true });

  it("not when it has voices and none of them speaks it", () => {
    expect(readsEnglish([voice("vi-VN"), voice("fr-FR")])).toBe(false);
  });

  it("with any English voice, however good and however its language is written", () => {
    expect(readsEnglish([voice("vi-VN"), voice("en-AU")])).toBe(true);
    expect(readsEnglish([voice("en_GB")])).toBe(true);
    expect(readsEnglish([voice("en-US", "Fred")])).toBe(true);
  });

  it("is not denied while the voices are still unknown: many browsers name them late", () => {
    expect(readsEnglish([])).toBe(true);
  });
});

describe("the conversation of a lesson as a scene to listen to", () => {
  it("has every line with its speaker's name, and the second person's in the second voice", async () => {
    for (const course of (await getCourses()).filter((c) => c.status === "open")) {
      for (const step of lessonsOf(course).flatMap((l) => l.steps)) {
        if (step.type !== "dialogue") continue;
        const scene = sceneOf(step);
        expect(scene.context).toBe(step.context);
        expect(scene.lines.map((l) => [l.en, l.vi, l.b === true])).toEqual(step.lines.map((l) => [l.en, l.vi, l.speaker === "B"]));
        const [a, b] = ["A", "B"].map((k) => scene.lines[step.lines.findIndex((l) => l.speaker === k)].who);
        expect(a, step.title).not.toBe(b);
        // the name alone, without what they are: "Lan, nhân viên văn phòng"
        for (const who of [a, b]) expect(who, step.title).toMatch(/^[^,(]{2,}$/);
      }
    }
  });
});
