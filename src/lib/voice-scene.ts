import type { DialogueStep } from "@/content/types";
import { speakRole } from "./lesson-sound";
import type { Scene, SceneLine } from "./practice";
import type { ScenePlayer, SceneSound } from "./scene-player";
import { stopSound } from "./sound";
import type { Accent } from "./speech";

/*
 * A conversation of a full lesson that has no recording: the device reads it line by line, in the English its course
 * teaches. Devices do not always do as they are told: one that never begins a line, or refuses it, stops the play
 * there, so that the line does not count as heard and the text can take over.
 */

const RATE = { usual: 0.9, slow: 0.65 } as const;
/** Between two lines. */
const PAUSE_MS = 350;
/** A line that has not begun by then never does. */
const BEGIN_MS = 4000;
/** Some never tell that a line is over: by then it is, however slow the voice. */
const longest = (text: string) => 5000 + text.split(/\s+/).length * 900;

/** The conversation as a scene to listen to: each person by their name, without what they are ("Lan, nhân viên văn phòng"). */
export function sceneOf({ title, context, roles, lines }: DialogueStep): Scene {
  const nameOf = (role: string) => role.split(/[,(]/)[0].trim();
  return {
    title,
    context,
    lines: lines.map(({ speaker, en, vi }) => ({ who: nameOf(roles[speaker]), en, vi, ...(speaker === "B" ? { b: true as const } : {}) })),
  };
}

/** Whether the device can read English at all. Many browsers name their voices late: with none named yet it may. */
export const readsEnglish = (voices: readonly Pick<SpeechSynthesisVoice, "lang">[]): boolean =>
  voices.length === 0 || voices.some((v) => v.lang.startsWith("en"));

/** Plays the lines as lib/scene-player plays a recording: the screens take either. */
export function voicePlayer(lines: readonly Pick<SceneLine, "en" | "b">[], accent: Accent): ScenePlayer {
  const listeners = new Set<() => void>();
  let view: SceneSound = { source: "device", playing: false, started: false, ended: false, cut: false, line: -1, done: 0, slow: false };
  let onHeard: ((line: number) => void) | undefined;
  /** the last line asked for, not included */
  let until = lines.length;
  /** each line said gets its own number: what an earlier one still has to tell is not listened to */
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
  /** Ends what is being said, leaving the line it stopped at. */
  const silence = () => {
    run++;
    clearTimeout(timer);
    stopSound();
  };

  function say(i: number) {
    if (i >= until) return show({ playing: false, ended: true, line: -1 });
    const mine = ++run;
    let begun = false;
    const refused = () => {
      silence();
      show({ playing: false, cut: true });
    };
    const over = () => {
      if (mine !== run) return;
      if (!begun) return refused();
      run++;
      onHeard?.(i);
      wait(PAUSE_MS, () => say(i + 1));
    };
    show({ playing: true, started: true, ended: false, cut: false, line: i });
    wait(BEGIN_MS, refused);
    speakRole(lines[i].en, {
      second: lines[i].b === true,
      accent,
      rate: view.slow ? RATE.slow : RATE.usual,
      onStart: () => {
        if (mine !== run) return;
        begun = true;
        wait(longest(lines[i].en), over);
      },
      onEnd: over,
    });
  }

  function play(from = 0, to = lines.length) {
    until = to;
    say(from);
  }

  return {
    get: () => view,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    open: (heard) => {
      onHeard = heard;
    },
    close() {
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
    setSlow: (slow) => show({ slow }),
    // there is no recording to look for again
    retry: () => undefined,
  };
}
