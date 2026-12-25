import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Scene } from "./practice";

interface Said {
  text: string;
  voice?: { name: string };
  lang?: string;
  rate?: number;
  onstart?: () => void;
  onend?: () => void;
  onerror?: () => void;
}
const said: Said[] = [];
let voices: { name: string; lang: string; voiceURI: string; default: boolean }[] = [];
let chosen: string | null = null;
/** The device's voice: what is cut off is told of a moment later, like an end. */
const synth = {
  now: null as Said | null,
  getVoices: () => voices,
  speak(u: Said) {
    said.push(u);
    synth.now = u;
    u.onstart?.();
  },
  cancel() {
    const cut = synth.now;
    synth.now = null;
    if (cut) setTimeout(() => cut.onerror?.(), 1);
  },
};
const voice = (name: string, lang: string) => ({ name, lang, voiceURI: name, default: false });

async function fresh() {
  vi.resetModules();
  return { ...(await import("./lesson-sound")), ...(await import("./scene-player")) };
}

beforeEach(() => {
  vi.useFakeTimers();
  said.length = 0;
  synth.now = null;
  voices = [];
  chosen = null;
  vi.stubGlobal("window", { speechSynthesis: synth, localStorage: { getItem: () => chosen } });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the two people of a dialogue read by the device", () => {
  const line = { rate: 0.9, onStart: () => undefined, onEnd: () => undefined };
  /** The voices A and B are read in. */
  const both = async (accent: "US" | "GB") => {
    const { speakRole } = await fresh();
    speakRole("Hi.", { ...line, accent, second: false });
    speakRole("Hello.", { ...line, accent, second: true });
    return said.map((u) => u.voice?.name);
  };

  it("have a voice each, in the accent the course teaches", async () => {
    voices = [voice("Samantha", "en-US"), voice("Serena", "en-GB"), voice("Ava", "en-US"), voice("Daniel", "en_GB")];
    expect(await both("GB")).toEqual(["Serena", "Daniel"]);
    said.length = 0;
    expect(await both("US")).toEqual(["Samantha", "Ava"]);
  });

  it("the first keeps the voice the learner chose", async () => {
    voices = [voice("Serena", "en-GB"), voice("Daniel", "en-GB")];
    chosen = JSON.stringify({ GB: "Daniel" });
    expect(await both("GB")).toEqual(["Daniel", "Serena"]);
  });

  it("have the same one when the device has no other British voice: an American one would teach other sounds", async () => {
    voices = [voice("Serena", "en-GB"), voice("Samantha", "en-US"), voice("Ava", "en-US")];
    expect(await both("GB")).toEqual(["Serena", "Serena"]);
  });

  it("the second is read as fast as the first, and tells of its start and its end", async () => {
    voices = [voice("Serena", "en-GB"), voice("Daniel", "en-GB")];
    const { speakRole } = await fresh();
    const [onStart, onEnd] = [vi.fn(), vi.fn()];
    speakRole("Hello.", { rate: 0.7, accent: "GB", second: true, onStart, onEnd });
    expect(said[0]).toMatchObject({ text: "Hello.", rate: 0.7 });
    expect(onStart).toHaveBeenCalledTimes(1);
    said[0].onend!();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe("several scenes on one page", () => {
  const scene = (...lines: string[]): Scene => ({ title: "", context: "", lines: lines.map((en) => ({ who: "Lan", en, vi: "" })) });
  const talk = scene("One.", "Two.", "Three.");
  const other = scene("Another.");
  /** Two scenes read by the device, as the page has them, and the lines of the first that were heard. */
  const page = async () => {
    const { scenePlayer, inTurn, joinPage, hush } = await fresh();
    const heard: number[] = [];
    const [a, b] = [scenePlayer(talk, { voice: true }), scenePlayer(other, { voice: true })];
    a.open((i) => heard.push(i));
    b.open();
    const leave = joinPage(a.stop);
    joinPage(b.stop);
    return { a: inTurn(a), b: inTurn(b), heard, hush, leave };
  };

  it("one makes way when another starts, and does not go on over it", async () => {
    const { a, b, heard } = await page();
    a.play();
    b.play();
    vi.advanceTimersByTime(3000);
    expect(said.map((u) => u.text)).toEqual(["One.", "Another."]);
    expect(a.get()).toMatchObject({ playing: false, line: 0 });
    // a line cut off was not heard
    expect(heard).toEqual([]);
    a.resume();
    expect(said.at(-1)!.text).toBe("One.");
    expect(b.get().playing).toBe(false);
  });

  it("all are quiet before any other sound, the learner's own voice first of all", async () => {
    const { a, hush, leave } = await page();
    a.play(1);
    hush();
    vi.advanceTimersByTime(3000);
    expect(said.map((u) => u.text)).toEqual(["Two."]);
    expect(a.get().playing).toBe(false);
    // one that left the page is no longer asked
    leave();
    a.play();
    hush();
    expect(a.get().playing).toBe(true);
  });
});
