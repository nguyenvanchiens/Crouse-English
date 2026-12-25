import type { Scene } from "./practice";
import { lineAt } from "./scene";
import { clipReady, loadClip, playClip, setClipRate, speakLine, stopSound } from "./sound";

/*
 * Plays a conversation, or a passage of real people, on one screen: from its recording, once that is here whole; a
 * conversation whose recording cannot be had is read by the device, line by line. It knows which line is being said
 * and which were heard to their end. A plain object, so that it can be tried without a screen; the screens read it
 * through useScenePlayer.
 */

export interface SceneSound {
  /**
   * loading: the recording is on its way; slow: it has been for a while. file: it is here. device: the device's voice
   * reads. none: nothing can be heard, the lines are read instead.
   */
  source: "loading" | "slow" | "file" | "device" | "none";
  playing: boolean;
  /** it was started at least once */
  started: boolean;
  /** what was asked for was played to its end */
  ended: boolean;
  /** it stopped, and not by hand: a call, a locked screen, a refusal */
  cut: boolean;
  /** the line being said, or the one it stopped at; -1 when there is none */
  line: number;
  /** how much of that line is over, from 0 to 1; the device's voice does not tell */
  done: number;
  slow: boolean;
}

export interface ScenePlayer {
  get(): SceneSound;
  subscribe(listener: () => void): () => void;
  /** starts looking for the recording, and tells which lines are heard to their end; `close` when the screen goes */
  open(onHeard?: (line: number) => void): void;
  close(): void;
  /** lines `from` up to `to`, not included; all of them without a word. Straight from a tap */
  play(from?: number, to?: number): void;
  /** from the start of the line it stopped at */
  resume(): void;
  stop(): void;
  setSlow(slow: boolean): void;
  /** looks for the recording once more */
  retry(): void;
}

/** After this long the wait is spoken of. */
const SLOW_MS = 4000;
/** "Nghe chậm": the recording, and the device's voice, which is slower by itself. */
const SLOW_RATE = 0.75;
const VOICE = { rate: 0.9, slow: 0.65, pause: 350, starts: 4000 } as const;
/** What the screen shows moves on every tenth of a second of sound. */
const STEP = 0.1;

export function scenePlayer(scene: Scene, { voice }: { voice: boolean }): ScenePlayer {
  const { lines, sound } = scene;
  const listeners = new Set<() => void>();
  const without = voice && !scene.real ? "device" : "none";
  let view: SceneSound = {
    source: sound ? (clipReady(sound.src) ? "file" : "loading") : without,
    playing: false,
    started: false,
    ended: false,
    cut: false,
    line: -1,
    done: 0,
    slow: false,
  };
  let open = false;
  let onHeard: ((line: number) => void) | undefined;
  /** the last line asked for, not included */
  let until = lines.length;
  /** each start gets its own number: what an earlier one still has to say is not listened to */
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = (now: Partial<SceneSound>) => {
    view = { ...view, ...now };
    for (const l of listeners) l();
  };
  const wait = (ms: number, then: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(then, ms);
  };

  function look() {
    if (!sound) return;
    if (clipReady(sound.src)) return show({ source: "file" });
    show({ source: "loading" });
    const mine = ++run;
    wait(SLOW_MS, () => mine === run && show({ source: "slow" }));
    void loadClip(sound).then((url) => {
      if (mine !== run || !open) return;
      clearTimeout(timer);
      show({ source: url ? "file" : without });
    });
  }

  function fromFile(url: string, from: number, to: number) {
    const times = sound!.times;
    const mine = ++run;
    let line = from;
    let shownAt = -1;
    /** every line before `now` was heard to its end */
    const reach = (now: number) => {
      for (; line < now; line++) onHeard?.(line);
    };
    show({ playing: true, started: true, ended: false, cut: false, line: from, done: 0 });
    playClip(url, {
      from: times[from][0],
      to: times[to - 1][1],
      rate: view.slow ? SLOW_RATE : 1,
      onTime: (t) => {
        if (mine !== run) return;
        const now = Math.min(to - 1, Math.max(from, lineAt(times, t)));
        reach(now);
        if (now === view.line && Math.abs(t - shownAt) < STEP) return;
        shownAt = t;
        const [start, end] = times[now];
        show({ line: now, done: Math.min(1, Math.max(0, (t - start) / (end - start))) });
      },
      onEnd: () => {
        if (mine !== run) return;
        reach(to);
        show({ playing: false, ended: true, line: -1, done: 0 });
      },
      onStop: () => mine === run && show({ playing: false, cut: true }),
    });
  }

  function byVoice(from: number, to: number) {
    const mine = ++run;
    show({ playing: true, started: true, ended: false, cut: false, line: from, done: 0 });
    const sayFrom = (i: number) => {
      if (mine !== run) return;
      if (i >= to) return show({ playing: false, ended: true, line: -1 });
      if (view.line !== i) show({ line: i });
      let over = false;
      /** `said`: the device tells that it came to the end; some never begin, or never tell */
      const next = (said: boolean) => {
        if (over || mine !== run) return;
        over = true;
        if (said) onHeard?.(i);
        wait(VOICE.pause, () => sayFrom(i + 1));
      };
      const words = lines[i].en.split(/\s+/).length;
      wait(VOICE.starts, () => next(false));
      speakLine(lines[i].en, {
        second: lines[i].b === true,
        rate: view.slow ? VOICE.slow : VOICE.rate,
        onStart: () => !over && mine === run && wait(5000 + words * 900, () => next(false)),
        onEnd: () => next(true),
      });
    };
    sayFrom(from);
  }

  function play(from = 0, to = lines.length) {
    until = to;
    if (view.source === "device") return byVoice(from, to);
    const url = view.source === "file" && sound ? clipReady(sound.src) : null;
    if (url) fromFile(url, from, to);
  }

  /** Ends what is being said, leaving the line it stopped at. */
  function silence() {
    run++;
    clearTimeout(timer);
    stopSound();
  }

  return {
    get: () => view,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    open(heard) {
      open = true;
      onHeard = heard;
      if (view.source !== "file") look();
    },
    close() {
      open = false;
      silence();
      if (view.playing) view = { ...view, playing: false };
    },
    play,
    resume: () => play(Math.max(0, view.line), until),
    stop() {
      if (!view.playing) return;
      silence();
      show({ playing: false });
    },
    setSlow(slow) {
      show({ slow });
      if (view.playing && view.source === "file") setClipRate(slow ? SLOW_RATE : 1);
    },
    retry: look,
  };
}
