import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** An audio element that plays when told to: `tick` moves it on. As in a browser, its events come later: with `settle`, or the next `tick`. */
class FakeAudio {
  static made: FakeAudio[] = [];
  src = "";
  currentTime = 0;
  duration = 10;
  readyState = 1;
  paused = true;
  ended = false;
  playbackRate = 1;
  defaultPlaybackRate = 1;
  preload = "";
  refuses = false;
  private late: string[] = [];
  private on: Record<string, ((e?: unknown) => void)[]> = {};
  constructor() {
    FakeAudio.made.push(this);
  }
  addEventListener(name: string, f: () => void) {
    (this.on[name] ??= []).push(f);
  }
  removeEventListener(name: string, f: () => void) {
    this.on[name] = (this.on[name] ?? []).filter((x) => x !== f);
  }
  settle() {
    for (const name of this.late.splice(0)) for (const f of [...(this.on[name] ?? [])]) f();
  }
  play() {
    if (this.refuses) return Promise.reject(new Error("NotAllowedError"));
    this.paused = false;
    this.ended = false;
    return Promise.resolve();
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.late.push("pause");
  }
  tick(seconds: number) {
    this.settle();
    if (this.paused) return;
    this.currentTime = Math.min(this.duration, this.currentTime + seconds * this.playbackRate);
    frame();
    if (this.currentTime >= this.duration && !this.paused) {
      this.paused = true;
      this.ended = true;
      this.late.push("pause", "ended");
    }
  }
}

let frames: (() => void)[] = [];
/** One frame of the screen. */
function frame() {
  const now = frames;
  frames = [];
  for (const f of now) f();
}
let onPage: Record<string, () => void> = {};
const spoken: string[] = [];
const synth = { cancel: vi.fn(), speak: vi.fn((u: { text: string }) => void spoken.push(u.text)), getVoices: () => [] };

async function fresh() {
  vi.resetModules();
  return import("./sound");
}

