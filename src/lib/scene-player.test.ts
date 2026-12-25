import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Scene } from "./practice";
import type { Play } from "./sound";

/** The sound as the player sees it: files that come when told to, a recording moved on by hand, a voice that reads. */
const clips = { url: null as string | null, bring: (() => undefined) as (url: string | null) => void, asked: 0 };
const run: { now: Play | null; url: string } = { now: null, url: "" };
const said: { text: string; second?: boolean; rate?: number; onStart?: () => void; onEnd?: () => void }[] = [];
const rates: number[] = [];
let stops = 0;
vi.mock("./sound", () => ({
  clipReady: () => clips.url,
  loadClip: () => {
    clips.asked++;
    return new Promise<string | null>((done) => {
      clips.bring = (url) => {
        clips.url = url;
        done(url);
      };
    });
  },
  playClip: (url: string, play: Play) => {
    run.now = play;
    run.url = url;
  },
  setClipRate: (rate: number) => void rates.push(rate),
  stopSound: () => {
    stops++;
    const was = run.now;
    run.now = null;
    was?.onStop?.(0);
  },
  speakLine: (text: string, o: object) => void said.push({ text, ...o }),
}));

const { scenePlayer } = await import("./scene-player");

const line = (who: string, en: string, b?: true) => ({ who, en, vi: `(${en})`, ...(b ? { b } : {}) });
const TALK: Scene = {
  title: "Ở lớp",
  context: "Hai người gặp nhau.",
  lines: [line("Tom", "Hello."), line("Lan", "Hi, Tom.", true), line("Tom", "How are you?"), line("Lan", "Fine, thanks.", true)],
  sound: { src: "/a.mp3", bytes: 10, times: [[0.5, 1], [1.5, 2.5], [3, 4], [4.5, 6]] },
};
const VOICE: Scene = { ...TALK, sound: undefined };
const REAL: Scene = { ...TALK, real: true };

const open = (scene: Scene, voice = true) => {
  const heard: number[] = [];
  const player = scenePlayer(scene, { voice });
  player.open((i) => heard.push(i));
  return { player, heard };
};
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(clips, { url: null, asked: 0 });
  Object.assign(run, { now: null, url: "" });
  said.length = 0;
  rates.length = 0;
  stops = 0;
});
afterEach(() => vi.useRealTimers());

describe("where the sound of a scene comes from", () => {
  it("is on its way at first, slow after a while, then the recording", async () => {
    const { player } = open(TALK);
    expect(player.get().source).toBe("loading");
    vi.advanceTimersByTime(4100);
    expect(player.get().source).toBe("slow");
    clips.bring("blob:1");
    await settle();
    expect(player.get().source).toBe("file");
  });

  it("is there at once when the recording came before", () => {
    clips.url = "blob:0";
    expect(open(TALK).player.get().source).toBe("file");
    expect(clips.asked).toBe(0);
  });

  it("is the device's voice when the recording cannot be had, but never for real people", async () => {
    const talk = open(TALK).player;
    clips.bring(null);
    await settle();
    expect(talk.get().source).toBe("device");

    clips.url = null;
    const real = open(REAL).player;
    clips.bring(null);
    await settle();
    expect(real.get().source).toBe("none");
    // asked for again by hand
    real.retry();
    expect(real.get().source).toBe("loading");
    clips.bring("blob:2");
    await settle();
    expect(real.get().source).toBe("file");
  });

  it("is nothing on a device without a voice", async () => {
    const { player } = open(TALK, false);
    clips.bring(null);
    await settle();
    expect(player.get().source).toBe("none");
    expect(open(VOICE, false).player.get().source).toBe("none");
    expect(open(VOICE).player.get().source).toBe("device");
  });

  it("does not come back to life once closed", async () => {
    const { player } = open(TALK);
    let told = 0;
    player.subscribe(() => told++);
    player.close();
    const before = told;
    clips.bring("blob:1");
    await settle();
    vi.advanceTimersByTime(9000);
    expect(told).toBe(before);
  });
});

