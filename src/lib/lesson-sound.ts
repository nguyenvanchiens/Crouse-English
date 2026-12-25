"use client";

import type { ScenePlayer } from "./scene-player";
import { speak, speakLine, stopSound } from "./sound";
import { canSpeak, getVoicePrefs, pickVoice, rankVoices, type Accent } from "./speech";

/*
 * What the full lesson adds to lib/sound.ts: a dialogue read in two voices of the accent its course teaches, and
 * several scenes on one page that make way for one another.
 */

const isBritish = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").startsWith("en-GB");

/**
 * A line of a dialogue, the second person in another of the device's voices when it has more than one. Where British
 * sounds are taught that is another British one: an American voice would say them otherwise.
 */
export function speakRole(text: string, { second, accent, ...options }: { second: boolean; accent: Accent; rate: number; onStart: () => void; onEnd: () => void }) {
  if (accent === "US") return speakLine(text, { ...options, second });
  const voices = second && canSpeak() ? window.speechSynthesis.getVoices() : [];
  const first = pickVoice(voices, accent, getVoicePrefs()[accent]);
  const other = rankVoices(voices, accent).find((v) => isBritish(v) && v.voiceURI !== first?.voiceURI);
  if (!other) return speak(text, { ...options, accent });
  stopSound();
  const said = new SpeechSynthesisUtterance(text);
  said.lang = other.lang;
  said.voice = other;
  said.rate = options.rate;
  said.onstart = options.onStart;
  said.onend = said.onerror = options.onEnd;
  window.speechSynthesis.speak(said);
}

const scenes = new Set<() => void>();

/**
 * Stops every scene of the page, before any other sound of it begins: a conversation read by the device would take the
 * interruption for the end of a line, and go on with the next one.
 */
export function hush() {
  for (const stop of scenes) stop();
}

/** Puts a scene among those of the page, by what stops it; gives back what takes it out again. */
export function joinPage(stop: () => void): () => void {
  scenes.add(stop);
  return () => void scenes.delete(stop);
}

/** The same scene, the others of the page being stopped before it starts. */
export function inTurn<P extends Pick<ScenePlayer, "play" | "resume">>(player: P): P {
  return {
    ...player,
    play: (from, to) => {
      hush();
      player.play(from, to);
    },
    resume: () => {
      hush();
      player.resume();
    },
  };
}