beforeEach(() => {
  FakeAudio.made = [];
  frames = [];
  onPage = {};
  spoken.length = 0;
  synth.cancel.mockClear();
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("window", { speechSynthesis: synth, localStorage: { getItem: () => null } });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  vi.stubGlobal("document", { hidden: false, addEventListener: (name: string, f: () => void) => void (onPage[name] = f) });
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
  let n = 0;
  vi.stubGlobal("URL", Object.assign(function () {}, { createObjectURL: () => `blob:${++n}` }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const answer = (size: number, ok = true) => ({ ok, blob: () => Promise.resolve({ size }) });

describe("a recording is fetched whole before it can be played", () => {
  it("once a visit, and is ready from then on", async () => {
    const { loadClip, clipReady } = await fresh();
    const fetch = vi.fn(() => Promise.resolve(answer(100)));
    vi.stubGlobal("fetch", fetch);
    expect(clipReady("/a.mp3")).toBeNull();
    const [one, two] = await Promise.all([loadClip({ src: "/a.mp3", bytes: 100 }), loadClip({ src: "/a.mp3", bytes: 100 })]);
    expect(one).toBe("blob:1");
    expect(two).toBe("blob:1");
    expect(clipReady("/a.mp3")).toBe("blob:1");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("is not taken when it is missing or cut short, tried twice, and asked for again the next time", async () => {
    vi.useFakeTimers();
    const { loadClip, clipReady } = await fresh();
    const fetch = vi.fn(() => Promise.resolve(answer(60)));
    vi.stubGlobal("fetch", fetch);
    const first = loadClip({ src: "/a.mp3", bytes: 100 });
    await vi.runAllTimersAsync();
    expect(await first).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(clipReady("/a.mp3")).toBeNull();

    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(answer(100, false))));
    const second = loadClip({ src: "/a.mp3", bytes: 100 });
    await vi.runAllTimersAsync();
    expect(await second).toBeNull();

    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(answer(100))));
    expect(await loadClip({ src: "/a.mp3", bytes: 100 })).toBe("blob:1");
  });
});

describe("playing a recording", () => {
  it("goes from its start to its end, saying where it is", async () => {
    const { playClip } = await fresh();
    const at: number[] = [];
    const onEnd = vi.fn();
    const onStop = vi.fn();
    playClip("blob:1", { onTime: (t) => at.push(t), onEnd, onStop });
    const [audio] = FakeAudio.made;
    expect(audio.paused).toBe(false);
    audio.tick(4);
    audio.tick(4);
    expect(at).toEqual([4, 8]);
    expect(onEnd).not.toHaveBeenCalled();
    audio.tick(4);
    audio.settle();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onStop).not.toHaveBeenCalled();
  });

  it("goes on when it was started right after another, whose end the browser only then tells of", async () => {
    const { playClip } = await fresh();
    const [onEnd, onStop] = [vi.fn(), vi.fn()];
    playClip("blob:1", {});
    const [audio] = FakeAudio.made;
    audio.tick(1);
    playClip("blob:1", { from: 5, onEnd, onStop });
    audio.settle();
    expect(audio.paused).toBe(false);
    audio.tick(20);
    playClip("blob:1", { onEnd, onStop });
    onStop.mockClear();
    audio.settle();
    expect(audio.paused).toBe(false);
    expect(onEnd).not.toHaveBeenCalled();
    expect(onStop).not.toHaveBeenCalled();
  });

  it("plays one stretch of it, at the speed asked for, and no further", async () => {
    const { playClip } = await fresh();
    const onEnd = vi.fn();
    playClip("blob:1", { from: 3, to: 5, rate: 0.75, onEnd });
    const [audio] = FakeAudio.made;
    expect(audio.currentTime).toBe(3);
    expect(audio.playbackRate).toBe(0.75);
    audio.tick(2);
    expect(onEnd).not.toHaveBeenCalled();
    audio.tick(1);
    expect(audio.paused).toBe(true);
    expect(onEnd).toHaveBeenCalledTimes(1);
    // another speed only for what is being played
    const { setClipRate } = await import("./sound");
    setClipRate(0.5);
    expect(audio.playbackRate).toBe(0.75);
    // the next one is back at its own speed
    playClip("blob:1", {});
    expect(audio.playbackRate).toBe(1);
    expect(audio.currentTime).toBe(0);
  });

  it("always with the same element, which the first tap has unlocked", async () => {
    const { playClip } = await fresh();
    playClip("blob:1", {});
    playClip("blob:2", {});
    expect(FakeAudio.made).toHaveLength(1);
    expect(FakeAudio.made[0].src).toBe("blob:2");
  });

  it("says where it was stopped: by hand, by another recording, by a phone that takes the sound away, by leaving the page", async () => {
    const { playClip, stopSound } = await fresh();
    const stops: [string, number][] = [];
    const play = (name: string) => playClip("blob:1", { onStop: (t) => stops.push([name, t]) });
    play("by hand");
    const [audio] = FakeAudio.made;
    audio.tick(2);
    stopSound();
    stopSound();
    play("another");
    audio.tick(1);
    play("call");
    audio.tick(3);
    audio.pause();
    audio.settle();
    play("left");
    audio.tick(4);
    Object.assign(document, { hidden: true });
    onPage.visibilitychange();
    expect(stops).toEqual([["by hand", 2], ["another", 1], ["call", 3], ["left", 4]]);
  });

  it("is stopped at once when the browser refuses to play", async () => {
    const { playClip } = await fresh();
    const onStop = vi.fn();
    playClip("blob:1", {});
    FakeAudio.made[0].refuses = true;
    playClip("blob:1", { onStop });
    await Promise.resolve();
    await Promise.resolve();
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe("the second person of a conversation read by the device", () => {
  const voice = (name: string, lang = "en-US") => ({ name, lang, voiceURI: name, default: false });
  const said: { text: string; voice?: { name: string }; rate?: number }[] = [];
  const withVoices = (voices: unknown[]) =>
    vi.stubGlobal("window", { speechSynthesis: { cancel: () => undefined, speak: (u: (typeof said)[number]) => void said.push(u), getVoices: () => voices }, localStorage: { getItem: () => null } });
  const line = { rate: 0.9, onStart: () => undefined, onEnd: () => undefined };

  it("has another voice than the first one", async () => {
    said.length = 0;
    withVoices([voice("Samantha"), voice("Ava"), voice("Linh", "vi-VN")]);
    const { speakLine } = await fresh();
    speakLine("Hi.", { ...line, second: false });
    speakLine("Hello.", { ...line, second: true });
    expect(said.map((u) => u.voice?.name)).toEqual(["Samantha", "Ava"]);
    expect(said[1].rate).toBe(0.9);
  });

  it("has the same one when the device has no other", async () => {
    said.length = 0;
    withVoices([voice("Samantha")]);
    const { speakLine } = await fresh();
    speakLine("Hello.", { ...line, second: true });
    expect(said.map((u) => u.voice?.name)).toEqual(["Samantha"]);
  });
});

describe("one sound at a time", () => {
  it("a word said by the device stops the recording, and a recording stops the device", async () => {
    const { playClip, speak } = await fresh();
    const onStop = vi.fn();
    playClip("blob:1", { onStop });
    const before = synth.cancel.mock.calls.length;
    expect(before).toBeGreaterThan(0);
    speak("hello");
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(FakeAudio.made[0].paused).toBe(true);
    expect(spoken).toEqual(["hello"]);
  });

  it("text that is not English says nothing and stops nothing", async () => {
    const { playClip, speakIfEnglish } = await fresh();
    const onStop = vi.fn();
    playClip("blob:1", { onStop });
    speakIfEnglish("bạn bè");
    expect(onStop).not.toHaveBeenCalled();
  });
});