describe("a recording played line by line", () => {
  it("plays the stretch asked for, says which line is being said, and which were heard to their end", () => {
    clips.url = "blob:1";
    const { player, heard } = open(TALK);
    expect(player.get()).toMatchObject({ playing: false, started: false, ended: false, line: -1 });
    player.play(1, 3);
    expect(run.url).toBe("blob:1");
    expect(run.now).toMatchObject({ from: 1.5, to: 4, rate: 1 });
    expect(player.get()).toMatchObject({ playing: true, started: true, ended: false, line: 1 });
    run.now!.onTime!(2);
    expect(player.get().line).toBe(1);
    expect(player.get().done).toBeCloseTo(0.5);
    expect(heard).toEqual([]);
    run.now!.onTime!(3.5);
    expect(player.get().line).toBe(2);
    expect(heard).toEqual([1]);
    run.now!.onEnd!();
    expect(player.get()).toMatchObject({ playing: false, ended: true, line: -1 });
    expect(heard).toEqual([1, 2]);
  });

  it("goes on from the line it was stopped at, and that one counts only once it was heard whole", () => {
    clips.url = "blob:1";
    const { player, heard } = open(TALK);
    player.play(0, 4);
    run.now!.onTime!(1.8);
    expect(heard).toEqual([0]);
    player.stop();
    expect(player.get()).toMatchObject({ playing: false, ended: false, cut: false, line: 1 });
    player.resume();
    expect(run.now).toMatchObject({ from: 1.5, to: 6 });
    run.now!.onEnd!();
    expect(new Set(heard)).toEqual(new Set([0, 1, 2, 3]));
  });

  it("knows when it was not the learner who stopped it", () => {
    clips.url = "blob:1";
    const { player } = open(TALK);
    player.play(0, 4);
    const now = run.now!;
    now.onTime!(1.8);
    run.now = null;
    now.onStop!(1.8);
    expect(player.get()).toMatchObject({ playing: false, cut: true, line: 1 });
    // refused at the start: nothing was heard, and it can be started by hand
    player.play(0, 4);
    const again = run.now!;
    run.now = null;
    again.onStop!(0);
    expect(player.get()).toMatchObject({ playing: false, started: true, cut: true });
  });

  it("plays one line alone, and slowly, at once when it is playing already", () => {
    clips.url = "blob:1";
    const { player } = open(TALK);
    player.setSlow(true);
    expect(rates).toEqual([]);
    player.play(2, 3);
    expect(run.now).toMatchObject({ from: 3, to: 4, rate: 0.75 });
    player.setSlow(false);
    expect(rates).toEqual([1]);
    expect(player.get().slow).toBe(false);
  });

  it("tells its listeners when something they show has changed, not at every frame", () => {
    clips.url = "blob:1";
    const { player } = open(TALK);
    player.play(0, 4);
    let told = 0;
    player.subscribe(() => told++);
    run.now!.onTime!(0.6);
    for (let i = 1; i <= 10; i++) run.now!.onTime!(0.6 + i / 100);
    expect(told).toBeLessThanOrEqual(3);
    const shown = player.get();
    expect(player.get()).toBe(shown);
  });
});

describe("a conversation read by the device", () => {
  it("line by line, the second person in the second voice, each line heard as it ends", () => {
    const { player, heard } = open(VOICE);
    player.play(0, 2);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ text: "Hello.", second: false });
    expect(player.get()).toMatchObject({ playing: true, line: 0 });
    said[0].onStart!();
    said[0].onEnd!();
    vi.advanceTimersByTime(1000);
    expect(said[1]).toMatchObject({ text: "Hi, Tom.", second: true });
    said[1].onEnd!();
    vi.advanceTimersByTime(1000);
    expect(said).toHaveLength(2);
    expect(player.get()).toMatchObject({ playing: false, ended: true });
    expect(heard).toEqual([0, 1]);
  });

  it("goes on when a device never says that it began or ended, without counting the line as heard", () => {
    const { player, heard } = open(VOICE);
    player.play(0, 2);
    vi.advanceTimersByTime(5000);
    expect(said).toHaveLength(2);
    expect(heard).toEqual([]);
    // one that began and never ended
    said[1].onStart!();
    vi.advanceTimersByTime(60_000);
    expect(player.get()).toMatchObject({ playing: false, ended: true });
  });

  it("stops at once, and what was said is not carried on by a late answer", () => {
    const { player, heard } = open(VOICE);
    player.play(0, 4);
    player.stop();
    expect(stops).toBeGreaterThan(0);
    expect(player.get()).toMatchObject({ playing: false, line: 0, cut: false });
    said[0].onEnd!();
    vi.advanceTimersByTime(60_000);
    expect(said).toHaveLength(1);
    expect(heard).toEqual([]);
    player.setSlow(true);
    player.resume();
    expect(said[1]).toMatchObject({ text: "Hello." });
    expect(said[1].rate!).toBeLessThan(0.8);
  });
});
